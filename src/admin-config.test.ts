import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const config = readFileSync(new URL('../public/admin/config.yml', import.meta.url), 'utf8')
const workflow = readFileSync(new URL('../.github/workflows/deploy.yml', import.meta.url), 'utf8')
const pkg = readFileSync(new URL('../package.json', import.meta.url), 'utf8')

describe('GitHub-only admin and deploy', () => {
  it('uses Sveltia CMS with GitHub token login and JSON collections', () => {
    expect(config).toContain('name: github')
    expect(config).toContain('auth_methods: [token]')
    expect(config).toContain('file: content/musicians.json')
    expect(config).toContain('file: content/tracks.json')
    expect(config).toContain('file: content/visual_creators.json')
    expect(config).toContain('file: content/visual_works.json')
    expect(config).not.toMatch(/supabase/i)
  })

  it('does not wire Supabase secrets into CI or runtime dependencies', () => {
    expect(workflow).not.toMatch(/SUPABASE/)
    expect(workflow).toContain('VITE_CONTACT_EMAIL')
    expect(pkg).not.toMatch(/@supabase/)
  })
})
