export type ClaimStatus = 'available' | 'in_progress' | 'completed'

export type Track = {
  id: string
  title: string
  description: string
  audioUrl: string
  durationSec: number | null
  solarTerm: string
  claimStatus: ClaimStatus
  musicianName: string
  musicianBio: string
  /** Shown under the player, e.g. when the built-in demo audio stands in for the real piece. */
  audioNote?: string
}

export type Catalog = {
  tracks: Track[]
  source: 'supabase' | 'fallback'
}

/** 二十四节气，从立冬开始，按项目时间线排序。 */
export const SOLAR_TERMS = [
  '立冬', '小雪', '大雪', '冬至', '小寒', '大寒',
  '立春', '雨水', '惊蛰', '春分', '清明', '谷雨',
  '立夏', '小满', '芒种', '夏至', '小暑', '大暑',
  '立秋', '处暑', '白露', '秋分', '寒露', '霜降',
] as const

/** 设计稿中固定展示的节气标签；数据中出现的其他节气会追加进来。 */
export const DEFAULT_SOLAR_TERMS = ['小雪', '大雪', '冬至', '小寒']

export function solarTermsFor(tracks: Track[]) {
  const terms = new Set([...DEFAULT_SOLAR_TERMS, ...tracks.map((track) => track.solarTerm).filter(Boolean)])
  const rank = (term: string) => {
    const index = (SOLAR_TERMS as readonly string[]).indexOf(term)
    return index === -1 ? SOLAR_TERMS.length : index
  }
  return [...terms].sort((a, b) => rank(a) - rank(b))
}
