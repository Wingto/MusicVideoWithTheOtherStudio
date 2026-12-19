/** Resolves a CMS / repo path against the deployed base (e.g. `/<repo>/` on GitHub Pages). */
export function mediaUrl(path: string | null | undefined, base = import.meta.env.BASE_URL) {
  if (!path) return ''
  const trimmed = path.trim()
  if (!trimmed) return ''
  if (/^(https?:|data:|blob:)/i.test(trimmed)) return trimmed
  return `${base}${trimmed.replace(/^\//, '')}`
}

/** Resolves a file in `public/assets/` against the deployed base path. */
export function asset(name: string, base = import.meta.env.BASE_URL) {
  return `${base}assets/${name}`
}
