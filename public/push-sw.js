// Imported by the generated service worker (see vite.config.ts → workbox.importScripts).
// Handles Web Push messages and notification taps. Browsers require every push to show a notification.
self.addEventListener('push', (event) => {
  let data = {}
  try { data = event.data ? event.data.json() : {} } catch { /* plain-text payload */ }
  const title = typeof data.title === 'string' && data.title ? data.title.slice(0, 80) : 'FitR'
  const body = typeof data.body === 'string' ? data.body.slice(0, 200) : 'Your workout is ready when you are.'
  event.waitUntil(self.registration.showNotification(title, {
    body, tag: 'fitr-reminder', icon: 'icon-192.png', badge: 'icon-192.png', data: { url: './#/' },
  }))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  // Always open inside this app's own scope, whatever the payload says.
  const target = new URL('./#/', self.registration.scope).href
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const mine = all.find((c) => c.url.startsWith(self.registration.scope))
    if (mine) { await mine.focus(); return }
    await self.clients.openWindow(target)
  })())
})
