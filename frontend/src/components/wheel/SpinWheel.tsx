import { useEffect, useRef, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import type { Challenge, SpinResult } from '@/types'
import { CHALLENGE_TYPE_META } from '@/lib/constants'
import { easeOutQuint } from '@/lib/utils'
import { playTick, playWinChime } from '@/lib/sound'
import { useConfetti } from '@/hooks/useConfetti'
import { cn } from '@/lib/utils'

export interface SpinWheelProps {
  segments: Challenge[]
  /** Bump this (e.g. increment) together with `result` to trigger a new spin animation. */
  spinToken: number
  result: SpinResult | null
  onLanded?: (result: SpinResult) => void
  size?: number
}

const SPIN_DURATION_MS = 4600
const EXTRA_SPINS = 6

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
}

function arcPath(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle)
  const end = polarToCartesian(cx, cy, r, startAngle)
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1'
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`
}

export function SpinWheel({ segments, spinToken, result, onLanded, size = 360 }: SpinWheelProps) {
  const [rotation, setRotation] = useState(0)
  const [isSpinning, setIsSpinning] = useState(false)
  const [justLanded, setJustLanded] = useState(false)
  const rafRef = useRef<number | null>(null)
  const lastTickSegmentRef = useRef(-1)
  const { burst } = useConfetti()
  const prevTokenRef = useRef(spinToken)

  const count = segments.length || 1
  const segmentAngle = 360 / count
  const radius = size / 2
  const center = radius

  const animate = useCallback(
    (targetChallenge: Challenge) => {
      let index = segments.findIndex((s) => s.id === targetChallenge.id)
      if (index === -1) index = segments.findIndex((s) => s.type === targetChallenge.type)
      if (index === -1) index = 0

      // Wheel pointer is fixed at top (0deg). We rotate the wheel so the winning
      // segment's center ends up under the pointer, landing slightly off-center
      // for a natural feel.
      const segmentCenter = index * segmentAngle + segmentAngle / 2
      const jitter = (Math.random() - 0.5) * segmentAngle * 0.5
      const targetRotation = 360 * EXTRA_SPINS - segmentCenter + jitter

      setIsSpinning(true)
      setJustLanded(false)
      lastTickSegmentRef.current = -1
      const startRotation = rotation % 360
      const startTime = performance.now()

      const step = (now: number) => {
        const elapsed = now - startTime
        const t = Math.min(1, elapsed / SPIN_DURATION_MS)
        const eased = easeOutQuint(t)
        const current = startRotation + (targetRotation - startRotation) * eased
        setRotation(current)

        const normalized = ((current % 360) + 360) % 360
        const pointerAngle = (360 - normalized) % 360
        const currentSegment = Math.floor(pointerAngle / segmentAngle)
        if (currentSegment !== lastTickSegmentRef.current) {
          lastTickSegmentRef.current = currentSegment
          if (t < 0.98) playTick(1 + (1 - t) * 0.4)
        }

        if (t < 1) {
          rafRef.current = requestAnimationFrame(step)
        } else {
          setIsSpinning(false)
          setJustLanded(true)
          playWinChime()
          burst()
          onLanded?.(result as SpinResult)
        }
      }
      rafRef.current = requestAnimationFrame(step)
    },
    [rotation, segments, segmentAngle, burst, onLanded, result],
  )

  useEffect(() => {
    if (spinToken !== prevTokenRef.current && result) {
      prevTokenRef.current = spinToken
      animate(result.challenge)
    } else {
      prevTokenRef.current = spinToken
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinToken, result])

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
    }
  }, [])

  return (
    <div className="relative flex flex-col items-center" style={{ width: size }}>
      {/* Pointer */}
      <div className="absolute -top-2 left-1/2 z-20 -translate-x-1/2">
        <div className="h-0 w-0 border-x-[14px] border-t-[24px] border-x-transparent border-t-accent-yellow drop-shadow-[0_0_8px_rgba(250,204,21,0.8)]" />
      </div>

      <div
        className={cn(
          'relative rounded-full transition-shadow duration-500',
          isSpinning ? 'shadow-glow-purple' : justLanded ? 'shadow-glow-yellow' : 'shadow-glow-sm',
        )}
        style={{ width: size, height: size }}
      >
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          style={{ transform: `rotate(${rotation}deg)` }}
          role="img"
          aria-label="Challenge wheel"
        >
          <circle cx={center} cy={center} r={radius - 4} fill="#171C30" stroke="#7C3AED" strokeWidth={3} />
          {segments.map((seg, i) => {
            const meta = CHALLENGE_TYPE_META[seg.type]
            const startAngle = i * segmentAngle
            const endAngle = startAngle + segmentAngle
            const labelAngle = startAngle + segmentAngle / 2
            const labelPos = polarToCartesian(center, center, radius * 0.62, labelAngle)
            const iconPos = polarToCartesian(center, center, radius * 0.84, labelAngle)
            return (
              <g key={seg.id ?? i}>
                <path
                  d={arcPath(center, center, radius - 8, startAngle, endAngle)}
                  fill={i % 2 === 0 ? (meta?.color ?? '#7C3AED') : '#0B1020'}
                  fillOpacity={i % 2 === 0 ? 0.85 : 0.95}
                  stroke="#0B1020"
                  strokeWidth={1.5}
                />
                <text
                  x={iconPos.x}
                  y={iconPos.y}
                  fontSize={20}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  transform={`rotate(${labelAngle}, ${iconPos.x}, ${iconPos.y})`}
                >
                  {meta?.icon ?? '❓'}
                </text>
                <text
                  x={labelPos.x}
                  y={labelPos.y}
                  fontSize={10}
                  fontWeight={700}
                  fill="#fff"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  transform={`rotate(${labelAngle}, ${labelPos.x}, ${labelPos.y})`}
                >
                  {(seg.title ?? seg.type).slice(0, 10)}
                </text>
              </g>
            )
          })}
        </svg>

        <motion.div
          className="absolute inset-0 flex items-center justify-center"
          animate={isSpinning ? { scale: [1, 1.03, 1] } : { scale: 1 }}
          transition={{ repeat: isSpinning ? Infinity : 0, duration: 0.6 }}
        >
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-purple-pink text-2xl shadow-glow-purple">
            🎡
          </div>
        </motion.div>
      </div>
    </div>
  )
}
