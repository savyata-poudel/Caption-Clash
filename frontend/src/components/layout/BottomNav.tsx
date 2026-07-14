import { NavLink } from 'react-router-dom'
import { LayoutDashboard, Disc3, Camera, Trophy, User as UserIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/authStore'

const ITEMS = [
  { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/spin', label: 'Spin', icon: Disc3 },
  { to: '/caption', label: 'Caption', icon: Camera },
  { to: '/leaderboard', label: 'Ranks', icon: Trophy },
]

export function BottomNav() {
  const username = useAuthStore((s) => s.user?.username)

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t border-black/5 bg-white/90 py-2 backdrop-blur-xl dark:border-white/10 dark:bg-background-dark/90 lg:hidden">
      {ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/dashboard'}
          className={({ isActive }) =>
            cn(
              'flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[11px] font-semibold',
              isActive ? 'text-accent-purple' : 'text-slate-500 dark:text-slate-400',
            )
          }
        >
          <Icon className="h-5 w-5" />
          {label}
        </NavLink>
      ))}
      <NavLink
        to={username ? `/profile/${username}` : '/login'}
        className={({ isActive }) =>
          cn(
            'flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[11px] font-semibold',
            isActive ? 'text-accent-purple' : 'text-slate-500 dark:text-slate-400',
          )
        }
      >
        <UserIcon className="h-5 w-5" />
        Profile
      </NavLink>
    </nav>
  )
}
