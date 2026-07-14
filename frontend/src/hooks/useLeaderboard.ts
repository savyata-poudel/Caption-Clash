import { useQuery } from '@tanstack/react-query'
import { leaderboardApi } from '@/services/leaderboardApi'
import type { LeaderboardScope } from '@/types'

export function useLeaderboard(scope: LeaderboardScope, page = 1, limit = 20) {
  return useQuery({
    queryKey: ['leaderboard', scope, page, limit],
    queryFn: () => leaderboardApi.get({ scope, page, limit }),
    placeholderData: (prev) => prev,
  })
}
