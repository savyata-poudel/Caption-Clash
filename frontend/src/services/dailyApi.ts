import { apiClient } from '@/services/apiClient'

export interface DailyClaimResult {
  streak: number
  coins: number
  coinsAwarded: number
}

export const dailyApi = {
  claim: () => apiClient.post<DailyClaimResult>('/daily/claim'),
}
