import { Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Navbar } from '@/components/layout/Navbar'
import { Sidebar } from '@/components/layout/Sidebar'
import { BottomNav } from '@/components/layout/BottomNav'
import { FloatingActionButton } from '@/components/layout/FloatingActionButton'

export function AppShell() {
  const location = useLocation()

  return (
    <div className="flex min-h-dvh bg-background-light text-slate-900 dark:bg-background-dark dark:text-white">
      <Sidebar />
      <div className="flex min-h-dvh flex-1 flex-col">
        <Navbar />
        <main className="flex-1 pb-20 lg:pb-0">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      <BottomNav />
      <FloatingActionButton />
    </div>
  )
}
