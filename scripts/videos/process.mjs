// npm run videos:process -- <exercise-id> <raw-clip> [--fit native|crop|contain] [--crop-y 0..1] [--no-loop] [--out <dir>]
// Converts a raw clip into the app's MP4 + WebM + poster (silent, 30 fps) and makes it loop perfectly:
//   1. finds the start/end frames whose pose AND direction of motion match, and trims the clip to that cycle;
//   2. if those two frames are not near-identical, cross-fades the seam (otherwise it is a frame-exact cut, no blending);
//   3. takes the poster from the loop's first frame, and records the clip's aspect ratio (so the app shows it uncropped)
//      and a content hash (so a replaced clip is never served stale from the browser or offline cache).
//   --fit native    (default) keep the clip's own shape, scaled down to at most 960 px on the long side
//   --fit crop      centre-crop to 4:5 portrait (720x900); --crop-y sets the vertical centre (0 top … 1 bottom)
//   --fit contain   4:5 portrait with the whole frame kept and a blurred copy filling the sides
//   --window a,b    only look for the loop between a and b seconds (to skip idle time at the start or end of a clip)
//   --out <dir>     write somewhere other than public/videos/exercises (to try a clip without touching the app)
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { loadEx, saveEx, VID_DIR, probe } from './lib.mjs'
import { findLoop, grayFrames, mse, seamScore } from './loop.mjs'
const argv = process.argv.slice(2); const flag = (n) => argv.includes(`--${n}`); const opt = (n, d) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d }
const [id, input] = argv.filter((a, i) => !a.startsWith('--') && !(i > 0 && ['--fit', '--crop-y', '--out', '--window'].includes(argv[i - 1])))
const data = loadEx(); const e = data.exercises.find((x) => x.id === id)
if (!e || !input || !existsSync(input)) { console.error('usage: npm run videos:process -- <exercise-id> <input-file> [options]\nids: ' + data.exercises.map((x) => x.id).join(', ')); process.exit(2) }
const src = probe(input)
const OUT = opt('out', VID_DIR); mkdirSync(join(OUT, 'posters'), { recursive: true })
const mp4 = join(OUT, `${id}.mp4`), webm = join(OUT, `${id}.webm`), poster = join(OUT, 'posters', `${id}.jpg`)

const fit = opt('fit', 'native'); const cropY = Math.min(1, Math.max(0, Number(opt('crop-y', '0.5'))))
const even = (n) => 2 * Math.round(n / 2)
let frame, outW, outH
if (fit === 'native') {
  const k = Math.min(1, 960 / Math.max(src.w, src.h)); outW = even(src.w * k); outH = even(src.h * k)
  frame = `scale=${outW}:${outH}`
} else {
  outW = 720; outH = 900
  frame = fit === 'contain'
    ? 'split[bg][fg];[bg]scale=720:900:force_original_aspect_ratio=increase,crop=720:900,boxblur=28:4[b];[fg]scale=720:900:force_original_aspect_ratio=decrease[f];[b][f]overlay=(W-w)/2:(H-h)/2'
    : `scale=720:900:force_original_aspect_ratio=increase,crop=720:900:(iw-720)/2:(ih-900)*${cropY}`
}
const base = `${frame},fps=30,format=yuv420p`

// Perfect loop: pick the cycle [start, end] whose ends match. A near-identical pair is a straight cut; otherwise cross-fade the tail into the head.
let trim = [], vf = base
if (!flag('no-loop')) {
  const [wa, wb] = opt('window', '').split(',').map(Number); const w0 = Number.isFinite(wa) ? Math.round(wa * 24) : 0
  const all = grayFrames(input, 24); const frames = Number.isFinite(wa) && Number.isFinite(wb) ? all.slice(w0, Math.round(wb * 24)) : all; const off = w0 / 24
  const steps = frames.slice(1).map((x, i) => mse(frames[i], x)).sort((a, b) => a - b)
  const typical = Math.max(steps[Math.floor(steps.length / 2)], 0.05)
  const L0 = findLoop(frames, 24, Math.min(Math.max(src.dur * 0.25, 1.5), frames.length / 24 - 0.4)); const L = L0 && { ...L0, start: L0.start + off, end: L0.end + off }
  if (L) {
    const len = L.end - L.start; const exact = L.cost <= typical; console.log(`  seam cost ${L.cost.toFixed(2)} vs typical step ${typical.toFixed(2)}`)
    trim = ['-ss', L.start.toFixed(3), '-t', len.toFixed(3)]
    if (exact) console.log(`loop: ${L.start.toFixed(2)}s–${L.end.toFixed(2)}s of ${src.dur.toFixed(1)}s (${len.toFixed(1)}s cycle, frame-exact cut: ends match)`)
    else {
      const T = Math.min(0.25, len / 4)
      vf = `${base},split=2[a][b];[a]trim=start=${T}:end=${len},setpts=PTS-STARTPTS[m];[b]trim=start=0:end=${T},setpts=PTS-STARTPTS[h];[m][h]xfade=transition=fade:duration=${T}:offset=${(len - 2 * T).toFixed(3)},format=yuv420p`
      console.log(`loop: ${L.start.toFixed(2)}s–${L.end.toFixed(2)}s of ${src.dur.toFixed(1)}s (${len.toFixed(1)}s cycle, ${T}s cross-fade over the seam)`)
    }
  } else console.warn('loop: clip too short to find a seam; exporting as is')
}
const run = (args) => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...trim, '-i', input, ...args], { stdio: 'inherit' })
run(['-an', '-filter_complex', vf, '-c:v', 'libx264', '-profile:v', 'main', '-crf', '24', '-preset', 'slow', '-movflags', '+faststart', mp4])
run(['-an', '-filter_complex', vf, '-c:v', 'libvpx-vp9', '-crf', '34', '-b:v', '0', '-row-mt', '1', webm])
// the poster is the loop's own first frame, so the video never "jumps" when it starts playing
execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', mp4, '-frames:v', '1', '-q:v', '3', poster], { stdio: 'inherit' })

{ const q = seamScore(mp4, 30); console.log(`seam check: wrap jump is ${q.ratio.toFixed(1)}× a normal frame step ${q.ratio < 2.5 ? '(seamless)' : '(visible – try --no-loop or a different clip)'}`) }
for (const f of [mp4, webm, poster]) console.log(`${f.replace(OUT + '/', '').padEnd(28)} ${(statSync(f).size / 1024).toFixed(0)} KB`)
if (OUT === VID_DIR) {
  const h = createHash('sha1'); for (const f of [mp4, webm, poster]) h.update(readFileSync(f))
  e.video = { ...(e.video ?? {}), aspect: Number((outW / outH).toFixed(4)), v: h.digest('hex').slice(0, 8) }; saveEx(data)
  console.log(`\nDone (${outW}x${outH}). The clip stays hidden in the app until you review it and run:  npm run videos:approve -- ${id}`)
} else console.log('\nWritten outside the app, nothing changed.')
