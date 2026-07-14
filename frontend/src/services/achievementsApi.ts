import { apiClient } from '@/services/apiClient'
import type { Achievement, UserAchievement } from '@/types'

export const achievementsApi = {
  list: () => apiClient.get<Achievement[]>('/achievements'),
  forUser: (username: string) => apiClient.get<UserAchievement[]>(`/users/${username}/achievements`),
}
