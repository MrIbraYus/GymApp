// Seamless-loop helpers: pick the best start/end frames of a clip and measure how well a clip loops.
import { execFileSync } from 'node:child_process'

const W = 48, H = 60
/** Tiny grayscale frames (W×H) at the given fps, as an array of Uint8Array. */
export function grayFrames(input, fps = 24, from = 0, dur) {
  const args = ['-loglevel', 'error', ...(from ? ['-ss', String(from)] : []), ...(dur ? ['-t', String(dur)] : []), '-i', input, '-an', '-vf', `fps=${fps},scale=${W}:${H},format=gray`, '-f', 'rawvideo', '-']
  const buf = execFileSync('ffmpeg', args, { maxBuffer: 1 << 28 })
  const n = Math.floor(buf.length / (W * H)); return Array.from({ length: n }, (_, i) => buf.subarray(i * W * H, (i + 1) * W * H))
}
export const mse = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) { const d = a[i] - b[i]; s += d * d } return s / a.length }

/**
 * Find frames s<e (at least minSec apart) where the pose AND its direction of motion match, so the clip can wrap e→s invisibly.
 * Matching the neighbouring frames too avoids pairing "going down" with "coming up".
 */
export function findLoop(frames, fps, minSec) {
  const minLen = Math.round(minSec * fps); const cost = (s, e) => mse(frames[s], frames[e]) + mse(frames[s + 1], frames[e + 1]) + mse(frames[s - 1], frames[e - 1])
  const cands = []
  for (let s = 1; s < frames.length - minLen - 1; s++) for (let e = s + minLen; e < frames.length - 1; e++) cands.push({ s, e, c: cost(s, e) })
  if (!cands.length) return null
  const best = Math.min(...cands.map((x) => x.c))
  // among near-equally good seams prefer the longest cycle (a full repetition rather than a fragment)
  const pick = cands.filter((x) => x.c <= best * 1.15 + 0.5).sort((a, b) => (b.e - b.s) - (a.e - a.s))[0]
  return { start: pick.s / fps, end: pick.e / fps, cost: pick.c / 3 }
}

/**
 * How visible the wrap is: the jump from the last frame to the first, relative to the normal frame-to-frame change
 * right around the seam (so a loop that is mid-motion at the seam is judged fairly). Around 1 = seamless, above ~2.5 = a visible snap.
 */
export function seamScore(file, fps = 30) {
  const f = grayFrames(file, fps); const steps = f.slice(1).map((x, i) => mse(f[i], x))
  const near = [...steps.slice(-5), ...steps.slice(0, 5)]; const typical = Math.max(near.reduce((a, b) => a + b, 0) / near.length, 0.05)
  const wrap = mse(f[f.length - 1], f[0])
  return { frames: f.length, wrap, typicalStep: typical, ratio: wrap / typical }
}
