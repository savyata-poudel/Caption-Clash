import { apiClient } from '@/services/apiClient'
import type { Challenge, SpinResult } from '@/types'

export const challengesApi = {
  list: () => apiClient.get<Challenge[]>('/challenges'),
  daily: () => apiClient.get<Challenge>('/challenges/daily'),
  spin: () => apiClient.post<SpinResult>('/challenges/spin'),
}
