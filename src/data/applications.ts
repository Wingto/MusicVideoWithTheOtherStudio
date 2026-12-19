import { getContactEmail } from '@/lib/contact'
import type { Track } from './types'

export type ApplyResult =
  | { kind: 'mailto'; href: string }
  | { kind: 'invalid_email' }
  | { kind: 'claimed' }
  | { kind: 'unavailable' }

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function isValidEmail(email: string) {
  return EMAIL_PATTERN.test(email) && email.length <= 254
}

export function applicationMailto(
  track: Track,
  email: string,
  extraMessage = '',
  recipient = getContactEmail(),
) {
  if (!recipient) return ''
  const subject = `申请共创：${track.title}`
  const body = [
    `作品：${track.title}`,
    `音乐人：${track.musicianName}`,
    `节气：${track.solarTerm}`,
    `申请人邮箱：${email}`,
    extraMessage ? '' : null,
    extraMessage || '（可在此补充个人介绍或作品链接）',
  ]
    .filter((line) => line !== null)
    .join('\n')
  return `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

export async function submitApplication(
  track: Track,
  email: string,
  recipient = getContactEmail(),
): Promise<ApplyResult> {
  if (!isValidEmail(email)) return { kind: 'invalid_email' }
  if (track.claimStatus !== 'available') return { kind: 'claimed' }
  const href = applicationMailto(track, email, '', recipient)
  return href ? { kind: 'mailto', href } : { kind: 'unavailable' }
}
