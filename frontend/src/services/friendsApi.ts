import { apiClient } from '@/services/apiClient'
import type { Friend, FriendStatus } from '@/types'

export const friendsApi = {
  request: (addresseeUsername: string) =>
    apiClient.post<Friend>('/friends/request', { addresseeUsername }),
  accept: (id: string) => apiClient.post<Friend>(`/friends/${id}/accept`),
  decline: (id: string) => apiClient.post<Friend>(`/friends/${id}/decline`),
  remove: (id: string) => apiClient.delete<{ message: string }>(`/friends/${id}`),
  list: (status?: FriendStatus) =>
    apiClient.get<Friend[]>(`/friends${status ? `?status=${status}` : ''}`),
}
