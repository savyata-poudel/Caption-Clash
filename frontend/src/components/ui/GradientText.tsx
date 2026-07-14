import type { ElementType, ReactNode } from 'react'
import { cn } from '@/lib/utils'

export interface GradientTextProps {
  children: ReactNode
  className?: string
  as?: ElementType
  gradient?: 'purple-pink' | 'purple-cyan'
}

export function GradientText({ children, className, as: Tag = 'span', gradient = 'purple-pink' }: GradientTextProps) {
  return (
    <Tag
      className={cn(
        'bg-clip-text text-transparent',
        gradient === 'purple-pink' ? 'bg-gradient-purple-pink' : 'bg-gradient-purple-cyan',
        className,
      )}
    >
      {children}
    </Tag>
  )
}
