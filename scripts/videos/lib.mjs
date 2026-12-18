import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
export const EX_JSON = join(ROOT, 'public/data/exercises.json')
export const VID_DIR = join(ROOT, 'public/videos/exercises')
export const loadEx = () => JSON.parse(readFileSync(EX_JSON, 'utf8'))
export const saveEx = (d) => writeFileSync(EX_JSON, JSON.stringify(d, null, 1) + '\n')
export const fileOf = (rel) => join(ROOT, 'public', rel)
export const have = (rel) => !!rel && existsSync(fileOf(rel))
export function probe(file) {
  const j = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_streams', '-show_format', file], { encoding: 'utf8' }))
  const v = j.streams.find((s) => s.codec_type === 'video')
  return { codec: v?.codec_name, w: v?.width, h: v?.height, fps: v?.r_frame_rate ? eval(v.r_frame_rate) : 0, dur: parseFloat(j.format.duration), audio: j.streams.some((s) => s.codec_type === 'audio'), bytes: statSync(file).size }
}
/** Returns {errors, warnings} for one exercise's files. */
export function validate(e) {
  const errors = [], warnings = [], v = e.video || {}
  const mp4 = have(v.mp4), webm = have(v.webm)
  if (!mp4 && !webm) return { missing: true, errors, warnings }
  for (const [kind, rel, ok] of [['mp4', v.mp4, mp4], ['webm', v.webm, webm]]) {
    if (!ok) { warnings.push(`${kind} missing (MP4 is required for iOS; WebM is optional)`); continue }
    const p = probe(fileOf(rel))
    if (p.audio) errors.push(`${kind}: has an audio track (must be silent)`)
    if (kind === 'mp4' && p.codec !== 'h264') errors.push(`mp4: codec is ${p.codec}, expected h264`)
    if (kind === 'webm' && !['vp9', 'vp8', 'av1'].includes(p.codec)) errors.push(`webm: unexpected codec ${p.codec}`)
    if (p.bytes > 3 * 1024 * 1024) errors.push(`${kind}: ${(p.bytes / 1048576).toFixed(1)} MB is over the 3 MB limit`)
    else if (p.bytes > 1.5 * 1024 * 1024) warnings.push(`${kind}: ${(p.bytes / 1048576).toFixed(1)} MB (target ≤ 1.5 MB)`)
    if (p.dur < 1.5 || p.dur > 12) errors.push(`${kind}: duration ${p.dur.toFixed(1)}s outside 1.5–12 s`)
    if (Math.abs(p.w / p.h - (v.aspect ?? 0.8)) > 0.02) errors.push(`${kind}: shape ${p.w}x${p.h} does not match the recorded aspect ${v.aspect ?? '4:5'} (re-run videos:process)`)
    if (p.w < 540) warnings.push(`${kind}: width ${p.w}px is low (≥ 720 recommended)`)
    if (p.fps > 31) warnings.push(`${kind}: ${p.fps.toFixed(0)} fps (30 or less recommended)`)
  }
  if (!have(v.poster)) warnings.push('poster image missing')
  return { missing: false, errors, warnings }
}
