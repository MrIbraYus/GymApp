// npm run videos:process -- <exercise-id> <raw-clip> [--fit crop|contain] [--crop-y 0..1] [--no-loop]
// Converts a raw clip into the app's MP4 + WebM + poster (silent, 4:5, 720x900, 30 fps) and makes it loop seamlessly:
// it finds the start/end frames whose pose and motion match, trims to that cycle and cross-fades the seam.
//   --fit contain   keep the whole frame (blurred background fills the sides) instead of centre-cropping; use for tall full-body clips
//   --out <dir>     write somewhere other than public/videos/exercises (for trying a clip without touching the app)
//   --crop-y 0.6    where to centre the 4:5 crop vertically for tall sources (0 = top, 1 = bottom, default 0.5)
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { loadEx, VID_DIR, probe } from './lib.mjs'
import { findLoop, grayFrames, seamScore } from './loop.mjs'
const argv = process.argv.slice(2); const flag = (n) => argv.includes(`--${n}`); const opt = (n, d) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d }
const [id, input] = argv.filter((a, i) => !a.startsWith('--') && !(i > 0 && ['--fit', '--crop-y', '--out'].includes(argv[i - 1])))
const e = loadEx().exercises.find((x) => x.id === id)
if (!e || !input || !existsSync(input)) { console.error('usage: npm run videos:process -- <exercise-id> <input-file>\nids: ' + loadEx().exercises.map((x) => x.id).join(', ')); process.exit(2) }
const src = probe(input)
if (Math.abs(src.w / src.h - 0.8) > 0.02) console.warn(`note: source is ${src.w}x${src.h}; it will be centre-cropped to 4:5 – make sure Coach Aibee's hands and feet stay in frame.`)
const fit = opt('fit', 'crop'); const cropY = Math.min(1, Math.max(0, Number(opt('crop-y', '0.5'))))
const frame = fit === 'contain'
  ? 'split[bg][fg];[bg]scale=720:900:force_original_aspect_ratio=increase,crop=720:900,boxblur=28:4[b];[fg]scale=720:900:force_original_aspect_ratio=decrease[f];[b][f]overlay=(W-w)/2:(H-h)/2'
  : `scale=720:900:force_original_aspect_ratio=increase,crop=720:900:(iw-720)/2:(ih-900)*${cropY}`
const base = `${frame},fps=30,format=yuv420p`

// Seamless loop: choose the cycle [start, end] whose ends match, then cross-fade its tail into its head.
let trim = [], vf = base
if (!flag('no-loop')) {
  const rep = src.dur * 0.45
  const L = findLoop(grayFrames(input, 24), 24, Math.min(Math.max(rep, 1.5), src.dur - 0.6))
  if (L) {
    const len = L.end - L.start; const T = Math.min(0.25, len / 4)
    trim = ['-ss', L.start.toFixed(3), '-t', len.toFixed(3)]
    vf = `${base},split=2[a][b];[a]trim=start=${T}:end=${len},setpts=PTS-STARTPTS[m];[b]trim=start=0:end=${T},setpts=PTS-STARTPTS[h];[m][h]xfade=transition=fade:duration=${T}:offset=${(len - 2 * T).toFixed(3)},format=yuv420p`
    console.log(`loop: using ${L.start.toFixed(2)}s–${L.end.toFixed(2)}s of ${src.dur.toFixed(1)}s (${len.toFixed(1)}s cycle, ${T}s cross-fade)`)
  } else console.warn('loop: clip too short to find a seam; exporting as is')
}
const run = (args) => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...trim, '-i', input, ...args], { stdio: 'inherit' })
const OUT = opt('out', VID_DIR)
mkdirSync(join(OUT, 'posters'), { recursive: true })
const mp4 = join(OUT, `${id}.mp4`), webm = join(OUT, `${id}.webm`), poster = join(OUT, 'posters', `${id}.jpg`)
run(['-an', '-filter_complex', vf, '-c:v', 'libx264', '-profile:v', 'main', '-crf', '26', '-preset', 'slow', '-movflags', '+faststart', mp4])
run(['-an', '-filter_complex', vf, '-c:v', 'libvpx-vp9', '-crf', '36', '-b:v', '0', '-row-mt', '1', webm])
run(['-vf', base, '-frames:v', '1', '-q:v', '4', poster])
{ const q = seamScore(mp4, 30); console.log(`seam check: wrap jump is ${q.ratio.toFixed(1)}× a normal frame step ${q.ratio < 3 ? '(seamless)' : '(visible – try --no-loop or a different clip)'}`) }
for (const f of [mp4, webm, poster]) console.log(`${f.replace(OUT + '/', '').padEnd(28)} ${(statSync(f).size / 1024).toFixed(0)} KB`)
console.log(`\nDone. ${OUT === VID_DIR ? `The clip stays hidden in the app until you review it and run:  npm run videos:approve -- ${id}` : 'Written outside the app, nothing changed.'}`)
