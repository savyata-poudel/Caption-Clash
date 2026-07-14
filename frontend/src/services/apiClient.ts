import type { ApiEnvelope, PaginationMeta } from '@/types'
import { API_URL } from '@/lib/constants'
import { useAuthStore } from '@/store/authStore'

export class ApiRequestError extends Error {
  code?: string
  status?: number
  constructor(message: string, code?: string, status?: number) {
    super(message)
    this.name = 'ApiRequestError'
    this.code = code
    this.status = status
  }
}

export interface ApiResult<T> {
  data: T
  meta?: PaginationMeta
}

let refreshPromise: Promise<boolean> | null = null

async function refreshTokens(): Promise<boolean> {
  const { refreshToken, setTokens, logout } = useAuthStore.getState()
  if (!refreshToken) return false
  try {
    const res = await fetch(`${API_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
    const json = (await res.json()) as ApiEnvelope<{ accessToken: string; refreshToken: string }>
    if (!res.ok || !json.success) {
      logout()
      return false
    }
    setTokens(json.data.accessToken, json.data.refreshToken)
    return true
  } catch {
    logout()
    return false
  }
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown
  isForm?: boolean
  skipAuth?: boolean
  _retried?: boolean
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<ApiResult<T>> {
  const { body, isForm, skipAuth, headers, _retried, ...rest } = options
  const { accessToken } = useAuthStore.getState()

  const finalHeaders: Record<string, string> = {
    ...(isForm ? {} : { 'Content-Type': 'application/json' }),
    ...(headers as Record<string, string> | undefined),
  }
  if (accessToken && !skipAuth) {
    finalHeaders.Authorization = `Bearer ${accessToken}`
  }

  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...rest,
      headers: finalHeaders,
      body: body === undefined ? undefined : isForm ? (body as BodyInit) : JSON.stringify(body),
    })
  } catch {
    throw new ApiRequestError('Network error — is the server running?', 'NETWORK_ERROR')
  }

  if (res.status === 401 && !skipAuth && !_retried) {
    const refreshed = await (refreshPromise ??= refreshTokens().finally(() => {
      refreshPromise = null
    }))
    if (refreshed) {
      return apiRequest<T>(path, { ...options, _retried: true })
    }
  }

  let json: ApiEnvelope<T> | null = null
  try {
    json = (await res.json()) as ApiEnvelope<T>
  } catch {
    // no body
  }

  if (!res.ok || !json || !json.success) {
    const message = json && !json.success ? json.error.message : `Request failed (${res.status})`
    const code = json && !json.success ? json.error.code : undefined
    throw new ApiRequestError(message, code, res.status)
  }

  return { data: json.data, meta: json.meta }
}

export const apiClient = {
  get: <T>(path: string, options?: RequestOptions) => apiRequest<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: 'POST', body }),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: 'PATCH', body }),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
    apiRequest<T>(path, { ...options, method: 'PUT', body }),
  delete: <T>(path: string, options?: RequestOptions) => apiRequest<T>(path, { ...options, method: 'DELETE' }),
}
