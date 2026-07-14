import { apiClient } from '@/services/apiClient'
import type { Caption, Challenge, User } from '@/types'

export type SearchType = 'users' | 'captions' | 'challenges'

export interface SearchResults {
  users: User[]
  captions: Caption[]
  challenges: Challenge[]
}

export const searchApi = {
  search: (q: string, type?: SearchType) => {
    const params = new URLSearchParams({ q })
    if (type) params.set('type', type)
    return apiClient.get<Partial<SearchResults>>(`/search?${params.toString()}`)
  },
}
