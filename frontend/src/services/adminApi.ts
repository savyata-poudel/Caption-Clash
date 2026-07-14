import { apiClient } from '@/services/apiClient'
import type { AdminStats, Image, Report, ReportStatus, User } from '@/types'

export const adminApi = {
  stats: () => apiClient.get<AdminStats>('/admin/stats'),
  users: (params: { query?: string; page?: number } = {}) => {
    const q = new URLSearchParams()
    if (params.query) q.set('query', params.query)
    if (params.page) q.set('page', String(params.page))
    return apiClient.get<User[]>(`/admin/users?${q.toString()}`)
  },
  updateUser: (id: string, payload: { isBanned?: boolean; isAdmin?: boolean }) =>
    apiClient.patch<User>(`/admin/users/${id}`, payload),
  pendingImages: () => apiClient.get<Image[]>('/admin/images/pending'),
  approveImage: (id: string) => apiClient.post<{ message: string }>(`/admin/images/${id}/approve`),
  rejectImage: (id: string) => apiClient.post<{ message: string }>(`/admin/images/${id}/reject`),
  reports: () => apiClient.get<Report[]>('/admin/reports'),
  resolveReport: (id: string, status: Extract<ReportStatus, 'REVIEWED' | 'ACTIONED' | 'DISMISSED'>) =>
    apiClient.post<Report>(`/admin/reports/${id}/resolve`, { status }),
}
