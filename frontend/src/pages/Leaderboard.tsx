import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Trophy } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { cn } from '@/lib/utils'
import { formatXp } from '@/lib/utils'
import { useLeaderboard } from '@/hooks/useLeaderboard'
import { useAuthStore } from '@/store/authStore'
import type { LeaderboardScope } from '@/types'

const SCOPES: { value: LeaderboardScope; label: string }[] = [
  { value: 'GLOBAL', label: 'Global' },
  { value: 'FRIENDS', label: 'Friends' },
  { value: 'WEEKLY', label: 'This week' },
  { value: 'MONTHLY', label: 'This month' },
  { value: 'ALL_TIME', label: 'All time' },
]

const RANK_MEDAL: Record<number, string> = { 1: '🥇', 2: '🥈', 3: '🥉' }

export default function Leaderboard() {
  const [scope, setScope] = useState<LeaderboardScope>('GLOBAL')
  const [page, setPage] = useState(1)
  const currentUserId = useAuthStore((s) => s.user?.id)
  const { data: result, isLoading, isPlaceholderData } = useLeaderboard(scope, page, 20)
  const entries = result?.data ?? []
  const meta = result?.meta

  function changeScope(next: LeaderboardScope) {
    setScope(next)
    setPage(1)
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5 p-4 py-8 md:p-6">
      <div className="text-center">
        <h1 className="flex items-center justify-center gap-2 text-2xl font-extrabold text-slate-900 dark:text-white">
          <Trophy className="h-6 w-6 text-accent-yellow" /> Leaderboard
        </h1>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {SCOPES.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            onClick={() => changeScope(value)}
            className={cn(
              'rounded-full px-4 py-2 text-sm font-semibold transition-colors',
              scope === value
                ? 'bg-gradient-purple-pink text-white shadow-glow-sm'
                : 'bg-black/5 text-slate-600 hover:bg-black/10 dark:bg-white/10 dark:text-slate-300 dark:hover:bg-white/20',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <SkeletonCard />
      ) : entries.length === 0 ? (
        <EmptyState title="No rankings yet" description="Play a few rounds to appear on this leaderboard." />
      ) : (
        <Card className="divide-y divide-black/5 p-2 dark:divide-white/10">
          {entries.map((entry) => (
            <Link
              key={entry.id}
              to={`/profile/${entry.username}`}
              className={cn(
                'flex items-center gap-3 rounded-2xl p-3 transition-colors hover:bg-black/5 dark:hover:bg-white/5',
                entry.id === currentUserId && 'bg-accent-purple/10',
              )}
            >
              <span className="w-8 text-center text-lg font-extrabold text-slate-500 dark:text-slate-400">
                {RANK_MEDAL[entry.rank] ?? entry.rank}
              </span>
              <Avatar src={entry.avatarUrl} name={entry.username} size="md" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold text-slate-900 dark:text-white">{entry.username}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Level {entry.level}</p>
              </div>
              <div className="text-right">
                <p className="font-bold text-slate-900 dark:text-white">{formatXp(entry.xp)}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{entry.wins} wins</p>
              </div>
            </Link>
          ))}
        </Card>
      )}

      {meta && (meta.page > 1 || meta.hasMore) && (
        <div className="flex items-center justify-center gap-3">
          <Button
            variant="outline"
            size="sm"
            disabled={meta.page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            <ChevronLeft className="h-4 w-4" /> Prev
          </Button>
          <span className="text-sm text-slate-500 dark:text-slate-400">Page {meta.page}</span>
          <Button
            variant="outline"
            size="sm"
            disabled={!meta.hasMore || isPlaceholderData}
            onClick={() => setPage((p) => p + 1)}
          >
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  )
}
