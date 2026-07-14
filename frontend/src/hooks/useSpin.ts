import { useMutation, useQuery } from '@tanstack/react-query'
import { challengesApi } from '@/services/challengesApi'
import { toast } from '@/store/uiStore'
import { ApiRequestError } from '@/services/apiClient'

export function useChallengeList() {
  return useQuery({
    queryKey: ['challenges', 'list'],
    queryFn: () => challengesApi.list().then((r) => r.data),
    staleTime: 5 * 60_000,
  })
}

export function useSpin() {
  return useMutation({
    mutationFn: () => challengesApi.spin().then((r) => r.data),
    onError: (error) => {
      const message = error instanceof ApiRequestError ? error.message : 'Could not spin the wheel right now.'
      toast({ title: 'Spin failed', description: message, variant: 'error' })
    },
  })
}
