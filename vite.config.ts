import { defineConfig, type Plugin } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { copyFileSync, mkdirSync } from 'node:fs'
import path from 'node:path'

function copySveltiaCms(): Plugin {
  return {
    name: 'copy-sveltia-cms',
    buildStart() {
      const src = path.resolve(import.meta.dirname, 'node_modules/@sveltia/cms/dist/sveltia-cms.js')
      const destDir = path.resolve(import.meta.dirname, 'public/admin')
      mkdirSync(destDir, { recursive: true })
      copyFileSync(src, path.join(destDir, 'sveltia-cms.js'))
    },
  }
}

// BASE_PATH is set by the GitHub Pages workflow, e.g. `/MusicVideoWithTheOtherStudio/`,
// or `/` when the site is served from a custom domain.
export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [copySveltiaCms(), react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
