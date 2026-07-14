import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Bell, Check, ChevronLeft, ChevronRight } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { notificationsApi } from '@/services/notificationsApi'
import { ApiRequestError } from '@/services/apiClient'
import { toast } from '@/store/uiStore'
import { NOTIFICATION_TYPE_META } from '@/lib/constants'
import { cn, timeAgo } from '@/lib/utils'

export default function Notifications() {
  const [page, setPage] = useState(1)
  const queryClient = useQueryClient()

  const { data: result, isLoading } = useQuery({
    queryKey: ['notifications', 'list', page],
    queryFn: () => notificationsApi.list({ page, limit: 20 }),
  })
  const notifications = result?.data ?? []
  const meta = result?.meta

  function invalidateAll() {
    void queryClient.invalidateQueries({ queryKey: ['notifications'] })
  }

  async function markRead(id: string) {
    try {
      await notificationsApi.markRead(id)
      invalidateAll()
    } catch (error) {
      const message = error instanceof ApiRequestError ? error.message : 'Could not mark as read.'
      toast({ title: 'Action failed', description: message, variant: 'error' })
    }
  }

  async function markAllRead() {
    try {
      await notificationsApi.markAllRead()
      invalidateAll()
      toast({ title: 'All caught up', variant: 'success' })
    } catch (error) {
      const message = error instanceof ApiRequestError ? error.message : 'Could not mark all as read.'
      toast({ title: 'Action failed', description: message, variant: 'error' })
    }
  }

  const hasUnread = notifications.some((n) => !n.isRead)

  return (
    <div className="mx-auto max-w-2xl space-y-5 p-4 py-8 md:p-6">
      <div className="flex items-center justify-between">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900 dark:text-white">
          <Bell className="h-6 w-6 text-accent-cyan" /> Notifications
        </h1>
        {hasUnread && (
          <Button size="sm" variant="outline" onClick={markAllRead}>
            <Check className="h-4 w-4" /> Mark all read
          </Button>
        )}
      </div>

      {isLoading ? (
        <SkeletonCard />
      ) : notifications.length === 0 ? (
        <EmptyState title="No notifications" description="Likes, wins, and friend requests will show up here." />
      ) : (
        <Card className="divide-y divide-black/5 p-2 dark:divide-white/10">
          {notifications.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => !n.isRead && markRead(n.id)}
              className={cn(
                'flex w-full items-start gap-3 rounded-2xl p-3 text-left transition-colors hover:bg-black/5 dark:hover:bg-white/5',
                !n.isRead && 'bg-accent-purple/5',
              )}
            >
              <span className="text-xl">{NOTIFICATION_TYPE_META[n.type]?.icon}</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">{n.message}</p>
                <p className="mt-0.5 text-xs text-slate-400">{timeAgo(n.createdAt)}</p>
              </div>
              {!n.isRead && <Badge variant="purple">New</Badge>}
            </button>
          ))}
        </Card>
      )}

      {meta && (meta.page > 1 || meta.hasMore) && (
        <div className="flex items-center justify-center gap-3">
          <Button variant="outline" size="sm" disabled={meta.page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
            <ChevronLeft className="h-4 w-4" /> Prev
          </Button>
          <span className="text-sm text-slate-500 dark:text-slate-400">Page {meta.page}</span>
          <Button variant="outline" size="sm" disabled={!meta.hasMore} onClick={() => setPage((p) => p + 1)}>
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  )
}
