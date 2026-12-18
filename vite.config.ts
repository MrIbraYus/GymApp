import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// GitHub Pages serves the repo at /<repo>/. Override with VITE_BASE if needed.
const base = process.env.VITE_BASE ?? '/GymApp/'

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['apple-touch-icon.png', 'favicon.svg'],
      manifest: {
        name: 'FitR – Fitness Room',
        short_name: 'FitR',
        description: 'Your personal fitness room: workouts, streaks and progress.',
        theme_color: '#070908',
        background_color: '#070908',
        display: 'standalone',
        orientation: 'portrait',
        start_url: base,
        scope: base,
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallback: `${base}index.html`,
        importScripts: ['push-sw.js'],
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2}'],
        // Exercise clips are cached only when the person downloads them (Profile → Exercise videos offline).
        // Range requests are required for <video> playback from cache on iOS Safari.
        runtimeCaching: [{
          urlPattern: new RegExp(`${base}videos/`), // a regex serialises into the worker; a closure over `base` would not
          handler: 'CacheFirst',
          options: { cacheName: 'fitr-videos', rangeRequests: true, cacheableResponse: { statuses: [200] } },
        }],
      },
    }),
  ],
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
})
