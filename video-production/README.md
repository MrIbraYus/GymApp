# Coach Aibee video production pack

Master identity reference: `reference/aibee-master-reference.png` (plus `reference/aibee-front-fullbody.png`, the clean full-body front view – attach both to every generation).
Shared look (identity, studio, camera, negative prompt, output spec): `identity.json`. Per-exercise movement scripts: `motions.json`.

## Workflow (one clip per exercise)
1. `npm run videos:prompts` → ready-to-paste prompts in `prompts/<exercise-id>.txt` (identity + exact movement mechanics + studio + camera + negatives).
2. Generate the clip with your video tool, attaching the master reference. Keep **the same studio, framing and lighting** for every clip
   (standing moves: front/¾ view; floor moves: side view – same distance and height, locked camera, full body incl. hands and feet).
3. `npm run videos:process -- squats path/to/raw.mp4` → writes `public/videos/exercises/squats.mp4`, `.webm`, `posters/squats.jpg`
   (silent, 4:5, 720×900, 30 fps, faststart, small).
4. **Review the clip yourself** (see checklist) and only then `npm run videos:approve -- squats`. Until approved the app shows the
   "coming soon" card – an unreviewed clip is never shown to users. (QA can preview unapproved clips by setting
   `localStorage['fitr-preview-videos'] = '1'` in the browser.)
5. `npm run videos:check` shows coverage and validates every file (silent, h264 MP4, size, duration, aspect). Commit the files.

## Review checklist (why approval is manual)
AI video can drift: faces, outfits and logos change, limbs warp, and the exercise form can look right but be unsafe. Check each clip for:
- Same face, beard, hair, skin tone, outfit, watch and shoes as the reference; same studio; no text/watermark/extra people.
- Whole body visible; hands and feet never cropped or distorted (no extra/missing fingers).
- Technique matches `motions.json` and the catalogue's start/finish positions: neutral spine, knees tracking over toes, elbows ~45° in push-ups,
  no swinging in curls, hips level in bird-dog, etc. Reject anything physically impossible.
- Loops cleanly (last frame ≈ first frame) and the tempo is slow enough to copy.
