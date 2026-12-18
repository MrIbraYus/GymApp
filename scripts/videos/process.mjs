// npm run videos:process -- <exercise-id> <raw-clip>   Converts a raw clip into the app's MP4 + WebM + poster (silent, 4:5, 720x900, 30 fps).
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { loadEx, VID_DIR, probe } from './lib.mjs'
const [id, input] = process.argv.slice(2)
const e = loadEx().exercises.find((x) => x.id === id)
if (!e || !input || !existsSync(input)) { console.error('usage: npm run videos:process -- <exercise-id> <input-file>\nids: ' + loadEx().exercises.map((x) => x.id).join(', ')); process.exit(2) }
const src = probe(input)
if (Math.abs(src.w / src.h - 0.8) > 0.02) console.warn(`note: source is ${src.w}x${src.h}; it will be centre-cropped to 4:5 – make sure Coach Aibee's hands and feet stay in frame.`)
mkdirSync(join(VID_DIR, 'posters'), { recursive: true })
const vf = 'scale=720:900:force_original_aspect_ratio=increase,crop=720:900,fps=30,format=yuv420p'
const run = (args) => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', input, ...args], { stdio: 'inherit' })
const mp4 = join(VID_DIR, `${id}.mp4`), webm = join(VID_DIR, `${id}.webm`), poster = join(VID_DIR, 'posters', `${id}.jpg`)
run(['-an', '-vf', vf, '-c:v', 'libx264', '-profile:v', 'main', '-crf', '26', '-preset', 'slow', '-movflags', '+faststart', mp4])
run(['-an', '-vf', vf, '-c:v', 'libvpx-vp9', '-crf', '36', '-b:v', '0', '-row-mt', '1', webm])
run(['-vf', vf, '-frames:v', '1', '-q:v', '4', poster])
for (const f of [mp4, webm, poster]) console.log(`${f.replace(VID_DIR + '/', '').padEnd(28)} ${(statSync(f).size / 1024).toFixed(0)} KB`)
console.log(`\nDone. The clip stays hidden in the app until you review it and run:  npm run videos:approve -- ${id}`)
