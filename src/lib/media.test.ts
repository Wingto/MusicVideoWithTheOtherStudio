import { describe, expect, it } from 'vitest'
import { asset, mediaUrl } from './media'

describe('mediaUrl', () => {
  it('prefixes repo-relative paths with the GitHub Pages base', () => {
    expect(mediaUrl('/media/audio/a.mp3', '/MusicVideoWithTheOtherStudio/')).toBe(
      '/MusicVideoWithTheOtherStudio/media/audio/a.mp3',
    )
    expect(mediaUrl('assets/listening-demo.mp3', '/MusicVideoWithTheOtherStudio/')).toBe(
      '/MusicVideoWithTheOtherStudio/assets/listening-demo.mp3',
    )
  })

  it('leaves remote URLs unchanged for GitHub Releases and other hosts', () => {
    const release = 'https://github.com/Wingto/MusicVideoWithTheOtherStudio/releases/download/v1/clip.mp4'
    expect(mediaUrl(release, '/MusicVideoWithTheOtherStudio/')).toBe(release)
  })

  it('returns empty for missing values', () => {
    expect(mediaUrl('', '/')).toBe('')
    expect(mediaUrl(null, '/')).toBe('')
  })
})

describe('asset', () => {
  it('points at public/assets under the base path', () => {
    expect(asset('paper-grain.svg', '/repo/')).toBe('/repo/assets/paper-grain.svg')
  })
})
