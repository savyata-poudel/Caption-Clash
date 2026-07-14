import { useEffect } from 'react'
import { useConfetti } from '@/hooks/useConfetti'

export interface ConfettiBurstProps {
  trigger: boolean
  variant?: 'burst' | 'fireworks'
}

/** Declarative wrapper: renders nothing, fires a confetti burst whenever `trigger` flips true. */
export function ConfettiBurst({ trigger, variant = 'burst' }: ConfettiBurstProps) {
  const { burst, fireworks } = useConfetti()

  useEffect(() => {
    if (!trigger) return
    if (variant === 'fireworks') fireworks()
    else burst()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trigger, variant])

  return null
}
