import { SOLAR_TERMS } from '@/data/types'
import { AUDIO_BUCKET, IMAGE_BUCKET } from '@/lib/supabase'

export type FieldConfig =
  | { name: string; label: string; kind: 'text' | 'textarea' | 'number' | 'datetime'; required?: boolean; hint?: string }
  | { name: string; label: string; kind: 'select'; options: { value: string; label: string }[]; required?: boolean; hint?: string }
  | { name: string; label: string; kind: 'ref'; table: string; labelColumn: string; required?: boolean; hint?: string }
  | {
      name: string
      label: string
      kind: 'upload'
      bucket: string
      accept: string
      /** Filled from the uploaded audio's metadata when empty. */
      durationField?: string
      required?: boolean
      hint?: string
    }

export type TableConfig = {
  table: string
  title: string
  orderBy: { column: string; ascending: boolean }[]
  columns: { name: string; label: string; ref?: { table: string; labelColumn: string } }[]
  fields: FieldConfig[]
}

const claimOptions = [
  { value: 'available', label: '可申请' },
  { value: 'in_progress', label: '已被领取（共创中）' },
  { value: 'completed', label: '已完成' },
]

export const musiciansConfig: TableConfig = {
  table: 'musicians',
  title: '音乐人',
  orderBy: [{ column: 'created_at', ascending: true }],
  columns: [{ name: 'name', label: '名字' }],
  fields: [
    { name: 'name', label: '名字', kind: 'text', required: true, hint: '如：张琪儿 Qier Zhang' },
    { name: 'bio', label: '音乐人介绍', kind: 'textarea' },
    { name: 'avatar_path', label: '头像', kind: 'upload', bucket: IMAGE_BUCKET, accept: 'image/*' },
  ],
}

export const tracksConfig: TableConfig = {
  table: 'tracks',
  title: '音乐作品',
  orderBy: [
    { column: 'sort_order', ascending: true },
    { column: 'created_at', ascending: true },
  ],
  columns: [
    { name: 'title', label: '作品名' },
    { name: 'musician_id', label: '音乐人', ref: { table: 'musicians', labelColumn: 'name' } },
    { name: 'solar_term', label: '节气' },
    { name: 'claim_status', label: '领取状态' },
    { name: 'published_at', label: '发布时间' },
  ],
  fields: [
    { name: 'title', label: '作品名', kind: 'text', required: true, hint: '如：白序/Prelude in White' },
    { name: 'musician_id', label: '音乐人', kind: 'ref', table: 'musicians', labelColumn: 'name', required: true },
    { name: 'description', label: '音乐介绍', kind: 'textarea' },
    {
      name: 'audio_path',
      label: '音频',
      kind: 'upload',
      bucket: AUDIO_BUCKET,
      accept: 'audio/*',
      durationField: 'duration_sec',
      required: true,
      hint: '上传到 Storage，或直接填写完整 https:// 地址',
    },
    { name: 'duration_sec', label: '时长（秒）', kind: 'number', hint: '上传音频时自动读取' },
    {
      name: 'solar_term',
      label: '节气',
      kind: 'select',
      options: SOLAR_TERMS.map((term) => ({ value: term, label: term })),
    },
    { name: 'claim_status', label: '领取状态', kind: 'select', options: claimOptions, required: true },
    { name: 'claimed_by', label: '领取的视觉创作人', kind: 'ref', table: 'visual_creators', labelColumn: 'name' },
    { name: 'sort_order', label: '排序（越小越靠前）', kind: 'number' },
    { name: 'published_at', label: '发布时间', kind: 'datetime', hint: '留空 = 草稿，不在网站显示' },
  ],
}

export const visualCreatorsConfig: TableConfig = {
  table: 'visual_creators',
  title: '视觉创作人',
  orderBy: [{ column: 'created_at', ascending: true }],
  columns: [
    { name: 'name', label: '名字' },
    { name: 'email', label: '邮箱' },
  ],
  fields: [
    { name: 'name', label: '名字', kind: 'text', required: true },
    { name: 'bio', label: '个人介绍', kind: 'textarea' },
    { name: 'email', label: '联系邮箱（仅后台可见）', kind: 'text', hint: '与申请邮箱一致时，审核通过会自动关联' },
  ],
}

export const visualWorksConfig: TableConfig = {
  table: 'visual_works',
  title: '视觉作品',
  orderBy: [{ column: 'created_at', ascending: true }],
  columns: [
    { name: 'title', label: '作品名' },
    { name: 'creator_id', label: '视觉创作人', ref: { table: 'visual_creators', labelColumn: 'name' } },
    { name: 'track_id', label: '对应音乐', ref: { table: 'tracks', labelColumn: 'title' } },
    { name: 'published_at', label: '发布时间' },
  ],
  fields: [
    { name: 'title', label: '作品名', kind: 'text', required: true },
    { name: 'creator_id', label: '视觉创作人', kind: 'ref', table: 'visual_creators', labelColumn: 'name', required: true },
    { name: 'track_id', label: '对应音乐作品', kind: 'ref', table: 'tracks', labelColumn: 'title' },
    { name: 'description', label: '作品介绍', kind: 'textarea' },
    { name: 'video_url', label: '视频地址', kind: 'text', hint: 'Cloudflare R2 / Stream 等外部地址' },
    {
      name: 'video_aspect',
      label: '视频比例',
      kind: 'select',
      options: [
        { value: '1:2', label: '1:2（竖屏）' },
        { value: '2:1', label: '2:1（横屏）' },
      ],
    },
    { name: 'video_width', label: '视频宽（像素）', kind: 'number' },
    { name: 'video_height', label: '视频高（像素）', kind: 'number', hint: '短边需 ≥ 1080' },
    { name: 'cover_path', label: '音乐封面（1:1）', kind: 'upload', bucket: IMAGE_BUCKET, accept: 'image/*' },
    { name: 'published_at', label: '发布时间', kind: 'datetime', hint: '留空 = 草稿' },
  ],
}
