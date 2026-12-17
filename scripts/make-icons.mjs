import { createRequire } from 'node:module'
const { chromium } = createRequire(import.meta.url)('playwright')
import { readFileSync } from 'node:fs'
const svg = readFileSync('public/favicon.svg', 'utf8')
const b = await chromium.launch(); const p = await b.newPage()
async function out(file, size, pad = 0) {
  await p.setViewportSize({ width: size, height: size })
  await p.setContent(`<body style="margin:0;background:#070908;display:grid;place-items:center;height:100vh"><div style="width:${size - pad * 2}px">${svg.replace('<svg ', `<svg width="100%" `)}</div></body>`)
  await p.screenshot({ path: `public/${file}` })
}
await out('icon-192.png', 192); await out('icon-512.png', 512); await out('icon-512-maskable.png', 512, 80); await out('apple-touch-icon.png', 180)
await b.close()
