/** Haptic feedback where supported (Android/Chromium). iOS Safari has no Vibration API; this is a safe no-op there. */
export const haptic = (ms = 10) => {
  try { navigator.vibrate?.(ms) } catch { /* unsupported */ }
}
