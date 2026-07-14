import { apiClient } from '@/services/apiClient'
import type { Vote, VoteResults } from '@/types'

export const votesApi = {
  cast: (captionId: string) => apiClient.post<Vote>('/votes', { captionId }),
  results: (params: { roomId?: string; imageId?: string }) => {
    const q = new URLSearchParams()
    if (params.roomId) q.set('roomId', params.roomId)
    if (params.imageId) q.set('imageId', params.imageId)
    return apiClient.get<VoteResults>(`/votes/results?${q.toString()}`)
  },
}
