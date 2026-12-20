import { useCallback, useEffect, useState } from 'react'
import { fragmentsApi, type ApiFragment } from './api'
import { useAuth } from './auth'
import type { FragmentRecord, FragmentType } from '../data/fragments'
import type { ShelfDisplayBook } from '../data/shelfDisplay'

const MONTHS = [
  'JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN',
  'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC',
]

const TYPE_LABELS: Record<ApiFragment['kind'], FragmentType> = {
  highlight: 'Highlight',
  note: 'Margin note',
  reflection: 'Reflection',
  thought: 'Reflection',
}

export function formatCaptureDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return `${String(date.getDate()).padStart(2, '0')} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`
}

export function fragmentDisplayText(fragment: ApiFragment): string {
  return fragment.excerpt_text ?? fragment.content_text ?? fragment.title ?? ''
}

const VARIANTS: FragmentRecord['variant'][] = ['fold', 'index', 'hero', 'wide', 'strip']

export type RecordOptions = {
  index?: number
  independentLabel?: string
  authorLabel?: string
}

export function toCaptureRecord(
  fragment: ApiFragment,
  book?: ShelfDisplayBook,
  options: RecordOptions = {},
): FragmentRecord {
  const index = options.index ?? 0
  const hasExcerpt = Boolean(fragment.excerpt_text && fragment.excerpt_text.trim())
  const front = fragment.excerpt_text ?? fragment.content_text ?? fragment.title ?? ''
  // 只有真正的书摘才有「另一面」批注；独立想法不伪造批注。
  const annotation = hasExcerpt ? fragment.content_text ?? '' : ''

  return {
    id: fragment.id,
    type: TYPE_LABELS[fragment.kind],
    origin: hasExcerpt ? 'excerpt' : 'thought',
    body: front,
    annotation,
    book: book?.title ?? options.independentLabel ?? 'Independent thought',
    author: book?.author ?? options.authorLabel ?? 'Your archive',
    date: formatCaptureDate(fragment.created_at),
    createdAt: fragment.created_at,
    bookId: fragment.book_id ?? undefined,
    locator: fragment.page
      ? `P. ${String(fragment.page).padStart(3, '0')}`
      : fragment.chapter ?? '',
    tags: fragment.tags,
    relatedIds: [],
    variant: VARIANTS[index % VARIANTS.length],
  }
}

export type RecentFragmentsState = {
  fragments: ApiFragment[]
  loading: boolean
  error: string | null
  refresh: () => void
}

export function useRecentFragments(pageSize = 5): RecentFragmentsState {
  const { status } = useAuth()
  const [fragments, setFragments] = useState<ApiFragment[]>([])
  const [loading, setLoading] = useState(status === 'loading')
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  const refresh = useCallback(() => setVersion((current) => current + 1), [])

  useEffect(() => {
    if (status !== 'authenticated') {
      setFragments([])
      setLoading(status === 'loading')
      return
    }

    let active = true
    setLoading(true)
    setError(null)
    fragmentsApi
      .list({ sort: 'created_desc', page_size: pageSize })
      .then((response) => {
        if (!active) return
        setFragments(response.items)
        setLoading(false)
      })
      .catch((err: unknown) => {
        if (!active) return
        setFragments([])
        setError(err instanceof Error ? err.message : 'Failed to load captures')
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [status, pageSize, version])

  return { fragments, loading, error, refresh }
}
