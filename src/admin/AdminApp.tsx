import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { CrudSection } from './CrudSection'
import { ApplicationsSection } from './ApplicationsSection'
import { musiciansConfig, tracksConfig, visualCreatorsConfig, visualWorksConfig } from './tables'
import { Button, inputClass } from './ui'

const tabs = [
  { id: 'applications', label: '共创申请' },
  { id: 'tracks', label: '音乐作品' },
  { id: 'musicians', label: '音乐人' },
  { id: 'visual_works', label: '视觉作品' },
  { id: 'visual_creators', label: '视觉创作人' },
] as const

type TabId = (typeof tabs)[number]['id']

export default function AdminApp() {
  if (!supabase) {
    return (
      <Shell>
        <p className="rounded-lg bg-white p-6 text-sm">
          未配置 Supabase：请设置 <code>VITE_SUPABASE_URL</code> 与 <code>VITE_SUPABASE_ANON_KEY</code> 后重新构建（见 README）。
        </p>
      </Shell>
    )
  }
  return <AuthedAdmin />
}

function Shell({ children, onSignOut }: { children: React.ReactNode; onSignOut?: () => void }) {
  return (
    <div className="min-h-dvh bg-[#f2f4e4] text-[#1d1f14]">
      <header className="flex items-center justify-between border-b border-black/10 bg-[#d1df7e] px-4 py-3">
        <h1 className="font-cover text-lg">节气声事 · 后台</h1>
        <div className="flex items-center gap-3 text-sm">
          <a className="underline" href={import.meta.env.BASE_URL}>查看网站</a>
          {onSignOut && <Button variant="ghost" onClick={onSignOut}>退出登录</Button>}
        </div>
      </header>
      <div className="mx-auto max-w-6xl p-4">{children}</div>
    </div>
  )
}

function AuthedAdmin() {
  const client = supabase!
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null)
  const [tab, setTab] = useState<TabId>('applications')

  useEffect(() => {
    client.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = client.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [client])

  useEffect(() => {
    setIsAdmin(null)
    if (!session) return
    client.rpc('is_admin').then(({ data, error }) => setIsAdmin(!error && data === true))
  }, [client, session])

  if (session === undefined) return <Shell><p className="text-sm">加载中…</p></Shell>
  if (!session) return <Shell><LoginForm /></Shell>

  const signOut = () => void client.auth.signOut()

  if (isAdmin === null) return <Shell onSignOut={signOut}><p className="text-sm">正在校验权限…</p></Shell>
  if (!isAdmin) {
    return (
      <Shell onSignOut={signOut}>
        <p className="rounded-lg bg-white p-6 text-sm">
          账号 {session.user.email} 不在管理员名单中。请在 Supabase SQL Editor 执行：
          <code className="mt-2 block rounded bg-black/5 p-2 text-xs">
            insert into public.admins (user_id) values ('{session.user.id}');
          </code>
        </p>
      </Shell>
    )
  }

  return (
    <Shell onSignOut={signOut}>
      <nav className="mb-4 flex flex-wrap gap-2" aria-label="数据类型">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={tab === item.id}
            className="cursor-pointer rounded-full border border-black/15 bg-white px-4 py-1.5 text-sm aria-pressed:border-[#ae3b22] aria-pressed:bg-[#ae3b22] aria-pressed:text-white"
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </nav>
      {tab === 'applications' && <ApplicationsSection />}
      {tab === 'tracks' && <CrudSection key="tracks" config={tracksConfig} />}
      {tab === 'musicians' && <CrudSection key="musicians" config={musiciansConfig} />}
      {tab === 'visual_works' && <CrudSection key="visual_works" config={visualWorksConfig} />}
      {tab === 'visual_creators' && <CrudSection key="visual_creators" config={visualCreatorsConfig} />}
    </Shell>
  )
}

function LoginForm() {
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setMessage('')
    const { error } = await supabase!.auth.signInWithPassword({
      email: String(form.get('email') ?? ''),
      password: String(form.get('password') ?? ''),
    })
    setBusy(false)
    if (error) setMessage('登录失败：邮箱或密码错误。')
  }

  return (
    <form className="mx-auto mt-12 grid max-w-sm gap-3 rounded-lg bg-white p-6" onSubmit={onSubmit}>
      <h2 className="text-base font-medium">管理员登录</h2>
      <label className="grid gap-1 text-sm">
        邮箱
        <input className={inputClass} name="email" type="email" autoComplete="username" required />
      </label>
      <label className="grid gap-1 text-sm">
        密码
        <input className={inputClass} name="password" type="password" autoComplete="current-password" required />
      </label>
      <Button type="submit" disabled={busy}>{busy ? '登录中…' : '登录'}</Button>
      {message && <p role="alert" className="text-sm text-[#ae3b22]">{message}</p>}
    </form>
  )
}
