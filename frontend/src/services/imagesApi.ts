import { apiClient } from '@/services/apiClient'
import type { Image } from '@/types'

export const imagesApi = {
  random: (params: { category?: string; exclude?: string } = {}) => {
    const q = new URLSearchParams()
    if (params.category) q.set('category', params.category)
    if (params.exclude) q.set('exclude', params.exclude)
    const qs = q.toString()
    return apiClient.get<Image>(`/images/random${qs ? `?${qs}` : ''}`)
  },
  upload: (file: File, category?: string) => {
    const form = new FormData()
    form.append('image', file)
    if (category) form.append('category', category)
    return apiClient.post<Image>('/images', form, { isForm: true })
  },
  list: (params: { page?: number; limit?: number; status?: string } = {}) => {
    const q = new URLSearchParams()
    if (params.page) q.set('page', String(params.page))
    if (params.limit) q.set('limit', String(params.limit))
    if (params.status) q.set('status', params.status)
    return apiClient.get<Image[]>(`/images?${q.toString()}`)
  },
}
