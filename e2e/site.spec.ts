import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

test('footer studio logo is on welcome, listen, and artist', async ({ page }) => {
  async function expectFooterLogo() {
    const logo = page.locator('img[alt="THE OTHER·STUDIO"]').filter({ visible: true })
    await expect(logo).toHaveCount(1)
    await expect(logo).toHaveAttribute('src', /6d12a5cc7393aa3a\.png/)
    await expect(logo).toHaveJSProperty('naturalWidth', 125)
    await expect(logo).toHaveJSProperty('naturalHeight', 73)
  }

  await page.goto('/')
  await expectFooterLogo()

  await page.goto('/#listen')
  await expect(page.getByRole('heading', { name: '试听曲目' })).toBeAttached()
  await expectFooterLogo()

  await page.goto('/#artist')
  await expect(page.getByRole('heading', { name: '白序/Prelude in White' })).toBeVisible()
  await expectFooterLogo()
})

test('welcome → listen → apply via mailto', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('link', { name: '进入试听' })).toBeVisible()
  await page.getByRole('link', { name: '进入试听' }).click()

  await expect(page.getByRole('heading', { name: '试听曲目' })).toBeAttached()
  await expect(page.getByRole('button', { name: '小寒' })).toBeVisible()
  await expect(page.getByRole('button', { name: /^第 1 项：白序/ })).toBeVisible()

  await page.getByRole('link', { name: '白序/Prelude in White' }).click()
  await expect(page.getByRole('heading', { name: '白序/Prelude in White' })).toBeVisible()
  await expect(page.getByRole('heading', { name: /张琪儿/ })).toBeVisible()

  await page.getByLabel('填写可用电子邮件').fill('artist@example.com')
  await page.getByRole('button', { name: '申请共创' }).click()

  const mailto = page.getByRole('link', { name: '点此发送' })
  await expect(mailto).toBeVisible()
  const href = await mailto.getAttribute('href')
  expect(href).toMatch(/^mailto:studio@example\.com\?/)
  expect(decodeURIComponent(href ?? '')).toContain('申请人邮箱：artist@example.com')
  expect(decodeURIComponent(href ?? '')).toContain('白序/Prelude in White')
})

test('admin page is Sveltia CMS with token login', async ({ page }) => {
  await page.goto('/admin/')
  await expect(page.locator('script[src="sveltia-cms.js"]')).toHaveCount(1)
  await expect(page.getByRole('button', { name: /sign in using access token/i })).toBeVisible({ timeout: 30_000 })
})

test('repo JSON matches the original content model fields', () => {
  const musicians = JSON.parse(readFileSync('content/musicians.json', 'utf8')) as Array<Record<string, unknown>>
  const tracks = JSON.parse(readFileSync('content/tracks.json', 'utf8')) as Array<Record<string, unknown>>
  expect(musicians[0]).toEqual(expect.objectContaining({
    id: expect.any(String),
    name: expect.any(String),
    bio: expect.any(String),
    avatar_path: expect.any(String),
  }))
  expect(tracks[0]).toEqual(expect.objectContaining({
    id: expect.any(String),
    musician_id: musicians[0].id,
    title: expect.any(String),
    description: expect.any(String),
    audio_path: expect.any(String),
    duration_sec: expect.any(Number),
    solar_term: expect.any(String),
    claim_status: 'available',
    claimed_by: expect.any(String),
    published_at: expect.any(String),
    sort_order: expect.any(Number),
  }))
})
