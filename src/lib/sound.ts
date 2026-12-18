/** Small synthesized sound effects (Web Audio) – no audio files, no licensing. Respects the user's setting. */
let ctx: AudioContext | null = null
function ac() {
  try { ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)() } catch { return null }
  if (ctx?.state === 'suspended') void ctx.resume()
  return ctx
}
function tone(freq: number, start: number, dur: number, vol = 0.12, type: OscillatorType = 'sine') {
  const c = ac(); if (!c) return
  const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = freq
  const t = c.currentTime + start
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02)
}
export const sfx = {
  /** call from a user gesture once so iOS unlocks audio */ unlock: () => { ac() },
  /** soft clock tick, once per second while a timer runs */ tick: () => tone(1500, 0, 0.035, 0.07, 'square'),
  /** last-five-seconds countdown beep; n = whole seconds left (5..1), the final one is higher and longer */
  countdown: (n: number) => (n <= 1 ? tone(1175, 0, 0.3, 0.14) : tone(784, 0, 0.14, 0.12)),
  go: () => tone(1320, 0, 0.22, 0.12),
  setDone: () => { tone(660, 0, 0.12); tone(880, 0.1, 0.18) },
  finish: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.3, 0.12)),
}
