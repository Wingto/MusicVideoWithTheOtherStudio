import { contactEmail, supabase } from '@/lib/supabase'
import type { Track } from './types'

export type ApplyResult =
  | { kind: 'ok' }
  | { kind: 'duplicate' }
  | { kind: 'claimed' }
  | { kind: 'rate_limited' }
  | { kind: 'invalid_email' }
  | { kind: 'mailto'; href: string }
  | { kind: 'unavailable' }
  | { kind: 'error' }

export function canSubmitToDatabase(track: Track) {
  return Boolean(supabase) && !track.id.startsWith('demo-')
}

export function applicationMailto(track: Track, email: string) {
  if (!contactEmail) return ''
  const subject = `申请共创：${track.title}`
  const body = [
    `作品：${track.title}`,
    `音乐人：${track.musicianName}`,
    `申请人邮箱：${email}`,
    '',
    '（可在此补充个人介绍或作品链接）',
  ].join('\n')
  return `mailto:${contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

export async function submitApplication(track: Track, email: string): Promise<ApplyResult> {
  if (!supabase || !canSubmitToDatabase(track)) {
    const href = applicationMailto(track, email)
    return href ? { kind: 'mailto', href } : { kind: 'unavailable' }
  }

  const { data, error } = await supabase.rpc('submit_application', {
    p_track_id: track.id,
    p_email: email,
  })
  if (error) return { kind: 'error' }

  switch (data) {
    case 'ok':
    case 'duplicate':
    case 'claimed':
    case 'rate_limited':
    case 'invalid_email':
      return { kind: data }
    default:
      return { kind: 'error' }
  }
}
