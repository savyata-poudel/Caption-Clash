import { apiClient } from '@/services/apiClient'
import type { LeaderboardEntry, LeaderboardScope } from '@/types'

export const leaderboardApi = {
  get: (params: { scope: LeaderboardScope; page?: number; limit?: number }) => {
    const q = new URLSearchParams()
    q.set('scope', params.scope)
    if (params.page) q.set('page', String(params.page))
    if (params.limit) q.set('limit', String(params.limit))
    return apiClient.get<LeaderboardEntry[]>(`/leaderboard?${q.toString()}`)
  },
}
