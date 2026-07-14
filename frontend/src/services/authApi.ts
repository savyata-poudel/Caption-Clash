import { apiClient } from '@/services/apiClient'
import type { AuthResponse, User } from '@/types'

export const authApi = {
  register: (payload: { email: string; username: string; password: string }) =>
    apiClient.post<AuthResponse>('/auth/register', payload, { skipAuth: true }),
  login: (payload: { email: string; password: string }) =>
    apiClient.post<AuthResponse>('/auth/login', payload, { skipAuth: true }),
  google: (payload: { idToken: string }) =>
    apiClient.post<AuthResponse>('/auth/google', payload, { skipAuth: true }),
  refresh: (payload: { refreshToken: string }) =>
    apiClient.post<{ accessToken: string; refreshToken: string }>('/auth/refresh', payload, { skipAuth: true }),
  forgotPassword: (payload: { email: string }) =>
    apiClient.post<{ message: string }>('/auth/forgot-password', payload, { skipAuth: true }),
  resetPassword: (payload: { token: string; password: string }) =>
    apiClient.post<{ message: string }>('/auth/reset-password', payload, { skipAuth: true }),
  logout: () => apiClient.post<{ message: string }>('/auth/logout'),
  me: () => apiClient.get<{ user: User }>('/auth/me'),
}
