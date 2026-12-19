import musiciansJson from '../../content/musicians.json'
import tracksJson from '../../content/tracks.json'
import { mediaUrl } from '@/lib/media'
import type { Catalog, ClaimStatus, MusicianRecord, Track, TrackRecord } from './types'

const CLAIM_STATUSES: ClaimStatus[] = ['available', 'in_progress', 'completed']

export function isPublished(publishedAt: string | null | undefined, now = Date.now()) {
  if (!publishedAt || !String(publishedAt).trim()) return false
  const time = Date.parse(publishedAt)
  return !Number.isNaN(time) && time <= now
}

function asClaimStatus(value: string | null | undefined): ClaimStatus {
  return CLAIM_STATUSES.includes(value as ClaimStatus) ? (value as ClaimStatus) : 'available'
}

function compareTracks(a: TrackRecord, b: TrackRecord) {
  const sort = (a.sort_order ?? 0) - (b.sort_order ?? 0)
  if (sort !== 0) return sort
  return String(a.created_at ?? '').localeCompare(String(b.created_at ?? ''))
}

export function mapCatalog(
  musicians: MusicianRecord[],
  tracks: TrackRecord[],
  now = Date.now(),
): Track[] {
  const musicianById = new Map(musicians.map((musician) => [musician.id, musician]))

  return [...tracks]
    .filter((row) => isPublished(row.published_at, now))
    .sort(compareTracks)
    .map((row) => {
      const musician = musicianById.get(row.musician_id)
      return {
        id: row.id,
        title: row.title,
        description: row.description ?? '',
        audioUrl: mediaUrl(row.audio_path),
        durationSec: row.duration_sec ?? null,
        solarTerm: row.solar_term ?? '',
        claimStatus: asClaimStatus(row.claim_status),
        musicianName: musician?.name ?? '',
        musicianBio: musician?.bio ?? '',
        audioNote: row.audio_note?.trim() || undefined,
      }
    })
}

export async function loadCatalog(): Promise<Catalog> {
  return {
    tracks: mapCatalog(musiciansJson as MusicianRecord[], tracksJson as TrackRecord[]),
  }
}
