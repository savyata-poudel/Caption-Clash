import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Award, Lock } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { achievementsApi } from '@/services/achievementsApi'
import { useAuthStore } from '@/store/authStore'
import { cn, timeAgo } from '@/lib/utils'

export default function Achievements() {
  const username = useAuthStore((s) => s.user?.username)

  const { data: all, isLoading: allLoading } = useQuery({
    queryKey: ['achievements', 'all'],
    queryFn: () => achievementsApi.list().then((r) => r.data),
    staleTime: 5 * 60_000,
  })
  const { data: unlocked, isLoading: unlockedLoading } = useQuery({
    queryKey: ['achievements', 'mine', username],
    queryFn: () => achievementsApi.forUser(username as string).then((r) => r.data),
    enabled: !!username,
  })

  const unlockedByKey = useMemo(() => {
    const map = new Map<string, string>()
    unlocked?.forEach((ua) => map.set(ua.achievement.key, ua.unlockedAt))
    return map
  }, [unlocked])

  const isLoading = allLoading || unlockedLoading

  return (
    <div className="mx-auto max-w-4xl space-y-5 p-4 py-8 md:p-6">
      <div className="text-center">
        <h1 className="flex items-center justify-center gap-2 text-2xl font-extrabold text-slate-900 dark:text-white">
          <Award className="h-6 w-6 text-accent-yellow" /> Achievements
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {unlocked?.length ?? 0} / {all?.length ?? 0} unlocked
        </p>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {all?.map((a) => {
            const unlockedAt = unlockedByKey.get(a.key)
            const isUnlocked = unlockedByKey.has(a.key)
            return (
              <Card
                key={a.id}
                className={cn('flex flex-col gap-3 p-5', !isUnlocked && 'opacity-60 grayscale')}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={cn(
                      'flex h-12 w-12 items-center justify-center rounded-2xl text-2xl',
                      isUnlocked ? 'bg-gradient-purple-pink text-white shadow-glow-sm' : 'bg-black/10 dark:bg-white/10',
                    )}
                  >
                    {isUnlocked ? a.icon ?? '🏆' : <Lock className="h-5 w-5 text-slate-400" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold text-slate-900 dark:text-white">{a.name}</p>
                    {a.xpReward ? <Badge variant="purple">+{a.xpReward} XP</Badge> : null}
                  </div>
                </div>
                <p className="text-sm text-slate-500 dark:text-slate-400">{a.description}</p>
                {isUnlocked && unlockedAt && (
                  <p className="text-xs font-semibold text-accent-purple">Unlocked {timeAgo(unlockedAt)}</p>
                )}
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
