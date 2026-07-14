import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Shield, Users, ImageIcon, Flag, BarChart3, Check, X, Ban } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { Avatar } from '@/components/ui/Avatar'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { useDebounce } from '@/hooks/useDebounce'
import { adminApi } from '@/services/adminApi'
import { ApiRequestError } from '@/services/apiClient'
import { toast } from '@/store/uiStore'
import { useAuthStore } from '@/store/authStore'
import { cn, formatNumber, timeAgo } from '@/lib/utils'

type Tab = 'stats' | 'users' | 'images' | 'reports'
const TABS: { value: Tab; label: string; icon: typeof Shield }[] = [
  { value: 'stats', label: 'Stats', icon: BarChart3 },
  { value: 'users', label: 'Users', icon: Users },
  { value: 'images', label: 'Pending images', icon: ImageIcon },
  { value: 'reports', label: 'Reports', icon: Flag },
]

export default function Admin() {
  const isAdmin = useAuthStore((s) => s.user?.isAdmin)
  const [tab, setTab] = useState<Tab>('stats')

  if (!isAdmin) return <Navigate to="/dashboard" replace />

  return (
    <div className="mx-auto max-w-4xl space-y-5 p-4 py-8 md:p-6">
      <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900 dark:text-white">
        <Shield className="h-6 w-6 text-accent-purple" /> Admin
      </h1>

      <div className="flex flex-wrap gap-2">
        {TABS.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type="button"
            onClick={() => setTab(value)}
            className={cn(
              'flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition-colors',
              tab === value
                ? 'bg-gradient-purple-cyan text-white shadow-glow-sm'
                : 'bg-black/5 text-slate-600 hover:bg-black/10 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/20',
            )}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {tab === 'stats' && <StatsTab />}
      {tab === 'users' && <UsersTab />}
      {tab === 'images' && <ImagesTab />}
      {tab === 'reports' && <ReportsTab />}
    </div>
  )
}

function StatsTab() {
  const { data, isLoading } = useQuery({ queryKey: ['admin', 'stats'], queryFn: () => adminApi.stats().then((r) => r.data) })
  if (isLoading || !data) return <SkeletonCard />
  const items: [string, number | undefined][] = [
    ['Total users', data.totals.users],
    ['Total captions', data.totals.captions],
    ['Total rooms', data.totals.rooms],
    ['Pending images', data.totals.pendingImages],
    ['Total reports', data.totals.reports],
    ['Pending reports', data.totals.pendingReports],
    ['Signups (7d)', data.last7Days.signups.reduce((sum, d) => sum + d.count, 0)],
    ['Captions (7d)', data.last7Days.captions.reduce((sum, d) => sum + d.count, 0)],
  ]
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {items.map(([label, value]) => (
        <Card key={label} className="p-4 text-center">
          <p className="text-xl font-extrabold text-slate-900 dark:text-white">
            {value === undefined ? '—' : formatNumber(value)}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
        </Card>
      ))}
    </div>
  )
}

function UsersTab() {
  const [query, setQuery] = useState('')
  const debouncedQuery = useDebounce(query, 350)
  const queryClient = useQueryClient()

  const { data: users, isLoading } = useQuery({
    queryKey: ['admin', 'users', debouncedQuery],
    queryFn: () => adminApi.users({ query: debouncedQuery || undefined }).then((r) => r.data),
  })

  async function toggleBan(id: string, isBanned: boolean) {
    try {
      await adminApi.updateUser(id, { isBanned: !isBanned })
      void queryClient.invalidateQueries({ queryKey: ['admin', 'users'] })
    } catch (error) {
      const message = error instanceof ApiRequestError ? error.message : 'Could not update user.'
      toast({ title: 'Action failed', description: message, variant: 'error' })
    }
  }

  return (
    <div className="space-y-3">
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search users…"
        className="w-full rounded-2xl border border-black/10 bg-black/5 px-4 py-2.5 text-sm outline-none focus:border-accent-purple/50 focus:ring-2 focus:ring-accent-purple/30 dark:border-white/10 dark:bg-white/5 dark:text-white"
      />
      {isLoading ? (
        <SkeletonCard />
      ) : !users || users.length === 0 ? (
        <EmptyState title="No users found" />
      ) : (
        <Card className="divide-y divide-black/5 p-2 dark:divide-white/10">
          {users.map((u) => (
            <div key={u.id} className="flex items-center gap-3 p-3">
              <Avatar src={u.avatarUrl} name={u.username} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-slate-900 dark:text-white">{u.username}</p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">{u.email}</p>
              </div>
              {u.isBanned && <Badge variant="danger">Banned</Badge>}
              <Button size="sm" variant={u.isBanned ? 'secondary' : 'danger'} onClick={() => toggleBan(u.id, !!u.isBanned)}>
                <Ban className="h-4 w-4" /> {u.isBanned ? 'Unban' : 'Ban'}
              </Button>
            </div>
          ))}
        </Card>
      )}
    </div>
  )
}

function ImagesTab() {
  const queryClient = useQueryClient()
  const { data: images, isLoading } = useQuery({
    queryKey: ['admin', 'images', 'pending'],
    queryFn: () => adminApi.pendingImages().then((r) => r.data),
  })

  async function act(id: string, action: 'approve' | 'reject') {
    try {
      if (action === 'approve') await adminApi.approveImage(id)
      else await adminApi.rejectImage(id)
      void queryClient.invalidateQueries({ queryKey: ['admin', 'images', 'pending'] })
    } catch (error) {
      const message = error instanceof ApiRequestError ? error.message : 'Could not update image.'
      toast({ title: 'Action failed', description: message, variant: 'error' })
    }
  }

  if (isLoading) return <SkeletonCard />
  if (!images || images.length === 0) return <EmptyState title="No pending images" description="All caught up." />

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {images.map((img) => (
        <Card key={img.id} className="overflow-hidden p-0">
          <img src={img.url} alt="" className="aspect-square w-full object-cover" />
          <div className="flex gap-2 p-2">
            <Button size="sm" fullWidth onClick={() => act(img.id, 'approve')}>
              <Check className="h-4 w-4" />
            </Button>
            <Button size="sm" variant="danger" fullWidth onClick={() => act(img.id, 'reject')}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </Card>
      ))}
    </div>
  )
}

function ReportsTab() {
  const queryClient = useQueryClient()
  const { data: reports, isLoading } = useQuery({
    queryKey: ['admin', 'reports'],
    queryFn: () => adminApi.reports().then((r) => r.data),
  })

  async function resolve(id: string) {
    try {
      await adminApi.resolveReport(id, 'ACTIONED')
      void queryClient.invalidateQueries({ queryKey: ['admin', 'reports'] })
    } catch (error) {
      const message = error instanceof ApiRequestError ? error.message : 'Could not resolve report.'
      toast({ title: 'Action failed', description: message, variant: 'error' })
    }
  }

  if (isLoading) return <SkeletonCard />
  if (!reports || reports.length === 0) return <EmptyState title="No reports" description="Nothing to review." />

  return (
    <Card className="divide-y divide-black/5 p-2 dark:divide-white/10">
      {reports.map((r) => (
        <div key={r.id} className="flex items-center gap-3 p-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              {r.targetType} · {r.reason}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{timeAgo(r.createdAt)}</p>
          </div>
          <Badge variant={r.status === 'PENDING' ? 'danger' : 'success'}>{r.status}</Badge>
          {r.status === 'PENDING' && (
            <Button size="sm" onClick={() => resolve(r.id)}>
              Resolve
            </Button>
          )}
        </div>
      ))}
    </Card>
  )
}
