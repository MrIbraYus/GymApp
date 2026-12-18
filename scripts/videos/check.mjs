// npm run videos:check [-- --strict]   Reports coverage + validates every clip against the delivery spec.
import { loadEx, validate } from './lib.mjs'
const strict = process.argv.includes('--strict')
const rows = []; let bad = 0, ready = 0, missing = 0
for (const e of loadEx().exercises) {
  const r = validate(e)
  if (r.missing) { missing++; rows.push(`  –  ${e.id.padEnd(30)} no video yet`); continue }
  const status = r.errors.length ? '✗' : e.video.reviewed ? '✓' : '○'
  if (r.errors.length) bad++; else if (e.video.reviewed) ready++
  rows.push(`  ${status}  ${e.id.padEnd(30)} ${e.video.reviewed ? 'approved' : 'awaiting review'}`)
  r.errors.forEach((m) => rows.push(`        ERROR   ${m}`)); r.warnings.forEach((m) => rows.push(`        warning ${m}`))
  if (e.video.reviewed && r.errors.length) rows.push('        ^ approved but invalid – fix or run videos:unapprove')
}
console.log(rows.join('\n')); console.log(`\n${ready} approved · ${bad} with errors · ${missing} without video · ${rows.filter((r) => r.includes('awaiting')).length} awaiting review`)
process.exit(bad || (strict && missing) ? 1 : 0)
