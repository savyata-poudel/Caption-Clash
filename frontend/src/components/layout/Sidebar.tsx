import { NavLink } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  LayoutDashboard,
  Disc3,
  Camera,
  Users,
  Trophy,
  Award,
  Search,
  Bell,
  Shield,
  ChevronsLeft,
  ChevronsRight,
} from 'lucide-react'
import { useUiStore } from '@/store/uiStore'
import { useAuthStore } from '@/store/authStore'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/spin', label: 'Spin Wheel', icon: Disc3 },
  { to: '/caption', label: 'Caption Game', icon: Camera },
  { to: '/rooms/join', label: 'Rooms', icon: Users },
  { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  { to: '/achievements', label: 'Achievements', icon: Award },
  { to: '/search', label: 'Search', icon: Search },
  { to: '/notifications', label: 'Notifications', icon: Bell },
]

export function Sidebar() {
  const { isSidebarCollapsed, toggleSidebarCollapsed, isSidebarOpen, setSidebarOpen } = useUiStore()
  const isAdmin = useAuthStore((s) => s.user?.isAdmin)

  return (
    <>
      {isSidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden
        />
      )}
      <motion.aside
        animate={{ width: isSidebarCollapsed ? 80 : 248 }}
        transition={{ type: 'spring', damping: 26, stiffness: 220 }}
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex flex-col border-r border-black/5 bg-white/90 backdrop-blur-xl dark:border-white/10 dark:bg-background-dark/90',
          'transition-transform lg:static lg:translate-x-0',
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-3 pt-6">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold transition-colors',
                  isActive
                    ? 'bg-gradient-purple-pink text-white shadow-glow-sm'
                    : 'text-slate-600 hover:bg-black/5 dark:text-slate-300 dark:hover:bg-white/10',
                )
              }
              end={to === '/dashboard'}
            >
              <Icon className="h-5 w-5 shrink-0" />
              {!isSidebarCollapsed && <span className="truncate">{label}</span>}
            </NavLink>
          ))}
          {isAdmin && (
            <NavLink
              to="/admin"
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold transition-colors',
                  isActive
                    ? 'bg-gradient-purple-cyan text-white shadow-glow-sm'
                    : 'text-slate-600 hover:bg-black/5 dark:text-slate-300 dark:hover:bg-white/10',
                )
              }
            >
              <Shield className="h-5 w-5 shrink-0" />
              {!isSidebarCollapsed && <span>Admin</span>}
            </NavLink>
          )}
        </nav>
        <button
          type="button"
          onClick={toggleSidebarCollapsed}
          aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="m-3 hidden items-center justify-center gap-2 rounded-2xl border border-black/10 py-2 text-xs font-semibold text-slate-500 hover:bg-black/5 dark:border-white/10 dark:text-slate-400 dark:hover:bg-white/10 lg:flex"
        >
          {isSidebarCollapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
        </button>
      </motion.aside>
    </>
  )
}
