import { useQuery } from '@tanstack/react-query'
import { challengesApi } from '@/services/challengesApi'
import { leaderboardApi } from '@/services/leaderboardApi'
import { notificationsApi } from '@/services/notificationsApi'
import { captionsApi } from '@/services/captionsApi'
import { achievementsApi } from '@/services/achievementsApi'
import { useAuthStore } from '@/store/authStore'

export function useDailyChallenge() {
  return useQuery({
    queryKey: ['challenges', 'daily'],
    queryFn: () => challengesApi.daily().then((r) => r.data),
  })
}

export function useMyLeaderboardPosition() {
  const username = useAuthStore((s) => s.user?.username)
  return useQuery({
    queryKey: ['leaderboard', 'GLOBAL', 'me'],
    queryFn: () => leaderboardApi.get({ scope: 'GLOBAL', limit: 100 }).then((r) => r.data),
    enabled: !!username,
    select: (entries) => entries.find((e) => e.username === username) ?? null,
  })
}

export function useNotificationsPreview() {
  return useQuery({
    queryKey: ['notifications', 'preview'],
    queryFn: () => notificationsApi.list({ page: 1, limit: 5 }).then((r) => r.data),
  })
}

export function useTrendingCaptions() {
  return useQuery({
    queryKey: ['captions', 'trending'],
    queryFn: () => captionsApi.list({ trending: true, limit: 10 }).then((r) => r.data),
  })
}

export function useAchievementsPreview() {
  const username = useAuthStore((s) => s.user?.username)
  return useQuery({
    queryKey: ['achievements', 'preview', username],
    queryFn: () => achievementsApi.forUser(username as string).then((r) => r.data),
    enabled: !!username,
  })
}
