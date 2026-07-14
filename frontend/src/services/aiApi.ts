import { apiClient } from '@/services/apiClient'

export const aiApi = {
  challengeIdea: () => apiClient.post<{ idea: string }>('/ai/challenge-idea'),
  imagePrompt: () => apiClient.post<{ prompt: string }>('/ai/image-prompt'),
  suggestCaption: (imageId: string) => apiClient.post<{ suggestion: string }>('/ai/suggest-caption', { imageId }),
  roast: (text: string) => apiClient.post<{ roast: string }>('/ai/roast', { text }),
}
