import { apiClient } from '@/services/apiClient'
import type { CreateRoomResult, Room, RoomCapacity, RoomVisibility } from '@/types'

export interface CreateRoomPayload {
  visibility: RoomVisibility
  capacity: RoomCapacity
  challengeId?: string
  roundTimeSec?: number
  totalRounds?: number
}

export const roomsApi = {
  create: (payload: CreateRoomPayload) => apiClient.post<CreateRoomResult>('/rooms', payload),
  join: (payload: { code?: string; roomId?: string }) => apiClient.post<Room>('/rooms/join', payload),
  get: (code: string) => apiClient.get<Room>(`/rooms/${code}`),
  public: (params: { page?: number; limit?: number } = {}) => {
    const q = new URLSearchParams()
    if (params.page) q.set('page', String(params.page))
    if (params.limit) q.set('limit', String(params.limit))
    return apiClient.get<Room[]>(`/rooms/public?${q.toString()}`)
  },
  cancel: (id: string) => apiClient.delete<{ message: string }>(`/rooms/${id}`),
}
