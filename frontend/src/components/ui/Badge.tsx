import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

export type BadgeVariant = 'purple' | 'cyan' | 'pink' | 'yellow' | 'neutral' | 'success' | 'danger'

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  children: ReactNode
  variant?: BadgeVariant
}

const variantClasses: Record<BadgeVariant, string> = {
  purple: 'bg-accent-purple/15 text-accent-purple border-accent-purple/30',
  cyan: 'bg-accent-cyan/15 text-accent-cyan border-accent-cyan/30',
  pink: 'bg-accent-pink/15 text-accent-pink border-accent-pink/30',
  yellow: 'bg-accent-yellow/15 text-yellow-600 dark:text-accent-yellow border-accent-yellow/30',
  neutral: 'bg-black/5 text-slate-700 border-black/10 dark:bg-white/10 dark:text-slate-200 dark:border-white/15',
  success: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30',
  danger: 'bg-red-500/15 text-red-500 border-red-500/30',
}

export function Badge({ className, children, variant = 'neutral', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold',
        variantClasses[variant],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  )
}
