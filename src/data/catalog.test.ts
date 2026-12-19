import { describe, expect, it } from 'vitest'
import { isPublished, mapCatalog } from './catalog'
import type { MusicianRecord, TrackRecord } from './types'

const musician: MusicianRecord = {
  id: 'm1',
  name: '张琪儿 Qier Zhang',
  bio: '简介',
}

function track(overrides: Partial<TrackRecord> = {}): TrackRecord {
  return {
    id: 't1',
    musician_id: 'm1',
    title: '白序/Prelude in White',
    description: '介绍',
    audio_path: '/media/audio/prelude.mp3',
    duration_sec: 90,
    solar_term: '小寒',
    claim_status: 'available',
    published_at: '2026-01-01T00:00:00.000Z',
    sort_order: 1,
    ...overrides,
  }
}

describe('isPublished', () => {
  it('hides drafts and future dates', () => {
    expect(isPublished(null)).toBe(false)
    expect(isPublished('')).toBe(false)
    expect(isPublished('2026-06-01T00:00:00.000Z', Date.parse('2026-01-01T00:00:00.000Z'))).toBe(false)
    expect(isPublished('2026-01-01T00:00:00.000Z', Date.parse('2026-06-01T00:00:00.000Z'))).toBe(true)
  })
})

describe('mapCatalog', () => {
  it('joins musicians, filters drafts, and sorts', () => {
    const tracks = mapCatalog(
      [musician],
      [
        track({ id: 'later', sort_order: 2, title: '后' }),
        track({ id: 'draft', published_at: '', title: '草稿' }),
        track({ id: 'first', sort_order: 0, title: '先' }),
      ],
      Date.parse('2026-06-01T00:00:00.000Z'),
    )

    expect(tracks.map((item) => item.id)).toEqual(['first', 'later'])
    expect(tracks[0]).toMatchObject({
      title: '先',
      musicianName: '张琪儿 Qier Zhang',
      musicianBio: '简介',
      solarTerm: '小寒',
      claimStatus: 'available',
      durationSec: 90,
    })
    expect(tracks[0].audioUrl).toContain('media/audio/prelude.mp3')
  })

  it('keeps claimed tracks visible with their status', () => {
    const [claimed] = mapCatalog(
      [musician],
      [track({ claim_status: 'in_progress' })],
      Date.parse('2026-06-01T00:00:00.000Z'),
    )
    expect(claimed.claimStatus).toBe('in_progress')
  })
})
