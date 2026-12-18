import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// GitHub Pages serves the repo at /<repo>/. Override with VITE_BASE if needed.
const base = process.env.VITE_BASE ?? '/GymApp/'

// Content-Security-Policy, injected at build time so connect-src can name the configured Supabase project (and nothing else).
const supabaseUrl = process.env.VITE_SUPABASE_URL
const supabaseHosts = supabaseUrl ? [new URL(supabaseUrl).origin, new URL(supabaseUrl).origin.replace('https://', 'wss://')] : []
const csp = [
  "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:", "media-src 'self' blob:",
  "font-src 'self' data:", `connect-src 'self' ${supabaseHosts.join(' ')}`.trim(), "worker-src 'self'", "manifest-src 'self'",
  "object-src 'none'", "base-uri 'self'", "form-action 'self'",
].join('; ')

export default defineConfig({
  base,
  plugins: [
    { name: 'fitr-csp', apply: 'build', transformIndexHtml: (html) => html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${csp}" />`) },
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
  build: {
    // Libraries change rarely, so keeping them in their own files means an app update re-downloads only the (small) app chunk.
    rollupOptions: { output: { manualChunks: (id: string) => (id.includes('node_modules') ? (/react-router|@remix-run/.test(id) ? 'router' : /framer-motion|motion-dom|motion-utils/.test(id) ? 'motion' : /react|scheduler/.test(id) ? 'react' : undefined) : undefined) } },
    chunkSizeWarningLimit: 300,
  },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
})
