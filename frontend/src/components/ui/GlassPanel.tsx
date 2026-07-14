import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface GlassPanelProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
}

export function GlassPanel({ className, children, ...props }: GlassPanelProps) {
  return (
    <div
      className={cn(
        'rounded-3xl border border-white/20 bg-white/60 shadow-soft backdrop-blur-xl',
        'dark:border-white/20 dark:bg-white/10',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}
