import { cn } from '@/lib/utils'

export interface CountdownRingProps {
  secondsLeft: number
  totalSeconds: number
  size?: number
  className?: string
}

export function CountdownRing({ secondsLeft, totalSeconds, size = 88, className }: CountdownRingProps) {
  const pct = totalSeconds > 0 ? Math.max(0, Math.min(1, secondsLeft / totalSeconds)) : 0
  const stroke = 8
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - pct)
  const urgent = secondsLeft <= 5 && secondsLeft > 0

  return (
    <div className={cn('relative inline-flex items-center justify-center', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className={cn(urgent && 'animate-pulse')}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.1}
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={urgent ? '#EC4899' : '#7C3AED'}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 1s linear, stroke 0.3s' }}
        />
      </svg>
      <span
        className={cn(
          'absolute text-lg font-extrabold tabular-nums',
          urgent ? 'text-accent-pink' : 'text-slate-900 dark:text-white',
        )}
      >
        {secondsLeft}
      </span>
    </div>
  )
}
