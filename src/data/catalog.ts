import { AUDIO_BUCKET, storageUrl, supabase } from '@/lib/supabase'
import { fallbackTracks } from './fallback'
import type { Catalog, ClaimStatus, Track } from './types'

type TrackRow = {
  id: string
  title: string
  description: string | null
  audio_path: string
  duration_sec: number | null
  solar_term: string | null
  claim_status: ClaimStatus
  musician: { name: string; bio: string | null } | null
}

export async function loadCatalog(): Promise<Catalog> {
  if (!supabase) return { tracks: fallbackTracks, source: 'fallback' }

  const { data, error } = await supabase
    .from('tracks')
    .select('id, title, description, audio_path, duration_sec, solar_term, claim_status, musician:musicians(name, bio)')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true })
    .returns<TrackRow[]>()

  if (error) throw error

  const tracks: Track[] = (data ?? []).map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description ?? '',
    audioUrl: storageUrl(AUDIO_BUCKET, row.audio_path),
    durationSec: row.duration_sec,
    solarTerm: row.solar_term ?? '',
    claimStatus: row.claim_status,
    musicianName: row.musician?.name ?? '',
    musicianBio: row.musician?.bio ?? '',
  }))

  return { tracks, source: 'supabase' }
}
