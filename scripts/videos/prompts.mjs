// npm run videos:prompts   Writes one ready-to-paste generation prompt per exercise to video-production/prompts/.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { ROOT } from './lib.mjs'
const idn = JSON.parse(readFileSync(join(ROOT, 'video-production/identity.json'), 'utf8'))
const mo = JSON.parse(readFileSync(join(ROOT, 'video-production/motions.json'), 'utf8')).exercises
const dir = join(ROOT, 'video-production/prompts'); mkdirSync(dir, { recursive: true })
const view = { front: 'Front-facing view, camera directly in front of him.', side: 'Side-on profile view, camera at his side at the same distance and height.', '3q': 'Three-quarter front view (about 35° off front).' }
for (const [id, m] of Object.entries(mo)) {
  const eq = m.equipment.filter((x) => x !== 'None').join(', ')
  const text = `${idn.identity}\n\nExercise: ${m.name}. ${view[m.camera]} ${eq ? `Equipment: ${eq}. ` : 'No equipment. '}\nMovement: ${m.motion}\n\nSetting: ${idn.studio}\nCamera: ${idn.camera}\nStyle: ${idn.style}\nLength: about ${m.loopSeconds} seconds, one smooth looping cycle (end pose = start pose).\n\nNegative prompt: ${idn.negative}\n\nREFERENCE: attach video-production/reference/aibee-front-fullbody.png (primary full-body outfit reference) and video-production/reference/aibee-master-reference.png (turnaround sheet) as the character/identity references.\nOUTPUT: ${idn.output}\n`
  writeFileSync(join(dir, `${id}.txt`), text)
}
console.log(`wrote ${Object.keys(mo).length} prompts to video-production/prompts/`)
