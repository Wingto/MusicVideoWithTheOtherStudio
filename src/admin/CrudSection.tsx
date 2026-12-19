import { useCallback, useEffect, useState } from 'react'
import { storageUrl, supabase } from '@/lib/supabase'
import type { FieldConfig, TableConfig } from './tables'
import { Button, inputClass } from './ui'

type Row = Record<string, unknown> & { id?: string }
type RefOptions = Record<string, { id: string; label: string }[]>

const claimLabels: Record<string, string> = { available: '可申请', in_progress: '共创中', completed: '已完成' }

function toLocalInput(value: unknown) {
  if (typeof value !== 'string' || !value) return ''
  const date = new Date(value)
  const offset = date.getTimezoneOffset() * 60_000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}

function formatCell(value: unknown, column: string) {
  if (value == null || value === '') return '—'
  if (column === 'claim_status') return claimLabels[String(value)] ?? String(value)
  if (column === 'published_at' || column === 'created_at') return new Date(String(value)).toLocaleString('zh-CN')
  return String(value)
}

function serialize(fields: FieldConfig[], draft: Row) {
  const payload: Row = {}
  for (const field of fields) {
    const raw = draft[field.name]
    if (raw === '' || raw == null) payload[field.name] = null
    else if (field.kind === 'number') payload[field.name] = Number(raw)
    else if (field.kind === 'datetime') payload[field.name] = new Date(String(raw)).toISOString()
    else payload[field.name] = typeof raw === 'string' ? raw.trim() : raw
  }
  return payload
}

function readAudioDuration(file: File) {
  return new Promise<number | null>((resolve) => {
    const audio = new Audio()
    const url = URL.createObjectURL(file)
    audio.preload = 'metadata'
    audio.onloadedmetadata = () => {
      URL.revokeObjectURL(url)
      resolve(Number.isFinite(audio.duration) ? Math.round(audio.duration) : null)
    }
    audio.onerror = () => {
      URL.revokeObjectURL(url)
      resolve(null)
    }
    audio.src = url
  })
}

