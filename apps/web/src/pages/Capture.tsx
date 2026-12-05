import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import MarginNav from '../components/MarginNav'
import DitherVeil from '../components/DitherVeil/TypedDitherVeil'
import { FragmentDetail } from '../components/FragmentDetail'
import { fragmentsApi, type ApiFragment } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useI18n } from '../lib/i18n'
import { useLibraryBooks } from '../lib/library'
import {
  formatCaptureDate,
  fragmentDisplayText,
  toCaptureRecord,
  useRecentFragments,
} from '../lib/fragments'
import type { ShelfDisplayBook } from '../data/shelfDisplay'
import '../styles/home.css'

type CaptureMode = 'note' | 'excerpt' | 'thought'

const DRAFT_KEY = 'margin.capture.draft.v1'

type CaptureDraft = {
  mode: CaptureMode
  title: string
  bookId: string
  excerpt: string
  note: string
  page: string
}

const EMPTY_DRAFT: CaptureDraft = {
  mode: 'note',
  title: '',
  bookId: '',
  excerpt: '',
  note: '',
  page: '',
}

function readDraft(): CaptureDraft | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<CaptureDraft>
    if (typeof parsed.note !== 'string' && typeof parsed.excerpt !== 'string') return null
    return { ...EMPTY_DRAFT, ...parsed }
  } catch {
    return null
  }
}

function truncate(text: string, max = 46): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

function parsePage(value: string): number | null {
  const match = /\d+/.exec(value)
  if (!match) return null
  const page = Number(match[0])
  return page >= 1 ? page : null
}

