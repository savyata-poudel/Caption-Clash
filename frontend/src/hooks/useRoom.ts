import { useMutation, useQuery } from '@tanstack/react-query'
import { roomsApi } from '@/services/roomsApi'
import type { CreateRoomPayload } from '@/services/roomsApi'
import { toast } from '@/store/uiStore'
import { ApiRequestError } from '@/services/apiClient'

export function useRoomByCode(code: string | undefined) {
  return useQuery({
    queryKey: ['rooms', code],
    queryFn: () => roomsApi.get(code as string).then((r) => r.data),
    enabled: !!code,
    refetchInterval: 5000,
  })
}

export function usePublicRooms() {
  return useQuery({
    queryKey: ['rooms', 'public'],
    queryFn: () => roomsApi.public().then((r) => r.data),
  })
}

export function useCreateRoom() {
  return useMutation({
    mutationFn: (payload: CreateRoomPayload) => roomsApi.create(payload).then((r) => r.data),
    onError: (error) => {
      const message = error instanceof ApiRequestError ? error.message : 'Could not create the room.'
      toast({ title: 'Create room failed', description: message, variant: 'error' })
    },
  })
}

export function useJoinRoom() {
  return useMutation({
    mutationFn: (payload: { code?: string; roomId?: string }) => roomsApi.join(payload).then((r) => r.data),
    onError: (error) => {
      const message = error instanceof ApiRequestError ? error.message : 'Could not join that room.'
      toast({ title: 'Join room failed', description: message, variant: 'error' })
    },
  })
}
