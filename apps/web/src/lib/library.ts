import { useCallback, useEffect, useMemo, useState } from 'react'
import { booksApi, type ApiBook, type BookArchiveResponse, type FragmentSummary } from './api'
import { useAuth } from './auth'
import { useI18n } from './i18n'
import { useTheme } from './theme'
import { type Palette } from './color'
import { titleToSlug } from '../data/books'
import { virtualCover } from './virtualCover'
import type { FragmentRecord, FragmentType } from '../data/fragments'
import type { ShelfDisplayBook } from '../data/shelfDisplay'

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

export type ShelfBookLabels = {
  unknownAuthor: string
  addedSummary: string
  status: Record<ApiBook['status'], string>
  pages: (total: number) => string
}

const DEFAULT_LABELS: ShelfBookLabels = {
  unknownAuthor: 'Unknown author',
  addedSummary: 'Added to your archive.',
  status: {
    want_to_read: 'WANT TO READ',
    reading: 'READING',
    finished: 'FINISHED',
  },
  pages: (total) => `${total} PAGES`,
}

function formatShelfDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return `${MONTHS[date.getMonth()]} ${date.getFullYear()}`
}

function formatFragmentDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return `${String(date.getDate()).padStart(2, '0')} ${MONTHS[date.getMonth()].toUpperCase()} ${date.getFullYear()}`
}

function dedupeSlug(base: string, id: string, seen: Set<string>): string {
  if (!seen.has(base)) {
    seen.add(base)
    return base
  }
  const unique = `${base}-${id.slice(0, 6)}`
  seen.add(unique)
  return unique
}

export function toShelfBook(
  book: ApiBook,
  index: number,
  seen: Set<string>,
  palette: Palette,
  labels: ShelfBookLabels = DEFAULT_LABELS,
): ShelfDisplayBook {
  const description = book.description
    ? book.description.split(/\n{2,}/).map((paragraph) => paragraph.trim()).filter(Boolean)
    : []
  const category = [labels.status[book.status]]
  if (book.language) category.push(book.language.toUpperCase())
  if (book.total_pages) category.push(labels.pages(book.total_pages))

  return {
    id: book.id,
    isbn: book.isbn,
    totalPages: book.total_pages,
    status: book.status,
    createdAt: book.created_at,
    updatedAt: book.updated_at,
    no: String(index + 1).padStart(3, '0'),
    slug: dedupeSlug(titleToSlug(book.title), book.id, seen),
    title: book.title,
    author: book.author ?? labels.unknownAuthor,
    date: formatShelfDate(book.created_at),
    cover: book.cover_url ?? virtualCover(book.title, palette, book.author ?? '', index),
    summary: description[0] ?? labels.addedSummary,
    category,
    description,
    notes: [],
  }
}

const FRAGMENT_TYPES: Record<string, FragmentType> = {
  highlight: 'Highlight',
  note: 'Margin note',
  reflection: 'Reflection',
  thought: 'Reflection',
}

export function toFragmentRecord(
  fragment: FragmentSummary,
  book: ShelfDisplayBook,
): FragmentRecord {
  const hasExcerpt = Boolean(fragment.excerpt_text && fragment.excerpt_text.trim())
  return {
    id: fragment.id,
    type: FRAGMENT_TYPES[fragment.kind] ?? 'Reflection',
    body: hasExcerpt ? fragment.excerpt_text ?? '' : fragment.content_text ?? fragment.title ?? '',
    annotation: hasExcerpt ? fragment.content_text ?? '' : '',
    book: book.title,
    author: book.author,
    date: formatFragmentDate(fragment.created_at),
    locator: fragment.page ? `P. ${String(fragment.page).padStart(3, '0')}` : '',
    tags: [],
    relatedIds: [],
    variant: 'fold',
  }
}

export type LibraryState = {
  books: ShelfDisplayBook[]
  total: number
  loading: boolean
  error: string | null
  reload: () => void
}

export function useLibraryBooks(): LibraryState {
  const { status } = useAuth()
  const { t } = useI18n()
  const { palette } = useTheme()
  const [apiBooks, setApiBooks] = useState<ApiBook[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(status === 'loading')
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  const reload = useCallback(() => setVersion((current) => current + 1), [])

  useEffect(() => {
    if (status !== 'authenticated') {
      setApiBooks([])
      setTotal(0)
      setLoading(status === 'loading')
      return
    }

    let active = true
    setLoading(true)
    setError(null)
    booksApi
      .list({ sort: 'updated_desc', page_size: 100 })
      .then((response) => {
        if (!active) return
        setApiBooks(response.items)
        setTotal(response.total)
        setLoading(false)
      })
      .catch((err: unknown) => {
        if (!active) return
        setApiBooks([])
        setTotal(0)
        setError(err instanceof Error ? err.message : 'Failed to load books')
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [status, version])

  const books = useMemo(() => {
    const seen = new Set<string>()
    const labels: ShelfBookLabels = {
      unknownAuthor: t('common.unknown_author'),
      addedSummary: t('book.added_summary'),
      status: {
        want_to_read: t('book.status_want'),
        reading: t('book.status_reading'),
        finished: t('book.status_finished'),
      },
      pages: (total) => t('book.pages', { n: total }),
    }
    return apiBooks.map((book, index) => toShelfBook(book, index, seen, palette, labels))
  }, [apiBooks, t, palette])

  return { books, total, loading, error, reload }
}

export type BookArchiveState = {
  book: ShelfDisplayBook | null
  archive: BookArchiveResponse | null
  loading: boolean
  error: string | null
  reload: () => void
}

export function useBookArchive(slug: string | undefined): BookArchiveState {
  const { status } = useAuth()
  const { books, loading: listLoading, error: listError, reload: reloadList } = useLibraryBooks()
  const book = useMemo(
    () => books.find((item) => item.id === slug || item.slug === slug) ?? null,
    [books, slug],
  )
  const [archive, setArchive] = useState<BookArchiveResponse | null>(null)
  const [archiveLoading, setArchiveLoading] = useState(false)
  const [archiveError, setArchiveError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)
  const reload = useCallback(() => {
    reloadList()
    setVersion((current) => current + 1)
  }, [reloadList])

  useEffect(() => {
    if (!book?.id) {
      setArchive(null)
      setArchiveLoading(false)
      return
    }

    let active = true
    setArchiveLoading(true)
    setArchiveError(null)
    booksApi
      .archive(book.id)
      .then((response) => {
        if (!active) return
        setArchive(response)
        setArchiveLoading(false)
      })
      .catch((err: unknown) => {
        if (!active) return
        setArchive(null)
        setArchiveError(err instanceof Error ? err.message : 'Failed to load archive')
        setArchiveLoading(false)
      })
    return () => {
      active = false
    }
  }, [book?.id, version])

  return {
    book,
    archive,
    loading: listLoading || archiveLoading || status === 'loading',
    error: listError ?? archiveError,
    reload,
  }
}
