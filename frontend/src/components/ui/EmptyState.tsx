import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface EmptyStateProps {
  icon?: ReactNode
  title: string
  description?: string
  action?: ReactNode
  className?: string
  variant?: 'default' | 'error'
}

export function EmptyState({ icon, title, description, action, className, variant = 'default' }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-3xl border border-dashed p-10 text-center',
        variant === 'error'
          ? 'border-red-400/40 bg-red-500/5'
          : 'border-black/10 bg-black/[0.02] dark:border-white/10 dark:bg-white/[0.02]',
        className,
      )}
    >
      {icon && (
        <div
          className={cn(
            'mb-4 flex h-14 w-14 items-center justify-center rounded-2xl text-2xl',
            variant === 'error' ? 'bg-red-500/10 text-red-500' : 'bg-accent-purple/10 text-accent-purple',
          )}
        >
          {icon}
        </div>
      )}
      <h3 className="text-base font-bold text-slate-900 dark:text-white">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-500 dark:text-slate-400">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
