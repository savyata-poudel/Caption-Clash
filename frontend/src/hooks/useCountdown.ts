import { useEffect, useRef, useState, useCallback } from 'react'

interface UseCountdownOptions {
  onComplete?: () => void
  autoStart?: boolean
}

export function useCountdown(totalSeconds: number, options: UseCountdownOptions = {}) {
  const { onComplete, autoStart = true } = options
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds)
  const [isRunning, setIsRunning] = useState(autoStart)
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete

  useEffect(() => {
    setSecondsLeft(totalSeconds)
  }, [totalSeconds])

  useEffect(() => {
    if (!isRunning) return
    if (secondsLeft <= 0) {
      onCompleteRef.current?.()
      return
    }
    const id = setTimeout(() => setSecondsLeft((s) => s - 1), 1000)
    return () => clearTimeout(id)
  }, [isRunning, secondsLeft])

  const reset = useCallback((seconds?: number) => {
    setSecondsLeft(seconds ?? totalSeconds)
  }, [totalSeconds])

  const pause = useCallback(() => setIsRunning(false), [])
  const start = useCallback(() => setIsRunning(true), [])

  const pct = totalSeconds > 0 ? Math.max(0, Math.min(100, (secondsLeft / totalSeconds) * 100)) : 0

  return { secondsLeft, isRunning, pct, reset, pause, start }
}

/** Countdown driven by an absolute end timestamp (ISO string or ms-since-epoch), useful for server-synced timers. */
export function useCountdownUntil(endsAt: string | number | undefined, onComplete?: () => void) {
  const [secondsLeft, setSecondsLeft] = useState(() =>
    endsAt ? Math.max(0, Math.round((new Date(endsAt).getTime() - Date.now()) / 1000)) : 0,
  )
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete

  useEffect(() => {
    if (!endsAt) return
    const tick = () => {
      const remaining = Math.max(0, Math.round((new Date(endsAt).getTime() - Date.now()) / 1000))
      setSecondsLeft(remaining)
      if (remaining <= 0) onCompleteRef.current?.()
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [endsAt])

  return secondsLeft
}
