import { useMemo } from 'react'
import { cn } from '@/lib/utils'

interface Particle {
  id: number
  size: number
  left: number
  top: number
  delay: number
  duration: number
  color: string
  opacity: number
}

const COLORS = ['#7C3AED', '#EC4899', '#06B6D4', '#FACC15']

export interface FloatingParticlesProps {
  count?: number
  className?: string
}

/** Lightweight, dependency-free ambient background of softly animated blurred dots. */
export function FloatingParticles({ count = 24, className }: FloatingParticlesProps) {
  const particles = useMemo<Particle[]>(() => {
    return Array.from({ length: count }).map((_, i) => ({
      id: i,
      size: 6 + Math.random() * 18,
      left: Math.random() * 100,
      top: Math.random() * 100,
      delay: Math.random() * 6,
      duration: 8 + Math.random() * 10,
      color: COLORS[i % COLORS.length],
      opacity: 0.15 + Math.random() * 0.25,
    }))
  }, [count])

  return (
    <div className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)} aria-hidden>
      {particles.map((p) => (
        <span
          key={p.id}
          className="absolute animate-float-slow rounded-full blur-sm"
          style={{
            width: p.size,
            height: p.size,
            left: `${p.left}%`,
            top: `${p.top}%`,
            backgroundColor: p.color,
            opacity: p.opacity,
            animationDelay: `${p.delay}s`,
            animationDuration: `${p.duration}s`,
          }}
        />
      ))}
    </div>
  )
}
