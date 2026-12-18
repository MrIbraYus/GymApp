// npm run videos:approve -- <id> [<id>…]   /   npm run videos:unapprove -- <id>
// Approval is the human review gate: confirm the movement is correct and safe, and that it looks like Coach Aibee.
import { loadEx, saveEx, validate } from './lib.mjs'
const off = process.argv[1].includes('unapprove'); const ids = process.argv.slice(2)
const d = loadEx(); let code = 0
for (const id of ids) {
  const e = d.exercises.find((x) => x.id === id); if (!e) { console.error('unknown exercise', id); code = 2; continue }
  if (!off) { const r = validate(e); if (r.missing || r.errors.length) { console.error(`${id}: cannot approve – ${r.missing ? 'no files' : r.errors.join('; ')}`); code = 1; continue } }
  e.video.reviewed = !off; console.log(`${id}: ${off ? 'unapproved' : 'approved'}`)
}
saveEx(d); process.exit(code)
