import { describe, expect, it } from 'vitest'
import { applicationMailto, submitApplication } from './applications'

const sampleTrack = {
  id: 'e2b9c4d1-8a70-4f3e-b6c1-9d5a2e8f0b13',
  title: '白序/Prelude in White',
  description: '',
  audioUrl: '/assets/listening-demo.mp3',
  durationSec: 90,
  solarTerm: '小寒',
  claimStatus: 'available' as const,
  musicianName: '张琪儿 Qier Zhang',
  musicianBio: '',
}

describe('submitApplication', () => {
  it('builds a mailto link with track and applicant details', async () => {
    const result = await submitApplication(sampleTrack, 'artist@example.com', 'studio@example.com')
    expect(result.kind).toBe('mailto')
    if (result.kind !== 'mailto') return
    expect(result.href.startsWith('mailto:studio@example.com?')).toBe(true)
    const decoded = decodeURIComponent(result.href)
    expect(decoded).toContain('subject=申请共创：白序/Prelude in White')
    expect(decoded).toContain('作品：白序/Prelude in White')
    expect(decoded).toContain('音乐人：张琪儿 Qier Zhang')
    expect(decoded).toContain('节气：小寒')
    expect(decoded).toContain('申请人邮箱：artist@example.com')
  })

  it('rejects invalid email and claimed tracks', async () => {
    expect(await submitApplication(sampleTrack, 'not-an-email', 'studio@example.com')).toEqual({
      kind: 'invalid_email',
    })
    expect(
      await submitApplication({ ...sampleTrack, claimStatus: 'in_progress' }, 'artist@example.com', 'studio@example.com'),
    ).toEqual({ kind: 'claimed' })
  })

  it('is unavailable when the contact email is not configured', async () => {
    expect(await submitApplication(sampleTrack, 'artist@example.com', '')).toEqual({ kind: 'unavailable' })
  })
})

describe('applicationMailto', () => {
  it('returns empty without a recipient', () => {
    expect(applicationMailto(sampleTrack, 'artist@example.com', '', '')).toBe('')
  })
})
