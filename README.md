# 节气声事 · MusicVideoWithTheOtherStudio

参源社 × 他者间「节气声事」视听共创网站。代码从 Figma Make 项目 [Mobile website from design](https://www.figma.com/make/KZwEGDudqajwONU7sNmQ4i/Mobile-website-from-design) 迁移而来。

- 前端：Vite + React + TypeScript + Tailwind CSS 4，Hash 路由（`#` 欢迎页 → `#listen` 试听 → `#artist` 作品详情 / 申请共创）
- 数据：Supabase（Postgres + RLS + Auth + Storage）
- 部署：GitHub Actions → GitHub Pages
- 后台：`/admin/`（Supabase Auth 登录），编辑音乐人 / 音乐作品 / 视觉创作人 / 视觉作品，审核共创申请

未配置 Supabase 时网站照常可用：展示内置的《白序》示例数据，「申请共创」改为打开访客的邮件 App（mailto）。

## 目录

```
index.html               前台入口
admin/index.html         后台入口（构建后为 /admin/）
src/App.tsx              前台页面
src/data/                数据类型、Supabase 读取、申请提交、内置示例数据
src/admin/               后台页面
src/lib/                 Supabase 客户端、静态资源路径
public/assets/           图片、示例音频、纸纹背景
supabase/migrations/     建表 + RLS + 函数 + Storage bucket
supabase/seed.sql        示例数据（《白序》）
.github/workflows/       构建与部署
```

## 你需要做的配置

### 1. 补齐 Figma Make 中的图片和示例音频

Figma 的接口只能导出文本源码，以下二进制文件需要手动从 Make 项目导出（在 Make 中打开项目的代码视图，下载项目代码或逐个下载文件），放到仓库的同名路径并提交：

| 文件 | 用途 |
|---|---|
| `public/assets/0bf11ffbfb7137fb.png` | 欢迎页主视觉 |
| `public/assets/6d12a5cc7393aa3a.png` | 页面底部 THE OTHER·STUDIO 标志 |
| `public/assets/listening-demo.mp3` | 未接入 Supabase 时的示例音频 |
| `public/favicon.png`（可选） | 网站图标，放入后在 `index.html` 加 `<link rel="icon" href="/favicon.png" />` |

缺少这些文件时，页面会在对应位置显示文字替代，不会报错。曲目列表原本是图片，现已改为文字渲染，不再需要 `7611f…png` / `68331…png`。

### 2. 创建 Supabase 项目

1. 在 [supabase.com](https://supabase.com) 新建项目（地区建议选新加坡或东京，离大陆较近）。
2. 打开 **SQL Editor**，粘贴并执行 [`supabase/migrations/20261219000000_init.sql`](supabase/migrations/20261219000000_init.sql) 的全部内容。
   - 也可用 CLI：`npx supabase link --project-ref <项目 ref>` 后 `npx supabase db push`。
3. （可选）执行 [`supabase/seed.sql`](supabase/seed.sql) 录入《白序》示例数据，之后在后台上传真实音频。
4. **Authentication → Sign In / Providers**：关闭 “Allow new users to sign up”（只允许你手动添加的管理员登录）。
5. **Authentication → Users → Add user**：为每位管理员创建账号（邮箱 + 密码，勾选 Auto Confirm）。
6. 回到 SQL Editor，把管理员加入白名单（把邮箱换成上一步的）：

   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'admin@example.com';
   ```

7. **Project Settings → API**：记下 `Project URL` 和 `anon public` key（下一步要用）。anon key 本来就是公开在前端的，数据安全由 RLS 保证；**不要**使用 `service_role` key。

### 3. 设置 GitHub Secrets / Variables

仓库 **Settings → Secrets and variables → Actions**：

| 类型 | 名称 | 值 |
|---|---|---|
| Secret | `VITE_SUPABASE_URL` | Supabase Project URL，如 `https://xxxx.supabase.co` |
| Secret | `VITE_SUPABASE_ANON_KEY` | Supabase anon public key |
| Variable（可选） | `VITE_CONTACT_EMAIL` | 工作室邮箱。Supabase 未配置时「申请共创」会打开邮件 App 发往这里；不填则提示「申请通道暂未开放」 |

### 4. 开启 GitHub Pages

1. 仓库 **Settings → Pages → Build and deployment → Source** 选 **GitHub Actions**。
2. 合并到 `main`（或在 **Actions → Build and deploy to GitHub Pages → Run workflow** 手动运行）。
3. 部署完成后访问：
   - 网站：`https://wingto.github.io/MusicVideoWithTheOtherStudio/`
   - 后台：`https://wingto.github.io/MusicVideoWithTheOtherStudio/admin/`
4. 修改 Secrets 后需要重新运行一次工作流，新的值才会进入构建。
5. 使用自定义域名时，在 Pages 设置里填写域名即可，工作流会自动把 base 路径改为 `/`。

## 数据与权限

| 表 | 内容 | 访客 | 管理员 |
|---|---|---|---|
| `musicians` | 音乐人：名字、介绍、头像 | 只读 | 读写 |
| `tracks` | 音乐作品：作品名、介绍、音频、时长、节气、领取状态 | 只读已发布（`published_at` 不为空且已到时间） | 读写 |
| `visual_creators` | 视觉创作人：名字、介绍、邮箱 | 只读（不含邮箱） | 读写 |
| `visual_works` | 视觉作品：作品名、介绍、视频地址、比例、分辨率、封面 | 只读已发布 | 读写 |
| `applications` | 共创申请：作品、邮箱、状态 | 无直接权限，只能调用 `submit_application` | 读写 |
| `admins` | 管理员白名单 | 无 | 只读 |

- **领取流程**：访客在作品页填邮箱点「申请共创」→ 写入 `applications`（同一邮箱同一作品去重，简单频率限制）→ 管理员在后台「共创申请」中点 **通过并标记领取** → 作品变为「共创中」，网站显示「该作品已被共创中，请另选作品」并停止接受新申请。如需重新开放，在「音乐作品」中把领取状态改回「可申请」。
- 若视觉创作人的邮箱与申请邮箱一致，审核通过时会自动填入 `claimed_by`。
- **Storage**：`audio`（音频）、`images`（头像 / 封面）两个公开 bucket，仅管理员可上传。后台表单里可直接上传；也可以填完整的 `https://` 地址（例如视频放 Cloudflare R2）。
- 申请暂不发送通知邮件；如需邮件通知，可追加 Supabase Edge Function + Resend（需要一个可配置 DNS 的发信域名）。

## 本地开发

```bash
cp .env.example .env.local   # 填入 Supabase URL / anon key（可留空，使用示例数据）
npm install
npm run dev                  # http://localhost:5173/ ，后台 http://localhost:5173/admin/
npm run build                # 类型检查 + 构建到 dist/
```
