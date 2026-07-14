import { apiClient } from '@/services/apiClient'
import type { Caption, Comment } from '@/types'

export interface CaptionSubmitPayload {
  text: string
  imageId: string
  challengeId?: string
  roomId?: string
  round?: number
  isDaily?: boolean
}

export interface CaptionListParams {
  imageId?: string
  challengeId?: string
  roomId?: string
  trending?: boolean
  page?: number
  limit?: number
}

export const captionsApi = {
  create: (payload: CaptionSubmitPayload) => apiClient.post<Caption>('/captions', payload),
  list: (params: CaptionListParams = {}) => {
    const q = new URLSearchParams()
    if (params.imageId) q.set('imageId', params.imageId)
    if (params.challengeId) q.set('challengeId', params.challengeId)
    if (params.roomId) q.set('roomId', params.roomId)
    if (params.trending) q.set('trending', 'true')
    if (params.page) q.set('page', String(params.page))
    if (params.limit) q.set('limit', String(params.limit))
    return apiClient.get<Caption[]>(`/captions?${q.toString()}`)
  },
  get: (id: string) => apiClient.get<Caption>(`/captions/${id}`),
  remove: (id: string) => apiClient.delete<{ message: string }>(`/captions/${id}`),
  like: (id: string) => apiClient.post<{ message: string }>(`/captions/${id}/like`),
  unlike: (id: string) => apiClient.delete<{ message: string }>(`/captions/${id}/like`),
  addComment: (id: string, text: string) => apiClient.post<Comment>(`/captions/${id}/comments`, { text }),
  comments: (id: string) => apiClient.get<Comment[]>(`/captions/${id}/comments`),
}
