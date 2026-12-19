import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { Button } from './ui'

type ApplicationStatus = 'pending' | 'approved' | 'rejected'

type ApplicationRow = {
  id: string
  email: string
  message: string | null
  status: ApplicationStatus
  created_at: string
  reviewed_at: string | null
  track: { id: string; title: string; claim_status: string } | null
}

const filters: { value: ApplicationStatus | 'all'; label: string }[] = [
  { value: 'pending', label: '待审核' },
  { value: 'approved', label: '已通过' },
  { value: 'rejected', label: '已拒绝' },
  { value: 'all', label: '全部' },
]

const statusLabels: Record<ApplicationStatus, string> = { pending: '待审核', approved: '已通过', rejected: '已拒绝' }

export function ApplicationsSection() {
  const client = supabase!
  const [filter, setFilter] = useState<ApplicationStatus | 'all'>('pending')
  const [rows, setRows] = useState<ApplicationRow[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    let query = client
      .from('applications')
      .select('id, email, message, status, created_at, reviewed_at, track:tracks(id, title, claim_status)')
      .order('created_at', { ascending: false })
    if (filter !== 'all') query = query.eq('status', filter)
    const { data, error: loadError } = await query.returns<ApplicationRow[]>()
    if (loadError) setError(loadError.message)
    setRows(data ?? [])
    setLoading(false)
  }, [client, filter])

  useEffect(() => {
    void load()
  }, [load])

  async function review(row: ApplicationRow, approve: boolean) {
    if (approve && row.track?.claim_status !== 'available'
      && !window.confirm('该作品已被领取或已完成，仍要通过这条申请吗？')) return
    setBusyId(row.id)
    const { error: reviewError } = await client.rpc('review_application', { p_application_id: row.id, p_approve: approve })
    setBusyId(null)
    if (reviewError) setError(reviewError.message)
    else void load()
  }

  return (
    <section className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-medium">共创申请</h2>
        <div className="flex gap-1">
          {filters.map((item) => (
            <Button
              key={item.value}
              variant={filter === item.value ? 'primary' : 'secondary'}
              onClick={() => setFilter(item.value)}
            >
              {item.label}
            </Button>
          ))}
        </div>
      </div>
      <p className="text-xs text-black/60">「通过并标记领取」会把该作品设为「共创中」，网站上随即显示「已被共创」并停止接受申请。</p>
      {error && <p role="alert" className="rounded-md bg-[#ae3b22]/10 p-3 text-sm text-[#ae3b22]">{error}</p>}
      <div className="overflow-x-auto rounded-lg bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-black/10 text-xs text-black/60">
            <tr>
              <th className="px-3 py-2 font-normal">提交时间</th>
              <th className="px-3 py-2 font-normal">作品</th>
              <th className="px-3 py-2 font-normal">申请邮箱</th>
              <th className="px-3 py-2 font-normal">状态</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td className="px-3 py-4 text-black/60" colSpan={5}>加载中…</td></tr>
            ) : rows.length === 0 ? (
              <tr><td className="px-3 py-4 text-black/60" colSpan={5}>暂无申请</td></tr>
            ) : rows.map((row) => (
              <tr key={row.id} className="border-b border-black/5 align-top last:border-0">
                <td className="px-3 py-2 whitespace-nowrap">{new Date(row.created_at).toLocaleString('zh-CN')}</td>
                <td className="px-3 py-2">
                  {row.track?.title ?? '（已删除）'}
                  {row.track && row.track.claim_status !== 'available' && (
                    <span className="ml-2 rounded bg-black/5 px-1.5 py-0.5 text-xs">已被领取</span>
                  )}
                  {row.message && <p className="mt-1 text-xs whitespace-pre-line text-black/60">{row.message}</p>}
                </td>
                <td className="px-3 py-2"><a className="underline" href={`mailto:${row.email}`}>{row.email}</a></td>
                <td className="px-3 py-2 whitespace-nowrap">{statusLabels[row.status]}</td>
                <td className="px-3 py-2 text-right whitespace-nowrap">
                  {row.status === 'pending' && (
                    <>
                      <Button disabled={busyId === row.id} onClick={() => review(row, true)}>通过并标记领取</Button>
                      <Button variant="secondary" className="ml-2" disabled={busyId === row.id} onClick={() => review(row, false)}>拒绝</Button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
