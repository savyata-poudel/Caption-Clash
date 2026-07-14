import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CheckCircle2, XCircle, Info, AlertTriangle, X } from 'lucide-react'
import { useUiStore } from '@/store/uiStore'
import type { Toast, ToastVariant } from '@/store/uiStore'
import { cn } from '@/lib/utils'

const variantConfig: Record<ToastVariant, { icon: typeof Info; classes: string }> = {
  success: { icon: CheckCircle2, classes: 'border-emerald-400/40 text-emerald-500' },
  error: { icon: XCircle, classes: 'border-red-400/40 text-red-500' },
  info: { icon: Info, classes: 'border-accent-cyan/40 text-accent-cyan' },
  warning: { icon: AlertTriangle, classes: 'border-accent-yellow/40 text-yellow-600 dark:text-accent-yellow' },
}

function ToastItem({ toast }: { toast: Toast }) {
  const removeToast = useUiStore((s) => s.removeToast)
  const { icon: Icon, classes } = variantConfig[toast.variant]

  useEffect(() => {
    const id = setTimeout(() => removeToast(toast.id), toast.duration ?? 4500)
    return () => clearTimeout(id)
  }, [toast.id, toast.duration, removeToast])

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 60, scale: 0.95 }}
      className={cn(
        'pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border bg-white/90 p-4 shadow-soft backdrop-blur-xl dark:bg-surface-dark/95',
        classes,
      )}
      role="status"
    >
      <Icon className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="flex-1">
        <p className="text-sm font-bold text-slate-900 dark:text-white">{toast.title}</p>
        {toast.description && <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{toast.description}</p>}
      </div>
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={() => removeToast(toast.id)}
        className="rounded-full p-1 text-slate-400 hover:bg-black/5 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
      >
        <X className="h-4 w-4" />
      </button>
    </motion.div>
  )
}

export function Toaster() {
  const toasts = useUiStore((s) => s.toasts)

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex w-full max-w-sm flex-col gap-2.5">
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} />
        ))}
      </AnimatePresence>
    </div>
  )
}
