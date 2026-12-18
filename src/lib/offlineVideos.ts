import { videoUrl, type Exercise } from './exercises'

/** Must match the cacheName used for /videos/ in vite.config.ts */
export const VIDEO_CACHE = 'fitr-videos'

const urlsOf = (ex: Exercise[]) => ex.filter((e) => e.video?.reviewed && e.video.mp4).flatMap((e) => [e.video!.mp4!, e.video!.poster].filter(Boolean).map((p) => videoUrl(e.video!, p!)))

export const supported = () => typeof caches !== 'undefined'

/** How many of the approved clips are already stored for offline use. */
export async function offlineStatus(ex: Exercise[]) {
  const urls = urlsOf(ex); if (!supported() || !urls.length) return { total: urls.length, saved: 0 }
  const cache = await caches.open(VIDEO_CACHE)
  const hits = await Promise.all(urls.map((u) => cache.match(u)))
  return { total: urls.length, saved: hits.filter(Boolean).length }
}

/** Download every approved clip and poster into the offline cache. Reports progress and stops on the first failure. */
export async function saveVideosOffline(ex: Exercise[], onProgress: (done: number, total: number) => void) {
  const urls = urlsOf(ex); const cache = await caches.open(VIDEO_CACHE); let done = 0; onProgress(0, urls.length)
  for (const u of urls) {
    if (!(await cache.match(u))) {
      const res = await fetch(u); if (!res.ok) throw new Error(`Could not download ${u.split('/').pop()}`)
      await cache.put(u, res)
    }
    onProgress(++done, urls.length)
  }
}

export async function clearOfflineVideos() { if (supported()) await caches.delete(VIDEO_CACHE) }
