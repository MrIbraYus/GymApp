import { cloudEnabled, getSupabase } from './supabase'
import { isIosBrowser, isStandalone } from './pwa'

/** Public VAPID key (safe in the browser). The matching private key lives only in the Edge Function's secrets. */
const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined
export const pushConfigured = Boolean(cloudEnabled && VAPID_PUBLIC_KEY)

export type PushState = 'unconfigured' | 'unsupported' | 'needs-install' | 'needs-signin' | 'denied' | 'off' | 'on'
export interface PushPrefs { enabled: boolean; time: string; days: number[] }

const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

/** VAPID keys are URL-safe base64; pushManager.subscribe wants raw bytes. */
export function urlBase64ToBytes(s: string): Uint8Array {
  const b64 = (s + '='.repeat((4 - (s.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
}

const registration = async () => (await navigator.serviceWorker.ready)

export async function getPushState(signedIn: boolean): Promise<PushState> {
  if (!pushConfigured) return 'unconfigured'
  // iPhone only allows Web Push for apps added to the Home Screen
  if (isIosBrowser() && !isStandalone()) return 'needs-install'
  if (!supported()) return 'unsupported'
  if (!signedIn) return 'needs-signin'
  if (Notification.permission === 'denied') return 'denied'
  if (Notification.permission !== 'granted') return 'off'
  return (await (await registration()).pushManager.getSubscription()) ? 'on' : 'off'
}

const rowFor = (sub: PushSubscription, p: PushPrefs) => {
  const j = sub.toJSON()
  return { endpoint: sub.endpoint, p256dh: j.keys?.p256dh ?? '', auth: j.keys?.auth ?? '', enabled: p.enabled, reminder_time: p.time, workout_days: p.days, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC', updated_at: new Date().toISOString() }
}

async function saveRow(sub: PushSubscription, p: PushPrefs) {
  const db = await getSupabase(); if (!db) throw new Error('Cloud sync is not configured.')
  const { error } = await db.from('push_subscriptions').upsert(rowFor(sub, p), { onConflict: 'user_id,endpoint' })
  if (error) throw new Error(error.message)
}

/** Must be called from a tap: asks for permission, subscribes this device and registers it for reminders. */
export async function enablePush(p: PushPrefs): Promise<PushState> {
  const permission = await Notification.requestPermission()
  if (permission !== 'granted') return permission === 'denied' ? 'denied' : 'off'
  const reg = await registration()
  const sub = (await reg.pushManager.getSubscription()) ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToBytes(VAPID_PUBLIC_KEY!) as BufferSource })
  try { await saveRow(sub, p) } catch (e) { await sub.unsubscribe(); throw e }
  return 'on'
}

/** Keep the server's copy of time, days and time zone current. No-op unless this device is subscribed. */
export async function syncPushPrefs(p: PushPrefs) {
  if (!pushConfigured || !supported() || Notification.permission !== 'granted') return
  const sub = await (await registration()).pushManager.getSubscription(); if (sub) await saveRow(sub, p)
}

/** Turn reminders off for this device: removes the server row and the browser subscription. */
export async function disablePush() {
  if (!supported()) return
  const sub = await (await registration()).pushManager.getSubscription(); if (!sub) return
  const db = await getSupabase()
  if (db) await db.from('push_subscriptions').delete().eq('endpoint', sub.endpoint)
  await sub.unsubscribe()
}

/** Shows a notification through the service worker right now, to check permission and display on this device. It does not exercise the server. */
export async function showTestNotification() {
  const reg = await registration()
  await reg.showNotification('FitR test', { body: 'Notifications work on this device.', tag: 'fitr-test', icon: 'icon-192.png', badge: 'icon-192.png' })
}
