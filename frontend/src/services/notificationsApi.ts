import { apiClient } from '@/services/apiClient'
import type { Notification } from '@/types'

export const notificationsApi = {
  list: (params: { page?: number; limit?: number } = {}) => {
    const q = new URLSearchParams()
    if (params.page) q.set('page', String(params.page))
    if (params.limit) q.set('limit', String(params.limit))
    return apiClient.get<Notification[]>(`/notifications?${q.toString()}`)
  },
  markRead: (id: string) => apiClient.post<{ message: string }>(`/notifications/${id}/read`),
  markAllRead: () => apiClient.post<{ message: string }>('/notifications/read-all'),
}
