-- 节气声事：初始数据结构、行级安全（RLS）、申请提交 / 审核函数、Storage bucket。
-- 在 Supabase Dashboard → SQL Editor 中整段执行，或使用 `supabase db push`。

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- 管理员白名单
-- ---------------------------------------------------------------------------

create table public.admins (
  user_id     uuid primary key references auth.users(id) on delete cascade,
  created_at  timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- ---------------------------------------------------------------------------
-- 内容表
-- ---------------------------------------------------------------------------

create table public.musicians (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  bio         text,
  avatar_path text,
  created_at  timestamptz not null default now()
);

create type public.claim_status as enum ('available', 'in_progress', 'completed');

create table public.visual_creators (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  bio         text,
  email       text,
  created_at  timestamptz not null default now()
);

create table public.tracks (
  id            uuid primary key default gen_random_uuid(),
  musician_id   uuid not null references public.musicians(id) on delete cascade,
  title         text not null,
  description   text,
  audio_path    text not null,
  duration_sec  int check (duration_sec is null or duration_sec >= 0),
  solar_term    text,
  claim_status  public.claim_status not null default 'available',
  claimed_by    uuid references public.visual_creators(id) on delete set null,
  published_at  timestamptz,
  sort_order    int not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create index tracks_solar_term_idx on public.tracks (solar_term, sort_order);

create table public.visual_works (
  id            uuid primary key default gen_random_uuid(),
  creator_id    uuid not null references public.visual_creators(id) on delete cascade,
  track_id      uuid references public.tracks(id) on delete set null,
  title         text not null,
  description   text,
  video_url     text,
  video_aspect  text check (video_aspect in ('1:2', '2:1')),
  video_width   int,
  video_height  int,
  cover_path    text,
  published_at  timestamptz,
  created_at    timestamptz not null default now(),
  constraint visual_works_min_1080p check (
    video_width is null or video_height is null or least(video_width, video_height) >= 1080
  )
);

create type public.application_status as enum ('pending', 'approved', 'rejected');

create table public.applications (
  id          uuid primary key default gen_random_uuid(),
  track_id    uuid not null references public.tracks(id) on delete cascade,
  email       text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 254),
  message     text check (message is null or length(message) <= 2000),
  status      public.application_status not null default 'pending',
  created_at  timestamptz not null default now(),
  reviewed_at timestamptz,
  unique (track_id, email)
);

create index applications_status_idx on public.applications (status, created_at desc);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger tracks_touch_updated_at
  before update on public.tracks
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- 行级安全
-- ---------------------------------------------------------------------------

alter table public.admins          enable row level security;
alter table public.musicians       enable row level security;
alter table public.tracks          enable row level security;
alter table public.visual_creators enable row level security;
alter table public.visual_works    enable row level security;
alter table public.applications    enable row level security;

-- 管理员：所有表可读写。
create policy admins_self_read on public.admins
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

create policy admin_all on public.musicians
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_all on public.tracks
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_all on public.visual_creators
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_all on public.visual_works
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy admin_all on public.applications
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- 访客：只读已发布内容。
create policy public_read_published on public.tracks
  for select to anon, authenticated
  using (published_at is not null and published_at <= now());

create policy public_read on public.musicians
  for select to anon, authenticated using (true);

create policy public_read_published on public.visual_works
  for select to anon, authenticated
  using (published_at is not null and published_at <= now());

-- 只对 anon 开放；登录用户中只有管理员（admin_all）能读，避免非管理员账号读到 email。
create policy public_read on public.visual_creators
  for select to anon using (true);

-- 视觉创作人的 email 只给管理员：匿名角色只授予公开列。
revoke select on public.visual_creators from anon;
grant select (id, name, bio, created_at) on public.visual_creators to anon;

-- applications 对访客没有任何直接权限，只能通过下面的 submit_application 写入。
revoke all on public.applications from anon;

-- ---------------------------------------------------------------------------
-- 申请共创：访客提交
-- ---------------------------------------------------------------------------

create or replace function public.submit_application(p_track_id uuid, p_email text, p_message text default null)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email  text := lower(trim(p_email));
  v_status public.claim_status;
  v_recent int;
begin
  if v_email is null or v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' or length(v_email) > 254 then
    return 'invalid_email';
  end if;

  select claim_status into v_status
  from public.tracks
  where id = p_track_id and published_at is not null and published_at <= now();

  if not found then
    return 'not_found';
  end if;
  if v_status <> 'available' then
    return 'claimed';
  end if;

  -- 简单防刷：同一邮箱 24 小时内最多 5 条申请，全站每分钟最多 30 条。
  select count(*) into v_recent from public.applications
  where email = v_email and created_at > now() - interval '24 hours';
  if v_recent >= 5 then
    return 'rate_limited';
  end if;
  select count(*) into v_recent from public.applications
  where created_at > now() - interval '1 minute';
  if v_recent >= 30 then
    return 'rate_limited';
  end if;

  insert into public.applications (track_id, email, message)
  values (p_track_id, v_email, nullif(left(trim(coalesce(p_message, '')), 2000), ''))
  on conflict (track_id, email) do nothing;

  if not found then
    return 'duplicate';
  end if;
  return 'ok';
end;
$$;

revoke all on function public.submit_application(uuid, text, text) from public;
grant execute on function public.submit_application(uuid, text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 申请审核：管理员通过后才标记「已被领取」
-- ---------------------------------------------------------------------------

create or replace function public.review_application(p_application_id uuid, p_approve boolean)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_app public.applications%rowtype;
  v_creator uuid;
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select * into v_app from public.applications where id = p_application_id for update;
  if not found then
    raise exception 'application not found';
  end if;

  update public.applications
  set status = case when p_approve then 'approved'::public.application_status else 'rejected'::public.application_status end,
      reviewed_at = now()
  where id = p_application_id;

  if p_approve then
    select id into v_creator from public.visual_creators where lower(email) = v_app.email limit 1;
    update public.tracks
    set claim_status = 'in_progress',
        claimed_by = coalesce(v_creator, claimed_by)
    where id = v_app.track_id;
  end if;
end;
$$;

revoke all on function public.review_application(uuid, boolean) from public;
grant execute on function public.review_application(uuid, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- Storage：音频、封面 / 头像（公开读，仅管理员写）
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('audio', 'audio', true), ('images', 'images', true)
on conflict (id) do nothing;

create policy media_admin_insert on storage.objects
  for insert to authenticated
  with check (bucket_id in ('audio', 'images') and public.is_admin());
create policy media_admin_update on storage.objects
  for update to authenticated
  using (bucket_id in ('audio', 'images') and public.is_admin());
create policy media_admin_delete on storage.objects
  for delete to authenticated
  using (bucket_id in ('audio', 'images') and public.is_admin());
