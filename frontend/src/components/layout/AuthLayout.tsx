import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { GlassPanel } from '@/components/ui/GlassPanel'
import { GradientText } from '@/components/ui/GradientText'
import { FloatingParticles } from '@/components/ui/FloatingParticles'
import { ThemeToggle } from '@/components/layout/ThemeToggle'

export interface AuthLayoutProps {
  title: string
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
}

export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-background-light p-4 dark:bg-background-dark">
      <div className="absolute inset-0 bg-gradient-hero" aria-hidden />
      <FloatingParticles count={16} />

      <div className="absolute right-4 top-4 z-10">
        <ThemeToggle />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="relative z-10 w-full max-w-md"
      >
        <Link
          to="/"
          className="mb-6 flex items-center justify-center gap-2 text-xl font-extrabold tracking-tight text-slate-900 dark:text-white"
        >
          🎡 <GradientText as="span">Spin &amp; Snap</GradientText>
        </Link>

        <GlassPanel className="p-6 sm:p-8">
          <h1 className="text-center text-2xl font-extrabold text-slate-900 dark:text-white">{title}</h1>
          {subtitle && <p className="mt-1.5 text-center text-sm text-slate-600 dark:text-slate-300">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </GlassPanel>

        {footer && <div className="mt-5 text-center text-sm text-slate-600 dark:text-slate-300">{footer}</div>}
      </motion.div>
    </div>
  )
}
