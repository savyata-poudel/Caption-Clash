import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Disc3, Camera, Users, Trophy, Flame, Award, Bell, TrendingUp, ChevronRight } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { XpBar } from '@/components/ui/ProgressBar'
import { SkeletonCard, SkeletonText } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { GradientText } from '@/components/ui/GradientText'
import {
  useDailyChallenge,
  useMyLeaderboardPosition,
  useNotificationsPreview,
  useTrendingCaptions,
  useAchievementsPreview,
} from '@/hooks/useDashboard'
import { useAuthStore } from '@/store/authStore'
import { dailyApi } from '@/services/dailyApi'
import { ApiRequestError } from '@/services/apiClient'
import { toast } from '@/store/uiStore'
import { CHALLENGE_TYPE_META, NOTIFICATION_TYPE_META } from '@/lib/constants'
import { formatXp, levelProgress, timeAgo } from '@/lib/utils'

const QUICK_ACTIONS = [
  { to: '/spin', label: 'Spin the Wheel', icon: Disc3, gradient: 'bg-gradient-purple-pink' },
  { to: '/caption', label: 'Caption a Photo', icon: Camera, gradient: 'bg-gradient-purple-cyan' },
  { to: '/rooms/join', label: 'Battle Friends', icon: Users, gradient: 'bg-gradient-purple-pink' },
  { to: '/leaderboard', label: 'Leaderboard', icon: Trophy, gradient: 'bg-gradient-purple-cyan' },
]

export default function Dashboard() {
  const user = useAuthStore((s) => s.user)
  const setUser = useAuthStore((s) => s.setUser)
  const [isClaiming, setIsClaiming] = useState(false)

  const { data: daily, isLoading: dailyLoading } = useDailyChallenge()
  const { data: myRank } = useMyLeaderboardPosition()
  const { data: notifications } = useNotificationsPreview()
  const { data: trending, isLoading: trendingLoading } = useTrendingCaptions()
  const { data: achievements } = useAchievementsPreview()

  if (!user) return null
  const progress = levelProgress(user.xp, user.level)

  async function claimDaily() {
    if (!user) return
    setIsClaiming(true)
    try {
      const { data } = await dailyApi.claim()
      setUser({ ...user, streak: data.streak, coins: data.coins })
      toast({ title: `+${data.coinsAwarded} coins`, description: `${data.streak}-day streak!`, variant: 'success' })
    } catch (error) {
      const message = error instanceof ApiRequestError ? error.message : 'Could not claim today’s bonus.'
      toast({ title: 'Claim failed', description: message, variant: 'error' })
    } finally {
      setIsClaiming(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 md:p-6">
      <Card className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar src={user.avatarUrl} name={user.username} size="lg" ring />
          <div>
            <h1 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Welcome back, <GradientText as="span">{user.username}</GradientText>
            </h1>
            <XpBar current={progress.current} needed={progress.needed} level={user.level} className="mt-2 w-56" />
          </div>
        </div>
        <Button onClick={claimDaily} isLoading={isClaiming} variant="gradient-cyan">
          <Flame className="h-4 w-4" />
          Claim streak {user.streak ? `· ${user.streak}d` : ''}
        </Button>
      </Card>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {QUICK_ACTIONS.map(({ to, label, icon: Icon, gradient }) => (
          <Link key={to} to={to}>
            <Card hover className="flex h-full flex-col items-center gap-2.5 p-5 text-center">
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-glow-sm ${gradient}`}>
                <Icon className="h-6 w-6" />
              </div>
              <span className="text-sm font-bold text-slate-900 dark:text-white">{label}</span>
            </Card>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-bold text-slate-900 dark:text-white">Today's challenge</h2>
              <Badge variant="yellow">Daily</Badge>
            </div>
            {dailyLoading ? (
              <SkeletonText lines={2} />
            ) : daily ? (
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{CHALLENGE_TYPE_META[daily.type]?.icon}</span>
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">{daily.title}</p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">{daily.description}</p>
                  </div>
                </div>
                <Link to={`/caption?challengeId=${daily.id}&isDaily=true`}>
                  <Button size="sm">Play</Button>
                </Link>
              </div>
            ) : (
              <EmptyState title="No daily challenge yet" description="Check back soon." />
            )}
          </Card>

          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                <TrendingUp className="h-4 w-4 text-accent-purple" /> Trending captions
              </h2>
            </div>
            {trendingLoading ? (
              <div className="space-y-3">
                <SkeletonCard />
              </div>
            ) : trending && trending.length > 0 ? (
              <ul className="divide-y divide-black/5 dark:divide-white/10">
                {trending.slice(0, 5).map((c) => (
                  <li key={c.id} className="flex items-center gap-3 py-3">
                    <Avatar src={c.author?.avatarUrl} name={c.author?.username ?? '?'} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">{c.text}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        @{c.author?.username} · {timeAgo(c.createdAt)}
                      </p>
                    </div>
                    <Badge variant="pink">❤️ {c.likeCount ?? 0}</Badge>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState title="Nothing trending yet" description="Be the first to post a winning caption." />
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-bold text-slate-900 dark:text-white">Your rank</h2>
              <Link to="/leaderboard" className="text-xs font-semibold text-accent-purple hover:underline">
                View all
              </Link>
            </div>
            {myRank ? (
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-purple-pink text-lg font-extrabold text-white">
                  #{myRank.rank}
                </div>
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">{formatXp(myRank.xp)}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{myRank.wins} wins</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">Play a round to get ranked globally.</p>
            )}
          </Card>

          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                <Award className="h-4 w-4 text-accent-yellow" /> Achievements
              </h2>
              <Link to="/achievements" className="text-xs font-semibold text-accent-purple hover:underline">
                View all
              </Link>
            </div>
            {achievements && achievements.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {achievements.slice(0, 6).map((ua) => (
                  <span
                    key={ua.id}
                    title={ua.achievement.name}
                    className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent-purple/10 text-lg"
                  >
                    {ua.achievement.icon ?? '🏆'}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">No badges unlocked yet — go play!</p>
            )}
          </Card>

          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                <Bell className="h-4 w-4 text-accent-cyan" /> Notifications
              </h2>
              <Link to="/notifications" className="flex items-center text-xs font-semibold text-accent-purple hover:underline">
                View all <ChevronRight className="h-3 w-3" />
              </Link>
            </div>
            {notifications && notifications.length > 0 ? (
              <ul className="space-y-2.5">
                {notifications.map((n) => (
                  <li key={n.id} className="flex items-start gap-2.5">
                    <span className="text-lg">{NOTIFICATION_TYPE_META[n.type]?.icon}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">{n.message}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{timeAgo(n.createdAt)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400">You're all caught up.</p>
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
