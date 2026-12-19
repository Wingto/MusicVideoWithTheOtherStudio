import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

export const supabase: SupabaseClient | null = url && anonKey ? createClient(url, anonKey) : null

export const contactEmail = import.meta.env.VITE_CONTACT_EMAIL?.trim() || ''

export const AUDIO_BUCKET = 'audio'
export const IMAGE_BUCKET = 'images'

/** Absolute URLs are used as-is; anything else is a path inside a public Storage bucket. */
export function storageUrl(bucket: string, path: string | null | undefined) {
  if (!path) return ''
  if (/^https?:\/\//.test(path)) return path
  if (!supabase) return ''
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl
}
