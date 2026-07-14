// Lightweight Web Audio sound synthesis — no external audio file assets required.

let ctx: AudioContext | null = null

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AudioCtx) return null
  ctx ??= new AudioCtx()
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function playTone(freq: number, duration: number, type: OscillatorType = 'sine', gainValue = 0.08, startDelay = 0) {
  const audioCtx = getContext()
  if (!audioCtx) return
  const osc = audioCtx.createOscillator()
  const gain = audioCtx.createGain()
  osc.type = type
  osc.frequency.value = freq
  const startTime = audioCtx.currentTime + startDelay
  gain.gain.setValueAtTime(0, startTime)
  gain.gain.linearRampToValueAtTime(gainValue, startTime + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration)
  osc.connect(gain)
  gain.connect(audioCtx.destination)
  osc.start(startTime)
  osc.stop(startTime + duration + 0.02)
}

/** Short click for each wheel segment the pointer passes. */
export function playTick(pitch = 1) {
  playTone(700 * pitch, 0.05, 'square', 0.05)
}

/** Triumphant ascending chime for a win / round result. */
export function playWinChime() {
  const notes = [523.25, 659.25, 783.99, 1046.5]
  notes.forEach((freq, i) => playTone(freq, 0.4, 'triangle', 0.09, i * 0.09))
}

/** Soft confirmation blip for successful submits. */
export function playSuccessBlip() {
  playTone(880, 0.12, 'sine', 0.07)
  playTone(1108.73, 0.18, 'sine', 0.06, 0.08)
}

/** Low buzz for errors / rejections. */
export function playErrorBuzz() {
  playTone(160, 0.25, 'sawtooth', 0.06)
}

/** Countdown urgency tick for the final seconds of a timer. */
export function playCountdownTick() {
  playTone(500, 0.08, 'square', 0.05)
}
