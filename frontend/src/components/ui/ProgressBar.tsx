import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

export interface ProgressBarProps {
  pct: number
  className?: string
  gradient?: 'purple-pink' | 'purple-cyan'
  height?: 'sm' | 'md' | 'lg'
}

export function ProgressBar({ pct, className, gradient = 'purple-pink', height = 'md' }: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, pct))
  const heightClass = { sm: 'h-1.5', md: 'h-2.5', lg: 'h-4' }[height]
  return (
    <div
      className={cn('w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/10', heightClass, className)}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <motion.div
        className={cn(
          'h-full rounded-full',
          gradient === 'purple-pink' ? 'bg-gradient-purple-pink' : 'bg-gradient-purple-cyan',
        )}
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
      />
    </div>
  )
}

export interface XpBarProps {
  current: number
  needed: number
  level: number
  className?: string
}

export function XpBar({ current, needed, level, className }: XpBarProps) {
  const pct = needed > 0 ? (current / needed) * 100 : 0
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
        <span>Level {level}</span>
        <span>
          {current} / {needed} XP
        </span>
      </div>
      <ProgressBar pct={pct} />
    </div>
  )
}
