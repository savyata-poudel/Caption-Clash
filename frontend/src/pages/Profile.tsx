import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { UserPlus, Heart, MessageSquare } from 'lucide-react'
import { Card } from '@/components/ui/Card'
import { Avatar } from '@/components/ui/Avatar'
import { Button } from '@/components/ui/Button'
import { XpBar } from '@/components/ui/ProgressBar'
import { SkeletonCard } from '@/components/ui/Skeleton'
import { EmptyState } from '@/components/ui/EmptyState'
import { userApi } from '@/services/userApi'
import { friendsApi } from '@/services/friendsApi'
import { ApiRequestError } from '@/services/apiClient'
import { toast } from '@/store/uiStore'
import { useAuthStore } from '@/store/authStore'
import { formatNumber, levelProgress, timeAgo } from '@/lib/utils'

export default function Profile() {
  const { username } = useParams<{ username: string }>()
  const currentUsername = useAuthStore((s) => s.user?.username)
  const queryClient = useQueryClient()
  const [isFollowBusy, setIsFollowBusy] = useState(false)
  const [isFriendBusy, setIsFriendBusy] = useState(false)
  const isOwnProfile = username === currentUsername

  const { data: profile, isLoading } = useQuery({
    queryKey: ['profile', username],
    queryFn: () => userApi.getProfile(username as string).then((r) => r.data),
    enabled: !!username,
  })

  async function toggleFollow() {
    if (!profile || !username) return
    setIsFollowBusy(true)
    try {
      if (profile.isFollowing) await userApi.unfollow(username)
      else await userApi.follow(username)
      void queryClient.invalidateQueries({ queryKey: ['profile', username] })
    } catch (error) {
      const message = error instanceof ApiRequestError ? error.message : 'Could not update follow status.'
      toast({ title: 'Action failed', description: message, variant: 'error' })
    } finally {
      setIsFollowBusy(false)
    }
  }

  async function addFriend() {
    if (!username) return
    setIsFriendBusy(true)
    try {
      await friendsApi.request(username)
      toast({ title: 'Friend request sent', variant: 'success' })
    } catch (error) {
      const message = error instanceof ApiRequestError ? error.message : 'Could not send friend request.'
      toast({ title: 'Action failed', description: message, variant: 'error' })
    } finally {
      setIsFriendBusy(false)
    }
  }

  if (isLoading || !profile) {
    return (
      <div className="mx-auto max-w-3xl space-y-5 p-4 py-8 md:p-6">
        <SkeletonCard />
      </div>
    )
  }

  const progress = levelProgress(profile.xp, profile.level)

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 py-8 md:p-6">
      <Card className="p-6">
        <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:items-start sm:text-left">
          <Avatar src={profile.avatarUrl} name={profile.username} size="xl" ring />
          <div className="flex-1">
            <div className="flex flex-col items-center gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">{profile.username}</h1>
                {profile.bio && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{profile.bio}</p>}
              </div>
              {isOwnProfile ? (
                <Link to="/profile-setup">
                  <Button size="sm" variant="outline">
                    Edit profile
                  </Button>
                </Link>
              ) : (
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={addFriend} isLoading={isFriendBusy}>
                    <UserPlus className="h-4 w-4" /> {profile.isFriend ? 'Friends' : 'Add'}
                  </Button>
                  <Button
                    size="sm"
                    variant={profile.isFollowing ? 'secondary' : 'gradient'}
                    onClick={toggleFollow}
                    isLoading={isFollowBusy}
                  >
                    {profile.isFollowing ? 'Following' : 'Follow'}
                  </Button>
                </div>
              )}
            </div>
            <div className="mt-3 flex justify-center gap-4 text-sm sm:justify-start">
              <span>
                <b className="text-slate-900 dark:text-white">{formatNumber(profile.followersCount)}</b>{' '}
                <span className="text-slate-500 dark:text-slate-400">followers</span>
              </span>
              <span>
                <b className="text-slate-900 dark:text-white">{formatNumber(profile.followingCount)}</b>{' '}
                <span className="text-slate-500 dark:text-slate-400">following</span>
              </span>
            </div>
            <XpBar current={progress.current} needed={progress.needed} level={profile.level} className="mt-4" />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatBlock label="Challenges" value={profile.totalChallenges} />
          <StatBlock label="Wins" value={profile.totalWins} />
          <StatBlock label="Coins" value={profile.coins} />
          <StatBlock label="Win rate" value={`${Math.round(profile.winRate * 100)}%`} />
        </div>
      </Card>

      <Card className="p-5">
        <h2 className="mb-3 font-bold text-slate-900 dark:text-white">Badges</h2>
        {profile.badges.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {profile.badges.map((b) => (
              <span
                key={b.id}
                title={b.name}
                className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent-purple/10 text-xl"
              >
                {b.icon ?? '🏆'}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400">No badges yet.</p>
        )}
      </Card>

      <Card className="p-5">
        <h2 className="mb-3 flex items-center gap-2 font-bold text-slate-900 dark:text-white">
          <MessageSquare className="h-4 w-4 text-accent-cyan" /> Recent captions
        </h2>
        {profile.recentCaptions.length > 0 ? (
          <ul className="divide-y divide-black/5 dark:divide-white/10">
            {profile.recentCaptions.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">{c.text}</p>
                  {c.challenge && <p className="text-xs text-slate-500 dark:text-slate-400">{c.challenge.title}</p>}
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-400">
                  <span className="flex items-center gap-1">
                    <Heart className="h-3 w-3" /> {c.likeCount}
                  </span>
                  <span>{timeAgo(c.createdAt)}</span>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title="No captions yet" description="Nothing played yet — spin the wheel to get started." />
        )}
      </Card>

      <Card className="p-5">
        <h2 className="mb-3 font-bold text-slate-900 dark:text-white">Uploaded photos</h2>
        {profile.gallery.length > 0 ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {profile.gallery.map((img) => (
              <img key={img.id} src={img.url} alt="" className="aspect-square w-full rounded-2xl object-cover" />
            ))}
          </div>
        ) : (
          <EmptyState title="No uploads yet" description="This player hasn't contributed any photos." />
        )}
      </Card>
    </div>
  )
}

function StatBlock({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl bg-black/[0.03] p-3 text-center dark:bg-white/5">
      <p className="text-lg font-extrabold text-slate-900 dark:text-white">{value}</p>
      <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  )
}
