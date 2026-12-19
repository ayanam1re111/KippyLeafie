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

async function toApiError(response: Response): Promise<ApiRequestError> {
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
  return new ApiRequestError(response.status, code, message)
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
    throw await toApiError(response)
  }

  if (response.status === 204) {
    return undefined as T
  }
  return (await response.json()) as T
}

export type StreamHandler = (event: string, data: Record<string, unknown>) => void

export async function apiStream(
  path: string,
  init: RequestInit,
  onEvent: StreamHandler,
): Promise<void> {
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
    throw await toApiError(response)
  }
  if (!response.body) {
    throw new ApiRequestError(500, 'STREAM_UNSUPPORTED', 'Streaming is not supported here')
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  const handleBlock = (block: string) => {
    let event = 'message'
    const dataLines: string[] = []
    for (const line of block.split('\n')) {
      if (line.startsWith('event:')) event = line.slice(6).trim()
      else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim())
    }
    if (dataLines.length === 0) return
    try {
      onEvent(event, JSON.parse(dataLines.join('\n')) as Record<string, unknown>)
    } catch {
      // Ignore malformed frames; the next ones still apply.
    }
  }

  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const blocks = buffer.split('\n\n')
    buffer = blocks.pop() ?? ''
    for (const block of blocks) {
      if (block.trim()) handleBlock(block)
    }
  }
  if (buffer.trim()) handleBlock(buffer)
}

export type ThemePreference = {
  preset: string
  colors: string[]
}

export type User = {
  id: string
  email: string | null
  phone: string | null
  display_name: string | null
  locale: string
  theme?: ThemePreference | null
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

export type ApiBookStatus = 'want_to_read' | 'reading' | 'finished'

export type ApiBook = {
  id: string
  title: string
  author: string | null
  cover_url: string | null
  isbn: string | null
  publisher: string | null
  description: string | null
  language: string | null
  total_pages: number | null
  status: ApiBookStatus
  started_at: string | null
  finished_at: string | null
  source: string
  external_id: string | null
  created_at: string
  updated_at: string
}

export type BookListParams = {
  q?: string
  status?: ApiBookStatus
  sort?: 'updated_desc' | 'created_desc' | 'title_asc'
  page?: number
  page_size?: number
}

export type BookListResponse = {
  items: ApiBook[]
  total: number
  page: number
  page_size: number
}

export type BookCreatePayload = {
  title: string
  author?: string | null
  cover_url?: string | null
  isbn?: string | null
  publisher?: string | null
  description?: string | null
  language?: string | null
  total_pages?: number | null
  status?: ApiBookStatus
  source?: string
}

export type BookUpdatePayload = Partial<BookCreatePayload>

export type FragmentSummary = {
  id: string
  kind: string
  title: string | null
  excerpt_text: string | null
  content_text: string | null
  page: number | null
  created_at: string
}

export type BookArchiveResponse = {
  book: ApiBook
  fragments: FragmentSummary[]
  stats: {
    fragment_count: number
    reading_log_count: number
    connection_count: number
  }
}

function toQuery(
  params: Record<string, string | number | boolean | null | undefined>,
): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value))
    }
  }
  const query = search.toString()
  return query ? `?${query}` : ''
}

