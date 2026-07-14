import { useCallback } from 'react'
import confetti from 'canvas-confetti'

export function useConfetti() {
  const burst = useCallback((opts: { colors?: string[]; originY?: number } = {}) => {
    const colors = opts.colors ?? ['#7C3AED', '#EC4899', '#06B6D4', '#FACC15']
    const originY = opts.originY ?? 0.6

    void confetti({
      particleCount: 100,
      spread: 80,
      origin: { y: originY },
      colors,
      zIndex: 9999,
    })
    void confetti({
      particleCount: 60,
      angle: 60,
      spread: 60,
      origin: { x: 0, y: originY },
      colors,
      zIndex: 9999,
    })
    void confetti({
      particleCount: 60,
      angle: 120,
      spread: 60,
      origin: { x: 1, y: originY },
      colors,
      zIndex: 9999,
    })
  }, [])

  const fireworks = useCallback(() => {
    const duration = 2500
    const end = Date.now() + duration
    const colors = ['#7C3AED', '#EC4899', '#06B6D4', '#FACC15']
    ;(function frame() {
      void confetti({ particleCount: 4, angle: 60, spread: 55, origin: { x: 0 }, colors, zIndex: 9999 })
      void confetti({ particleCount: 4, angle: 120, spread: 55, origin: { x: 1 }, colors, zIndex: 9999 })
      if (Date.now() < end) requestAnimationFrame(frame)
    })()
  }, [])

  return { burst, fireworks }
}
