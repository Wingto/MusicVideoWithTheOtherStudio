/** Resolves a file in `public/assets/` against the deployed base path (e.g. `/<repo>/` on GitHub Pages). */
export function asset(name: string) {
  return `${import.meta.env.BASE_URL}assets/${name}`
}