export const booksApi = {
  list: (params: BookListParams = {}) =>
    apiRequest<BookListResponse>(`/books${toQuery(params)}`),
  get: (id: string) => apiRequest<ApiBook>(`/books/${id}`),
  create: (payload: BookCreatePayload) =>
    apiRequest<ApiBook>('/books', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (id: string, payload: BookUpdatePayload) =>
    apiRequest<ApiBook>(`/books/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  remove: (id: string) => apiRequest<void>(`/books/${id}`, { method: 'DELETE' }),
  archive: (id: string) => apiRequest<BookArchiveResponse>(`/books/${id}/archive`),
  lookup: (title: string) =>
    apiRequest<BookLookupResult>('/books/lookup', {
      method: 'POST',
      body: JSON.stringify({ title }),
    }),
}

export type BookLookupResult = {
  author: string | null
  description: string | null
}

export type CoverResponse = { url: string }

export const coversApi = {
  upload: (dataUrl: string) =>
    apiRequest<CoverResponse>('/covers/upload', {
      method: 'POST',
      body: JSON.stringify({ data_url: dataUrl }),
    }),
  fetch: (params: { isbn?: string; title?: string; author?: string }) =>
    apiRequest<CoverResponse>('/covers/fetch', {
      method: 'POST',
      body: JSON.stringify(params),
    }),
}

export type ApiFragmentKind = 'highlight' | 'note' | 'reflection' | 'thought'

export type ApiFragment = {
  id: string
  kind: ApiFragmentKind
  title: string | null
  excerpt_text: string | null
  content_text: string | null
  book_id: string | null
  page: number | null
  chapter: string | null
  tags: string[]
  mood: string | null
  source_type: string
  external_id: string | null
  include_in_ai: boolean
  is_pinned: boolean
  snoozed_until: string | null
  last_surfaced_at: string | null
  created_at: string
  updated_at: string
}

export type FragmentListParams = {
  q?: string
  kind?: ApiFragmentKind
  book_id?: string
  pinned?: boolean
  sort?: 'created_desc' | 'updated_desc'
  page?: number
  page_size?: number
}

export type FragmentListResponse = {
  items: ApiFragment[]
  total: number
  page: number
  page_size: number
}

export type FragmentCreatePayload = {
  kind: ApiFragmentKind
  title?: string | null
  excerpt_text?: string | null
  content_text?: string | null
  book_id?: string | null
  page?: number | null
  chapter?: string | null
  tags?: string[]
  mood?: string | null
  source_type?: string
  include_in_ai?: boolean
}

export type FragmentUpdatePayload = Partial<FragmentCreatePayload> & {
  is_pinned?: boolean
}

export const fragmentsApi = {
  list: (params: FragmentListParams = {}) =>
    apiRequest<FragmentListResponse>(
      `/fragments${toQuery({
        q: params.q,
        kind: params.kind,
        book_id: params.book_id,
        pinned: params.pinned,
        sort: params.sort,
        page: params.page,
        page_size: params.page_size,
      })}`,
    ),
  get: (id: string) => apiRequest<ApiFragment>(`/fragments/${id}`),
  create: (payload: FragmentCreatePayload) =>
    apiRequest<ApiFragment>('/fragments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (id: string, payload: FragmentUpdatePayload) =>
    apiRequest<ApiFragment>(`/fragments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  remove: (id: string) => apiRequest<void>(`/fragments/${id}`, { method: 'DELETE' }),
  pin: (id: string, pinned: boolean) =>
    apiRequest<ApiFragment>(`/fragments/${id}/pin`, {
      method: 'POST',
      body: JSON.stringify({ pinned }),
    }),
  snooze: (id: string, days = 30) =>
    apiRequest<ApiFragment>(`/fragments/${id}/snooze`, {
      method: 'POST',
      body: JSON.stringify({ days }),
    }),
  unsnooze: (id: string) =>
    apiRequest<ApiFragment>(`/fragments/${id}/snooze`, { method: 'DELETE' }),
  connections: (id: string, status: ApiConnectionStatus | 'all' = 'all') =>
    apiRequest<ApiFragmentConnection[]>(
      `/fragments/${id}/connections${toQuery({ status })}`,
    ),
}

export type ApiHomeBatch = {
  id: string
  batch_no: number
  fragment_ids: string[]
  fragments: ApiFragment[]
  created_at: string
}

export const homeApi = {
  current: () => apiRequest<ApiHomeBatch>('/home/batches/current'),
  next: () => apiRequest<ApiHomeBatch>('/home/batches/next', { method: 'POST' }),
  snoozed: () => apiRequest<ApiFragment[]>('/home/snoozed'),
}

export type ApiConnectionStatus = 'suggested' | 'confirmed' | 'dismissed'

export type ApiConnection = {
  id: string
  from_fragment_id: string
  to_fragment_id: string
  relation_type: string
  explanation: string | null
  origin: 'manual' | 'ai'
  status: ApiConnectionStatus
  created_at: string
}

export type ApiFragmentConnection = ApiConnection & {
  other_fragment: ApiFragment
}

export type ConnectionCreatePayload = {
  from_fragment_id: string
  to_fragment_id: string
  relation_type?: string
  explanation?: string | null
  origin?: 'manual' | 'ai'
  status?: 'suggested' | 'confirmed'
}

export const connectionsApi = {
  forFragment: (id: string, status: ApiConnectionStatus | 'all' = 'all') =>
    fragmentsApi.connections(id, status),
  create: (payload: ConnectionCreatePayload) =>
    apiRequest<ApiConnection>('/connections', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (
    id: string,
    payload: { status?: 'confirmed' | 'dismissed'; explanation?: string | null },
  ) =>
    apiRequest<ApiConnection>(`/connections/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
}

export type ApiDeckScope = 'all' | 'book' | 'focus' | 'thread'
export type ApiDeckSort = 'chronological' | 'connected'

export type ApiDeck = {
  scope: ApiDeckScope
  sort: ApiDeckSort
  focus_fragment_id: string | null
  fragments: ApiFragment[]
  connections: ApiConnection[]
}

export type DeckParams = {
  scope?: ApiDeckScope
  focus?: string
  book_id?: string
  thread_id?: string
  sort?: ApiDeckSort
  limit?: number
}

export const deckApi = {
  get: (params: DeckParams = {}) => apiRequest<ApiDeck>(`/deck${toQuery(params)}`),
}

export type ApiSearchFragment = ApiFragment & { book_title: string | null }

export type ApiSearchResponse = {
  query: string
  books: ApiBook[]
  fragments: ApiSearchFragment[]
}

export const searchApi = {
  query: (q: string, limit = 20) =>
    apiRequest<ApiSearchResponse>(`/search${toQuery({ q, limit })}`),
}

export type ApiReadingLog = {
  id: string
  book_id: string | null
  date: string
  progress_page: number | null
  progress_percent: number | null
  duration_minutes: number | null
  note: string | null
  created_at: string
}

export type ReadingLogPayload = {
  date?: string | null
  progress_page?: number | null
  progress_percent?: number | null
  duration_minutes?: number | null
  note?: string | null
}

export const readingApi = {
  list: (bookId: string) =>
    apiRequest<ApiReadingLog[]>(`/books/${bookId}/reading-logs`),
  create: (bookId: string, payload: ReadingLogPayload) =>
    apiRequest<ApiReadingLog>(`/books/${bookId}/reading-logs`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (logId: string, payload: ReadingLogPayload) =>
    apiRequest<ApiReadingLog>(`/reading-logs/${logId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  remove: (logId: string) =>
    apiRequest<void>(`/reading-logs/${logId}`, { method: 'DELETE' }),
}

export type ApiReportMetrics = {
  books_added: number
  books_finished: number
  reading_log_count: number
  reading_minutes: number | null
  fragment_count: number
  fragments_by_kind: Record<string, number>
  tag_distribution: Array<{ tag: string; count: number }>
  timeline: Array<{ label: string; fragments: number; books_finished: number }>
}

export type ApiReportSourceRef = {
  fragment_id: string | null
  book_id: string | null
  label: string
}

export type ApiReportInsight = {
  text: string
  sources: ApiReportSourceRef[]
}

export type ApiReport = {
  period_type: 'month' | 'year'
  period_key: string
  metrics: ApiReportMetrics
  insights: ApiReportInsight[]
  ai_available: boolean
  snapshot: { id: string; version: number; generated_at: string } | null
}

export const reportsApi = {
  get: (period: 'month' | 'year', date?: string) =>
    apiRequest<ApiReport>(`/reports${toQuery({ period, date })}`),
  generate: (period: 'month' | 'year', date?: string) =>
    apiRequest<ApiReport>(`/reports/generate${toQuery({ period, date })}`, {
      method: 'POST',
    }),
}

export type ApiCitation = {
  fragment_id: string
  book_id: string | null
  book_title: string | null
  title: string | null
  snippet: string
  page: number | null
  chapter: string | null
  created_at: string
}

export type ApiConversation = {
  id: string
  title: string | null
  created_at: string
  last_activity_at: string
}

export type ApiMessage = {
  id: string
  role: 'user' | 'assistant' | 'system' | 'tool'
  content: string
  citations: ApiCitation[] | null
  tool_summary: Record<string, unknown> | null
  status: string
  created_at: string
}

export type ApiConversationDetail = ApiConversation & {
  messages: ApiMessage[]
}

export const agentApi = {
  list: () => apiRequest<ApiConversation[]>('/agent/conversations'),
  create: (title?: string) =>
    apiRequest<ApiConversation>('/agent/conversations', {
      method: 'POST',
      body: JSON.stringify({ title: title ?? null }),
    }),
  get: (id: string) =>
    apiRequest<ApiConversationDetail>(`/agent/conversations/${id}`),
  send: (
    id: string,
    content: string,
    onEvent: StreamHandler,
    signal?: AbortSignal,
  ) =>
    apiStream(
      `/agent/conversations/${id}/messages`,
      { method: 'POST', body: JSON.stringify({ content }), signal },
      onEvent,
    ),
}

export const meApi = {
  get: () => apiRequest<User>('/me'),
  update: (payload: {
    display_name?: string | null
    locale?: 'en' | 'zh-CN'
    theme?: ThemePreference | null
  }) =>
    apiRequest<User>('/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  exportArchive: () => apiRequest<Record<string, unknown>>('/me/export'),
}
