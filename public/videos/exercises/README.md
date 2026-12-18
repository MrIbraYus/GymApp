# Exercise demonstration videos (Coach Aibee)

**No videos are included yet.** Real footage featuring Coach Aibee has to be produced/licensed separately; the app
shows a clear "demonstration video coming soon" state for any exercise whose file is missing. Nothing here is placeholder footage.

## Adding a video (no code change, no rebuild of the app logic)
1. Drop the files in this folder using the exercise `id` as the name, e.g. `squats.mp4` and `squats.webm`.
2. Optional poster image: `posters/squats.jpg`.
3. The paths are already declared per exercise in `public/data/exercises.json` (`video.mp4`, `video.webm`, `video.poster`).
   To replace a video, overwrite the file. To add a new exercise, add an entry to the JSON (later: a row in the Supabase `exercises` table).

Expected files: `squats`, `push-ups`, `lunges`, `plank`, `jumping-jacks`, `bicep-curls`, `glute-bridge`, `dumbbell-rows`,
`shoulder-press`, `leg-raises`, `bird-dog`, `cat-cow`, `hamstring-stretch`, `cross-body-shoulder-stretch`, `quad-stretch`.

## Encoding recommendations (mobile-first)
- Seamless loop of 2–6 s (one or a few clean reps), no audio track (`-an`).
- 720×900 (4:5) or 720×1280 (9:16) max, 30 fps, target ≤ 1.5 MB per clip.
- MP4 (H.264, `faststart` so it streams): 
  `ffmpeg -i in.mov -an -vf "scale=720:-2,fps=30" -c:v libx264 -profile:v main -crf 26 -preset slow -movflags +faststart squats.mp4`
- WebM (VP9, smaller): 
  `ffmpeg -i in.mov -an -vf "scale=720:-2,fps=30" -c:v libvpx-vp9 -crf 36 -b:v 0 squats.webm`
- Poster (first frame): `ffmpeg -i squats.mp4 -frames:v 1 -q:v 4 posters/squats.jpg`
- Do not use GIF.
