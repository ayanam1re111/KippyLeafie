const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api/v1'

type ErrorDetail = { code?: string; message?: string }
type ErrorBody = { detail?: string | ErrorDetail }

export class ApiRequestError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'ApiRequestError'
    this.status = status
    this.code = code
  }
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    ...init,
    headers,
  })

  if (!response.ok) {
    let code = 'HTTP_ERROR'
    let message = response.statusText || `Request failed with ${response.status}`
    try {
      const body = (await response.json()) as ErrorBody
      if (body.detail && typeof body.detail === 'object') {
        code = body.detail.code ?? code
        message = body.detail.message ?? message
      } else if (typeof body.detail === 'string') {
        message = body.detail
      }
    } catch {
      // Non-JSON error body; keep the status text.
    }
    throw new ApiRequestError(response.status, code, message)
  }

  if (response.status === 204) {
    return undefined as T
  }
  return (await response.json()) as T
}

export type User = {
  id: string
  email: string | null
  phone: string | null
  display_name: string | null
  locale: string
  created_at: string
}

export type AuthCredentials = {
  identifier: string
  password: string
}

export const authApi = {
  register: (payload: AuthCredentials & { display_name?: string }) =>
    apiRequest<User>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: AuthCredentials) =>
    apiRequest<User>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  logout: () => apiRequest<void>('/auth/logout', { method: 'POST' }),
  me: () => apiRequest<User>('/auth/me'),
}
