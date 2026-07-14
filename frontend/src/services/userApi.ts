import { apiClient } from '@/services/apiClient'
import type { PublicProfile, User } from '@/types'

export const userApi = {
  getProfile: (username: string) => apiClient.get<PublicProfile>(`/users/${username}`),
  updateMe: (payload: { username?: string; bio?: string; avatarUrl?: string }) =>
    apiClient.patch<User>('/users/me', payload),
  uploadAvatar: (file: File) => {
    const form = new FormData()
    form.append('avatar', file)
    return apiClient.post<{ avatarUrl: string }>('/users/me/avatar', form, { isForm: true })
  },
  getFriends: (username: string) => apiClient.get<User[]>(`/users/${username}/friends`),
  follow: (username: string) => apiClient.post<{ message: string }>(`/users/${username}/follow`),
  unfollow: (username: string) => apiClient.delete<{ message: string }>(`/users/${username}/follow`),
  search: (q: string) => apiClient.get<User[]>(`/users/search?q=${encodeURIComponent(q)}`),
}
