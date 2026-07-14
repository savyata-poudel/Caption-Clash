import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode
  hover?: boolean
}

export function Card({ className, children, hover, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-3xl border border-black/5 bg-white shadow-soft dark:border-white/10 dark:bg-surface-dark',
        hover && 'transition-transform duration-300 hover:-translate-y-1 hover:shadow-glow-purple',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  )
}