export default function Capture() {
  const { status: authStatus } = useAuth()
  const { t } = useI18n()
  const { books } = useLibraryBooks()
  const { fragments: recentFragments, loading: recentLoading, refresh: refreshRecent } =
    useRecentFragments(6)

  const [mode, setMode] = useState<CaptureMode>(EMPTY_DRAFT.mode)
  const [title, setTitle] = useState(EMPTY_DRAFT.title)
  const [bookId, setBookId] = useState(EMPTY_DRAFT.bookId)
  const [excerpt, setExcerpt] = useState(EMPTY_DRAFT.excerpt)
  const [note, setNote] = useState(EMPTY_DRAFT.note)
  const [page, setPage] = useState(EMPTY_DRAFT.page)
  const [bookQuery, setBookQuery] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState<{ text: string; kind: 'ok' | 'error' } | null>(null)
  const [draftStatus, setDraftStatus] = useState<'' | 'restored' | 'saved'>('')
  const [detail, setDetail] = useState<ApiFragment | null>(null)

  const isAuthenticated = authStatus === 'authenticated'
  const isDirty = Boolean(title || bookId || excerpt || note || page) || mode !== 'note'

  useEffect(() => {
    document.title = `${t('capture.hero1')} ${t('capture.hero2')} — MARGIN / CAPTURE`
  }, [t])

  useEffect(() => {
    document.documentElement.style.setProperty('--capture-scale', String(window.innerWidth / 1670))
    const setScale = () => document.documentElement.style.setProperty('--capture-scale', String(window.innerWidth / 1670))
    window.addEventListener('resize', setScale)
    return () => window.removeEventListener('resize', setScale)
  }, [])

  useEffect(() => {
    const draft = readDraft()
    if (!draft) return
    setMode(draft.mode)
    setTitle(draft.title)
    setBookId(draft.bookId)
    setExcerpt(draft.excerpt)
    setNote(draft.note)
    setPage(draft.page)
    setDraftStatus('restored')
  }, [])

  useEffect(() => {
    if (!isDirty) {
      window.localStorage.removeItem(DRAFT_KEY)
      setDraftStatus('')
      return
    }
    const timer = window.setTimeout(() => {
      window.localStorage.setItem(
        DRAFT_KEY,
        JSON.stringify({ mode, title, bookId, excerpt, note, page }),
      )
      setDraftStatus('saved')
    }, 600)
    return () => window.clearTimeout(timer)
  }, [mode, title, bookId, excerpt, note, page, isDirty])

  const bookById = useMemo(() => {
    const map = new Map<string, ShelfDisplayBook>()
    for (const book of books) {
      if (book.id) map.set(book.id, book)
    }
    return map
  }, [books])

  const selectedBook = bookById.get(bookId)
  const normalizedQuery = bookQuery.trim().toLowerCase()
  const matchingBooks = normalizedQuery
    ? books.filter(
        (book) =>
          book.title.toLowerCase().includes(normalizedQuery) ||
          book.author.toLowerCase().includes(normalizedQuery),
      )
    : books
  const recentlyAdded = matchingBooks.slice(0, 3)

  const clearForm = () => {
    setTitle('')
    setExcerpt('')
    setNote('')
    setPage('')
    setSaveMessage(null)
  }

  const saveCapture = async () => {
    if (saving) return
    if (!isAuthenticated) {
      setSaveMessage({ text: t('capture.err_signin'), kind: 'error' })
      return
    }

    const trimmedNote = note.trim()
    const trimmedExcerpt = excerpt.trim()
    if (mode === 'excerpt' && !trimmedExcerpt) {
      setSaveMessage({ text: t('capture.err_excerpt'), kind: 'error' })
      return
    }
    if (mode !== 'excerpt' && !trimmedNote) {
      setSaveMessage({ text: t('capture.err_empty'), kind: 'error' })
      return
    }

    setSaving(true)
    setSaveMessage(null)
    try {
      const base = {
        title: title.trim() || null,
        book_id: bookId || null,
      }
      if (mode === 'excerpt') {
        await fragmentsApi.create({
          ...base,
          kind: 'highlight',
          excerpt_text: trimmedExcerpt,
          content_text: trimmedNote || null,
          page: parsePage(page),
        })
      } else {
        await fragmentsApi.create({
          ...base,
          kind: mode === 'note' ? 'note' : 'thought',
          content_text: trimmedNote,
        })
      }
      clearForm()
      window.localStorage.removeItem(DRAFT_KEY)
      setDraftStatus('')
      setSaveMessage({ text: t('capture.captured'), kind: 'ok' })
      refreshRecent()
    } catch (err) {
      setSaveMessage({
        text: err instanceof Error && err.message ? err.message : t('capture.err_save'),
        kind: 'error',
      })
    } finally {
      setSaving(false)
    }
  }

  const detailRecord = detail
    ? toCaptureRecord(
        detail,
        detail.book_id ? bookById.get(detail.book_id) : undefined,
        { independentLabel: t('capture.independent'), authorLabel: t('common.your_archive') },
      )
    : null

  return (
    <div className="spec-page capture-editor-page">
      <MarginNav />
      <main className="capture-editor-main">
        <span className="capture-rail capture-rail-left" />
        <span className="capture-rail capture-rail-right" />

        <section className="capture-hero" aria-label={t('capture.aria_intro')}>
          <h1>{t('capture.hero1')}<br />{t('capture.hero2')}</h1>
          <p>{t('capture.kicker')}</p>
          <span />
          <div className="capture-portrait" aria-label={t('capture.portrait_aria')}>
            <DitherVeil
              src="/portraits/dither-head.png"
              fit="contain"
              pattern="floyd"
              pixelSize={2}
              levels={2}
              palette="duotone"
              inkColor="#171615"
              paperColor="#F2F2F2"
              contrast={1.2}
              revealRadius={220}
              softness={0.6}
              linger={1.2}
              rim={0}
              reverse={false}
              wander={false}
              clickBurst
            />
          </div>
        </section>

        <section className="capture-panel capture-editor-panel" aria-label={t('capture.aria_write')}>
          <header className="capture-panel-head">
            <strong>{t('capture.write_note')}</strong>
            <span className="capture-draft-status">
              {draftStatus === 'restored'
                ? t('capture.draft_restored')
                : draftStatus === 'saved'
                  ? t('capture.draft_saved')
                  : ''}
            </span>
          </header>
          <div className="capture-tabs" role="tablist" aria-label={t('capture.modes_aria')}>
            {([
              ['note', 'capture.mode_note', 'capture.mode_note_helper'],
              ['excerpt', 'capture.mode_excerpt', 'capture.mode_excerpt_helper'],
              ['thought', 'capture.mode_thought', 'capture.mode_thought_helper'],
            ] as Array<[CaptureMode, string, string]>).map(([key, label, helper]) => (
              <button key={key} type="button" role="tab" aria-selected={mode === key} className={mode === key ? 'is-active' : ''} onClick={() => setMode(key)}>
                <span>{t(label)}</span>
                <small>{t(helper)}</small>
              </button>
            ))}
          </div>

          <div className="capture-title-row">
            <label>{t('capture.title_label')}</label>
            <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder={t('capture.title_ph')} />
          </div>

          <div className="capture-book-row">
            <label>{t('capture.book_label')}</label>
            <div className="capture-book-picker">
              {selectedBook
                ? <img src={selectedBook.cover} alt="" />
                : <span className="capture-book-placeholder" aria-hidden="true" />}
              <span>
                <strong>{selectedBook ? selectedBook.title : t('capture.no_book')}</strong>
                <small>{selectedBook ? selectedBook.author : t('capture.book_optional')}</small>
              </span>
              <select
                value={bookId}
                onChange={(event) => setBookId(event.target.value)}
                aria-label={t('capture.select_book')}
                disabled={books.length === 0}
              >
                <option value="">{t('capture.no_book')}</option>
                {books.map((item) => (
                  <option key={item.id ?? item.slug} value={item.id}>{item.title}</option>
                ))}
              </select>
            </div>
          </div>

          {mode === 'excerpt' && (
            <>
              <div className="capture-excerpt-row">
                <label>{t('capture.excerpt_label')}</label>
                <div className="capture-quote-box">
                  <span>“</span>
                  <textarea
                    value={excerpt}
                    onChange={(event) => setExcerpt(event.target.value)}
                    placeholder={t('capture.excerpt_ph')}
                  />
                </div>
              </div>

              <div className="capture-page-row">
                <label>{t('capture.page_label')}</label>
                <input value={page} onChange={(event) => setPage(event.target.value)} placeholder="42" />
              </div>
            </>
          )}

          <div className="capture-note-row">
            <label>
              {mode === 'thought'
                ? t('capture.thought_label')
                : mode === 'excerpt'
                  ? t('capture.margin_note_label')
                  : t('capture.note_label')}
            </label>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={mode === 'excerpt' ? t('capture.excerpt_note_ph') : t('capture.note_ph')}
            />
          </div>

          <footer className="capture-toolbar">
            {!isAuthenticated && (
              <Link className="capture-signin-link" to="/auth">{t('capture.signin_save')}</Link>
            )}
            {saveMessage && (
              <span className={`capture-save-status${saveMessage.kind === 'error' ? ' is-error' : ' is-ok'}`}>
                {saveMessage.text}
              </span>
            )}
            <button type="button" className="capture-clear-button" onClick={clearForm}>{t('capture.clear')}</button>
            <button
              type="button"
              className="capture-save-button"
              onClick={saveCapture}
              disabled={saving}
            >
              {saving ? t('capture.saving') : t('capture.save')}
            </button>
          </footer>
        </section>

        <aside className="capture-panel capture-book-panel" aria-label={t('capture.aria_bookimport')}>
          <h2>{t('capture.book_import')}</h2>
          <label className="capture-search">
            <span>⌕</span>
            <input
              placeholder={t('capture.search_ph')}
              value={bookQuery}
              onChange={(event) => setBookQuery(event.target.value)}
            />
          </label>
          <h3>{t('capture.recently_added')}</h3>
          {recentlyAdded.length > 0 ? (
            <div className="capture-recent-books">
              {recentlyAdded.map((item) => (
                <button key={item.id ?? item.slug} type="button" onClick={() => setBookId(item.id ?? '')}>
                  <img src={item.cover} alt={t('capture.cover_alt', { title: item.title })} />
                  <span>{item.title}</span>
                </button>
              ))}
            </div>
          ) : (
            <p className="capture-empty-note">{t('capture.no_books')}</p>
          )}
        </aside>

        <section className="capture-recents" aria-label={t('capture.aria_recents')}>
          <header>
            <strong>{t('capture.recent_captures')}</strong>
            <span>{recentLoading ? '—' : t('capture.entries', { n: recentFragments.length })}</span>
          </header>
          <div className="capture-recent-cards">
            {recentFragments.slice(0, 3).map((fragment) => {
              const book = fragment.book_id ? bookById.get(fragment.book_id) : undefined
              return (
                <button
                  key={fragment.id}
                  type="button"
                  className="capture-recent-card"
                  onClick={() => setDetail(fragment)}
                >
                  <time>{formatCaptureDate(fragment.created_at)}</time>
                  <strong>
                    {fragment.title ?? truncate(fragmentDisplayText(fragment))}
                  </strong>
                  <span>{(book?.title ?? t('capture.independent')).toUpperCase()}</span>
                </button>
              )
            })}
          </div>
        </section>
      </main>

      {detailRecord && (
        <FragmentDetail fragment={detailRecord} onClose={() => setDetail(null)} />
      )}
    </div>
  )
}