export function CrudSection({ config }: { config: TableConfig }) {
  const client = supabase!
  const [rows, setRows] = useState<Row[]>([])
  const [refs, setRefs] = useState<RefOptions>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [draft, setDraft] = useState<Row | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    let query = client.from(config.table).select('*')
    for (const order of config.orderBy) query = query.order(order.column, { ascending: order.ascending })
    const { data, error: loadError } = await query
    if (loadError) setError(loadError.message)
    setRows((data as Row[]) ?? [])

    const refTables = new Map<string, string>()
    for (const field of config.fields) if (field.kind === 'ref') refTables.set(field.table, field.labelColumn)
    for (const column of config.columns) if (column.ref) refTables.set(column.ref.table, column.ref.labelColumn)
    const entries = await Promise.all(
      [...refTables].map(async ([table, labelColumn]) => {
        const { data: refRows } = await client.from(table).select(`id, ${labelColumn}`)
        const options = ((refRows ?? []) as unknown as Record<string, string>[]).map((row) => ({
          id: row.id,
          label: row[labelColumn],
        }))
        return [table, options] as const
      }),
    )
    setRefs(Object.fromEntries(entries))
    setLoading(false)
  }, [client, config])

  useEffect(() => {
    void load()
  }, [load])

  function newDraft(): Row {
    const row: Row = {}
    for (const field of config.fields) {
      row[field.name] = field.kind === 'select' && field.required ? field.options[0]?.value : ''
    }
    return row
  }

  function editDraft(row: Row): Row {
    const next: Row = { id: row.id }
    for (const field of config.fields) {
      const value = row[field.name]
      next[field.name] = field.kind === 'datetime' ? toLocalInput(value) : value ?? ''
    }
    return next
  }

  async function save(event: React.FormEvent) {
    event.preventDefault()
    if (!draft) return
    setError('')
    const payload = serialize(config.fields, draft)
    const { error: saveError } = draft.id
      ? await client.from(config.table).update(payload).eq('id', draft.id)
      : await client.from(config.table).insert(payload)
    if (saveError) {
      setError(saveError.message)
      return
    }
    setDraft(null)
    void load()
  }

  async function remove(row: Row) {
    if (!row.id || !window.confirm('确定删除这条记录吗？此操作不可撤销。')) return
    const { error: deleteError } = await client.from(config.table).delete().eq('id', row.id)
    if (deleteError) setError(deleteError.message)
    else void load()
  }

  function refLabel(table: string, id: unknown) {
    return refs[table]?.find((option) => option.id === id)?.label
  }

  return (
    <section className="grid gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-medium">{config.title}</h2>
        <Button onClick={() => setDraft(newDraft())}>新增</Button>
      </div>
      {error && <p role="alert" className="rounded-md bg-[#ae3b22]/10 p-3 text-sm text-[#ae3b22]">{error}</p>}
      {draft && (
        <DraftForm
          config={config}
          draft={draft}
          refs={refs}
          onChange={setDraft}
          onCancel={() => setDraft(null)}
          onSubmit={save}
          onError={setError}
        />
      )}
      <div className="overflow-x-auto rounded-lg bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-black/10 text-xs text-black/60">
            <tr>
              {config.columns.map((column) => <th key={column.name} className="px-3 py-2 font-normal">{column.label}</th>)}
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td className="px-3 py-4 text-black/60" colSpan={config.columns.length + 1}>加载中…</td></tr>
            ) : rows.length === 0 ? (
              <tr><td className="px-3 py-4 text-black/60" colSpan={config.columns.length + 1}>暂无数据</td></tr>
            ) : rows.map((row) => (
              <tr key={row.id} className="border-b border-black/5 last:border-0">
                {config.columns.map((column) => (
                  <td key={column.name} className="max-w-[240px] truncate px-3 py-2">
                    {column.ref ? refLabel(column.ref.table, row[column.name]) ?? '—' : formatCell(row[column.name], column.name)}
                  </td>
                ))}
                <td className="px-3 py-2 text-right whitespace-nowrap">
                  <Button variant="secondary" onClick={() => setDraft(editDraft(row))}>编辑</Button>
                  <Button variant="danger" className="ml-2" onClick={() => remove(row)}>删除</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function DraftForm({ config, draft, refs, onChange, onCancel, onSubmit, onError }: {
  config: TableConfig
  draft: Row
  refs: RefOptions
  onChange: (draft: Row) => void
  onCancel: () => void
  onSubmit: (event: React.FormEvent) => void
  onError: (message: string) => void
}) {
  const [uploading, setUploading] = useState<string | null>(null)
  const set = (name: string, value: unknown) => onChange({ ...draft, [name]: value })

  async function upload(field: Extract<FieldConfig, { kind: 'upload' }>, file: File) {
    setUploading(field.name)
    const safeName = file.name.replace(/[^\w.-]+/g, '_')
    const path = `${Date.now()}-${safeName}`
    const { error } = await supabase!.storage.from(field.bucket).upload(path, file, { contentType: file.type })
    if (error) {
      onError(`上传失败：${error.message}`)
      setUploading(null)
      return
    }
    const next: Row = { ...draft, [field.name]: path }
    if (field.durationField && !draft[field.durationField]) {
      const duration = await readAudioDuration(file)
      if (duration != null) next[field.durationField] = duration
    }
    onChange(next)
    setUploading(null)
  }

  return (
    <form className="grid gap-3 rounded-lg border border-[#d1df7e] bg-white p-4" onSubmit={onSubmit}>
      <h3 className="text-sm font-medium">{draft.id ? '编辑' : '新增'}{config.title}</h3>
      <div className="grid gap-3 md:grid-cols-2">
        {config.fields.map((field) => {
          const value = String(draft[field.name] ?? '')
          const wide = field.kind === 'textarea'
          return (
            <label key={field.name} className={`grid content-start gap-1 text-sm ${wide ? 'md:col-span-2' : ''}`}>
              <span>{field.label}{field.required && <span className="text-[#ae3b22]"> *</span>}</span>
              {field.kind === 'textarea' ? (
                <textarea className={`${inputClass} min-h-32`} value={value} onChange={(e) => set(field.name, e.target.value)} />
              ) : field.kind === 'select' ? (
                <select className={inputClass} value={value} required={field.required} onChange={(e) => set(field.name, e.target.value)}>
                  {!field.required && <option value="">（未设置）</option>}
                  {field.options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              ) : field.kind === 'ref' ? (
                <select className={inputClass} value={value} required={field.required} onChange={(e) => set(field.name, e.target.value)}>
                  <option value="">（未选择）</option>
                  {(refs[field.table] ?? []).map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
                </select>
              ) : field.kind === 'datetime' ? (
                <span className="flex gap-2">
                  <input className={inputClass} type="datetime-local" value={value} onChange={(e) => set(field.name, e.target.value)} />
                  <Button variant="secondary" onClick={() => set(field.name, toLocalInput(new Date().toISOString()))}>现在</Button>
                  <Button variant="ghost" onClick={() => set(field.name, '')}>清空</Button>
                </span>
              ) : field.kind === 'upload' ? (
                <span className="grid gap-1">
                  <input className={inputClass} value={value} required={field.required} placeholder="Storage 路径或 https:// 地址" onChange={(e) => set(field.name, e.target.value)} />
                  <input
                    type="file"
                    accept={field.accept}
                    className="text-xs"
                    disabled={uploading !== null}
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) void upload(field, file)
                    }}
                  />
                  {uploading === field.name && <span className="text-xs text-black/60">上传中…</span>}
                  {value && field.bucket === 'images' && (
                    <img src={storageUrl(field.bucket, value)} alt="" className="mt-1 size-20 rounded object-cover" />
                  )}
                  {value && field.bucket === 'audio' && <audio src={storageUrl(field.bucket, value)} controls className="mt-1 w-full" />}
                </span>
              ) : (
                <input
                  className={inputClass}
                  type={field.kind === 'number' ? 'number' : 'text'}
                  value={value}
                  required={field.required}
                  onChange={(e) => set(field.name, e.target.value)}
                />
              )}
              {field.hint && <span className="text-xs text-black/50">{field.hint}</span>}
            </label>
          )
        })}
      </div>
      <div className="flex gap-2">
        <Button type="submit" disabled={uploading !== null}>保存</Button>
        <Button variant="secondary" onClick={onCancel}>取消</Button>
      </div>
    </form>
  )
}
