import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { booksApi, coversApi, type ApiBookStatus } from '../../lib/api';
import { useI18n } from '../../lib/i18n';
import { useTheme } from '../../lib/theme';
import { virtualCover } from '../../lib/virtualCover';

const STATUSES: Array<{ value: ApiBookStatus; key: string }> = [
  { value: 'want_to_read', key: 'book.status_want' },
  { value: 'reading', key: 'book.status_reading' },
  { value: 'finished', key: 'book.status_finished' },
];

const LOOKUP_DELAY = 700;

// 虚拟封面可选色盘：浅色纸面、暖色、粉紫、蓝绿与深色，外加原生取色器的完整色彩盘。
const COVER_COLORS = [
  '#F5EFE5', '#FFFFFF', '#D8C3AD', '#BFA48F', '#C68B59', '#F0DC84',
  '#E6A15C', '#D98A94', '#F4B4CF', '#A8556A', '#793F4D', '#595082',
  '#9692AC', '#B4A0D0', '#2E4C8C', '#5E8CA8', '#B4CCD2', '#74ABA0',
  '#41644A', '#B1CD5B', '#E3E8EC', '#7A675F', '#1F2A44', '#141414',
];

/** 把虚拟封面的 SVG data URI 栅格化成 PNG，便于走现有封面上传接口持久化。 */
function rasterizeCover(dataUrl: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 720;
      canvas.height = 1000;
      const context = canvas.getContext('2d');
      if (!context) {
        reject(new Error('canvas unavailable'));
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/png'));
    };
    image.onerror = () => reject(new Error('could not rasterize cover'));
    image.src = dataUrl;
  });
}

export default function AddBookOverlay({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => void;
}) {
  const { t } = useI18n();
  const { palette } = useTheme();
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [isbn, setIsbn] = useState('');
  const [status, setStatus] = useState<ApiBookStatus>('want_to_read');
  const [statusOpen, setStatusOpen] = useState(false);
  const [description, setDescription] = useState('');

  const [coverUrl, setCoverUrl] = useState('');
  const [coverUpload, setCoverUpload] = useState('');
  const [coverMode, setCoverMode] = useState<'none' | 'virtual'>('none');
  const [coverColor, setCoverColor] = useState<string | null>(null);
  const [titleColor, setTitleColor] = useState<string | null>(null);
  const [coverNoticeOpen, setCoverNoticeOpen] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupOpen, setLookupOpen] = useState(false);
  const [lookupAuthor, setLookupAuthor] = useState('');
  const [lookupDescription, setLookupDescription] = useState('');

  const authorRef = useRef(author);
  const descriptionRef = useRef(description);
  const autoAuthorRef = useRef<string | null>(null);
  const autoDescriptionRef = useRef<string | null>(null);
  const promptedTitleRef = useRef('');
  const autoCoverTitleRef = useRef('');
  const autoCoverUrlRef = useRef('');
  const coverStateRef = useRef({ url: '', upload: '', mode: 'none' as 'none' | 'virtual' });
  const fileRef = useRef<HTMLInputElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    authorRef.current = author;
  }, [author]);

  useEffect(() => {
    descriptionRef.current = description;
  }, [description]);

  useEffect(() => {
    coverStateRef.current = { url: coverUrl, upload: coverUpload, mode: coverMode };
  }, [coverUrl, coverUpload, coverMode]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (coverNoticeOpen) {
        setCoverNoticeOpen(false);
        return;
      }
      if (statusOpen) {
        setStatusOpen(false);
        return;
      }
      if (lookupOpen) {
        setLookupOpen(false);
        return;
      }
      onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [coverNoticeOpen, onClose, lookupOpen, statusOpen]);

  useEffect(() => {
    if (!statusOpen) return;
    const onDown = (event: MouseEvent) => {
      if (statusRef.current && !statusRef.current.contains(event.target as Node)) {
        setStatusOpen(false);
      }
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [statusOpen]);

  // 书名输入停顿后按名查询作者/简介；只填充空字段或上一次自动填充的值。
  useEffect(() => {
    const query = title.trim();
    if (query.length < 2) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setLookupLoading(true);
      booksApi
        .lookup(query)
        .then((found) => {
          if (cancelled) return;
          const currentAuthor = authorRef.current;
          if (
            found.author &&
            (!currentAuthor.trim() || currentAuthor === autoAuthorRef.current)
          ) {
            autoAuthorRef.current = found.author;
            setAuthor(found.author);
          } else if (
            !found.author &&
            autoAuthorRef.current !== null &&
            currentAuthor === autoAuthorRef.current
          ) {
            // 新书名查不到作者：清掉上一个书名自动填入的作者。
            autoAuthorRef.current = null;
            setAuthor('');
          }
          const currentDescription = descriptionRef.current;
          if (
            found.description &&
            (!currentDescription.trim() || currentDescription === autoDescriptionRef.current)
          ) {
            autoDescriptionRef.current = found.description;
            setDescription(found.description);
          } else if (
            !found.description &&
            autoDescriptionRef.current !== null &&
            currentDescription === autoDescriptionRef.current
          ) {
            autoDescriptionRef.current = null;
            setDescription('');
          }
          setLookupLoading(false);
        })
        .catch(() => {
          if (cancelled) return;
          setLookupLoading(false);
          // 新书名查不到信息：清空上一个书名自动填入的作者与简介，再弹手动补全框。
          const hadAutoAuthor = autoAuthorRef.current !== null;
          const hadAutoDescription = autoDescriptionRef.current !== null;
          if (hadAutoAuthor) {
            autoAuthorRef.current = null;
            setAuthor('');
          }
          if (hadAutoDescription) {
            autoDescriptionRef.current = null;
            setDescription('');
          }
          if (promptedTitleRef.current === query) return;
          promptedTitleRef.current = query;
          setLookupAuthor(hadAutoAuthor ? '' : authorRef.current);
          setLookupDescription(hadAutoDescription ? '' : descriptionRef.current);
          setLookupOpen(true);
        });
    }, LOOKUP_DELAY);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      setLookupLoading(false);
    };
  }, [title]);

  const showCoverFallback = useCallback(() => {
    setCoverMode('virtual');
    setCoverUrl('');
    setCoverUpload('');
    setCoverColor(null);
    setTitleColor(null);
    setError('');
    setCoverNoticeOpen(true);
  }, []);

  // 书名输入停顿后自动尝试抓取封面；抓取失败时提示并切到默认封面。
  useEffect(() => {
    const query = title.trim();
    if (query.length < 2) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      if (autoCoverTitleRef.current === query) return;
      const current = coverStateRef.current;
      const autoUrl = autoCoverUrlRef.current;
      const hasUserCover =
        current.mode !== 'none' ||
        Boolean(current.upload) ||
        (Boolean(current.url) && current.url !== autoUrl);
      autoCoverTitleRef.current = query;
      if (hasUserCover) return;
      setFetching(true);
      coversApi
        .fetch({ title: query, author: authorRef.current.trim() || undefined })
        .then(({ url }) => {
          if (cancelled) return;
          autoCoverUrlRef.current = url;
          setCoverUrl(url);
          setCoverUpload('');
          setCoverMode('none');
          setCoverColor(null);
          setTitleColor(null);
        })
        .catch(() => {
          if (cancelled) return;
          showCoverFallback();
        })
        .finally(() => {
          if (!cancelled) setFetching(false);
        });
    }, LOOKUP_DELAY);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      setFetching(false);
    };
  }, [title, showCoverFallback]);

  const hasCustomColors = coverColor !== null || titleColor !== null;
  const virtualPreview = useMemo(
    () =>
      coverMode === 'virtual'
        ? virtualCover(title.trim() || 'Untitled', palette, author, 0, undefined, {
            bg: coverColor,
            ink: titleColor,
          })
        : '',
    [coverMode, title, palette, author, coverColor, titleColor],
  );
  const previewSrc = coverUrl || virtualPreview;

  const onFetchCover = async () => {
    const code = isbn.replace(/[\s-]/g, '');
    const titleText = title.trim();
    if (!code && !titleText) {
      setError(t('addbook.err_fetch_input'));
      return;
    }
    setFetching(true);
    setError('');
    try {
      const { url } = await coversApi.fetch({
        isbn: code || undefined,
        title: titleText || undefined,
        author: author.trim() || undefined,
      });
      autoCoverUrlRef.current = '';
      setCoverUrl(url);
      setCoverUpload('');
      setCoverMode('none');
      setCoverColor(null);
      setTitleColor(null);
    } catch {
      showCoverFallback();
    } finally {
      setFetching(false);
    }
  };

  const useDefaultCover = () => {
    autoCoverUrlRef.current = '';
    setCoverMode((mode) => (mode === 'virtual' ? 'none' : 'virtual'));
    setCoverUrl('');
    setCoverUpload('');
    setCoverColor(null);
    setTitleColor(null);
    setError('');
  };

  const onPickFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError(t('addbook.err_file'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      autoCoverUrlRef.current = '';
      setCoverUrl(result);
      setCoverUpload(result);
      setCoverMode('none');
      setCoverColor(null);
      setTitleColor(null);
      setError('');
    };
    reader.onerror = () => setError(t('addbook.err_upload'));
    reader.readAsDataURL(file);
  };

  const clearCover = () => {
    autoCoverUrlRef.current = '';
    setCoverUrl('');
    setCoverUpload('');
    setCoverMode('none');
    setCoverColor(null);
    setTitleColor(null);
  };

  const applyLookupDetails = () => {
    if (lookupAuthor.trim()) {
      autoAuthorRef.current = null;
      setAuthor(lookupAuthor.trim());
    }
    if (lookupDescription.trim()) {
      autoDescriptionRef.current = null;
      setDescription(lookupDescription.trim());
    }
    setLookupOpen(false);
  };

  // 单行输入框里按回车不提交表单，避免填书名时误触；多行简介保持换行，提交只走按钮。
  const onFormKeyDown = (event: ReactKeyboardEvent<HTMLFormElement>) => {
    if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
    if (event.target instanceof HTMLTextAreaElement) return;
    if (event.target instanceof HTMLButtonElement) return;
    event.preventDefault();
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) {
      setError(t('addbook.err_title'));
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      let finalCover: string | null = null;
      if (coverUpload) {
        try {
          finalCover = (await coversApi.upload(coverUpload)).url;
        } catch {
          setError(t('addbook.err_upload'));
          setSubmitting(false);
          return;
        }
      } else if (coverMode === 'virtual') {
        // 使用默认封面：选了颜色就持久化为封面图；随机的保持为空，由书架按主题生成。
        if (hasCustomColors) {
          try {
            finalCover = (await coversApi.upload(await rasterizeCover(virtualPreview))).url;
          } catch {
            finalCover = null;
          }
        }
      } else if (coverUrl) {
        finalCover = coverUrl;
      } else {
        // 用户没选封面：仍按 ISBN → 书名尝试抓取，失败则回退虚拟封面。
        const code = isbn.replace(/[\s-]/g, '');
        try {
          finalCover = (
            await coversApi.fetch({
              isbn: code || undefined,
              title: title.trim() || undefined,
              author: author.trim() || undefined,
            })
          ).url;
        } catch {
          finalCover = null;
        }
      }
      await booksApi.create({
        title: title.trim(),
        author: author.trim() || null,
        isbn: isbn.replace(/[\s-]/g, '') || null,
        status,
        description: description.trim() || null,
        cover_url: finalCover,
      });
      onCreated();
    } catch {
      setError(t('addbook.err_submit'));
      setSubmitting(false);
    }
  };

  return (
    <div
      className="addbook-overlay"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="addbook-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="addbook-title"
      >
        <header className="addbook-header">
          <div>
            <p className="addbook-kicker">{t('addbook.kicker')}</p>
            <h2 id="addbook-title">{t('addbook.title')}</h2>
          </div>
          <button className="detail-close" type="button" aria-label={t('addbook.cancel')} onClick={onClose}>
            ×
          </button>
        </header>

        <form className="addbook-grid" onSubmit={onSubmit} onKeyDown={onFormKeyDown}>
          <figure className="addbook-cover-col">
            <div className="addbook-cover-frame">
              {previewSrc ? (
                <img src={previewSrc} alt={t('addbook.cover')} />
              ) : (
                <span className="addbook-cover-empty">{t('addbook.cover')}</span>
              )}
            </div>
            <div className="addbook-cover-actions">
              <button type="button" className="quiet-action" onClick={onFetchCover} disabled={fetching}>
                {fetching ? t('addbook.fetching') : t('addbook.fetch')}
              </button>
              <button
                type="button"
                className={`quiet-action${coverMode === 'virtual' ? ' is-active' : ''}`}
                onClick={useDefaultCover}
              >
                {t('addbook.use_default')}
              </button>
              <button type="button" className="quiet-action" onClick={() => fileRef.current?.click()}>
                {t('addbook.upload')}
              </button>
              {previewSrc && (
                <button type="button" className="quiet-action" onClick={clearCover}>
                  {t('addbook.clear')}
                </button>
              )}
            </div>
            {coverMode === 'virtual' && (
              <div className="addbook-palette">
                <button
                  type="button"
                  className={`addbook-swatch-random${coverColor === null && titleColor === null ? ' is-active' : ''}`}
                  aria-pressed={coverColor === null && titleColor === null}
                  onClick={() => {
                    setCoverColor(null);
                    setTitleColor(null);
                  }}
                >
                  {t('addbook.default_random')}
                </button>
                <div className="addbook-palette-group">
                  <span className="addbook-palette-label">{t('addbook.cover_colors')}</span>
                  <div
                    className="addbook-swatches"
                    role="group"
                    aria-label={t('addbook.cover_colors')}
                  >
                    {COVER_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        className="addbook-swatch"
                        style={{ background: color }}
                        aria-label={t('addbook.swatch_aria', { n: color.toUpperCase() })}
                        aria-pressed={coverColor === color}
                        onClick={() => setCoverColor(color)}
                      />
                    ))}
                    <label className="addbook-swatch addbook-swatch-custom" title={t('addbook.custom_color')}>
                      <input
                        type="color"
                        value={coverColor ?? palette.papers[0].paper}
                        aria-label={t('addbook.cover_custom_aria')}
                        onChange={(event) => setCoverColor(event.target.value)}
                      />
                      <span aria-hidden="true">+</span>
                    </label>
                  </div>
                </div>
                <div className="addbook-palette-group">
                  <span className="addbook-palette-label">{t('addbook.title_colors')}</span>
                  <div
                    className="addbook-swatches"
                    role="group"
                    aria-label={t('addbook.title_colors')}
                  >
                    {COVER_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        className="addbook-swatch"
                        style={{ background: color }}
                        aria-label={t('addbook.swatch_aria', { n: color.toUpperCase() })}
                        aria-pressed={titleColor === color}
                        onClick={() => setTitleColor(color)}
                      />
                    ))}
                    <label className="addbook-swatch addbook-swatch-custom" title={t('addbook.custom_color')}>
                      <input
                        type="color"
                        value={titleColor ?? palette.papers[0].ink}
                        aria-label={t('addbook.title_custom_aria')}
                        onChange={(event) => setTitleColor(event.target.value)}
                      />
                      <span aria-hidden="true">+</span>
                    </label>
                  </div>
                </div>
              </div>
            )}
            <input
              ref={fileRef}
              className="addbook-file"
              type="file"
              accept="image/*"
              onChange={(event) => onPickFile(event.target.files?.[0])}
            />
            {!previewSrc && <p className="addbook-hint">{t('addbook.no_cover')}</p>}
          </figure>

          <div className="addbook-form-col">
            <label className="addbook-field">
              <span className="addbook-label">
                {t('addbook.title_field')} *
                {lookupLoading && <em className="addbook-looking">{t('addbook.lookup_loading')}</em>}
              </span>
              <input
                className="addbook-input"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder={t('addbook.title_ph')}
              />
              <small className="addbook-field-hint">{t('addbook.title_hint')}</small>
            </label>

            <label className="addbook-field">
              <span className="addbook-label">{t('addbook.author')}</span>
              <input
                className="addbook-input"
                value={author}
                onChange={(event) => {
                  autoAuthorRef.current = null;
                  setAuthor(event.target.value);
                }}
                placeholder={t('addbook.author_ph')}
              />
            </label>

            <div className="addbook-row">
              <label className="addbook-field addbook-field-grow">
                <span className="addbook-label">{t('addbook.isbn')}</span>
                <input
                  className="addbook-input"
                  value={isbn}
                  onChange={(event) => setIsbn(event.target.value)}
                  placeholder={t('addbook.isbn_ph')}
                />
                <small className="addbook-field-hint">{t('addbook.isbn_hint')}</small>
              </label>
              <div className="addbook-field addbook-select" ref={statusRef}>
                <span className="addbook-label">{t('addbook.status')}</span>
                <button
                  type="button"
                  className="addbook-input addbook-select-trigger"
                  aria-haspopup="listbox"
                  aria-expanded={statusOpen}
                  aria-label={t('addbook.status')}
                  onClick={() => setStatusOpen((open) => !open)}
                >
                  <span>{t(STATUSES.find((option) => option.value === status)?.key ?? '')}</span>
                  <span className="addbook-select-caret" aria-hidden="true" />
                </button>
                {statusOpen && (
                  <ul className="addbook-select-menu" role="listbox" aria-label={t('addbook.status')}>
                    {STATUSES.map((option) => (
                      <li key={option.value}>
                        <button
                          type="button"
                          role="option"
                          aria-selected={option.value === status}
                          className={option.value === status ? 'is-active' : ''}
                          onClick={() => {
                            setStatus(option.value);
                            setStatusOpen(false);
                          }}
                        >
                          {t(option.key)}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <label className="addbook-field">
              <span className="addbook-label">{t('addbook.description')}</span>
              <textarea
                className="addbook-input addbook-textarea"
                rows={3}
                value={description}
                onChange={(event) => {
                  autoDescriptionRef.current = null;
                  setDescription(event.target.value);
                }}
                placeholder={t('addbook.description_ph')}
              />
            </label>

            {error && <p className="addbook-error" role="alert">{error}</p>}

            <footer className="addbook-footer">
              <button type="button" className="quiet-action" onClick={onClose}>
                {t('addbook.cancel')}
              </button>
              <button type="submit" className="addbook-submit" disabled={submitting}>
                {submitting ? t('addbook.submitting') : t('addbook.submit')}
              </button>
            </footer>
          </div>
        </form>

        {lookupOpen && (
          <div className="addbook-lookup" role="presentation">
            <div
              className="addbook-lookup-card"
              role="dialog"
              aria-modal="true"
              aria-labelledby="addbook-lookup-title"
            >
              <p className="addbook-kicker">{t('addbook.lookup_kicker')}</p>
              <h3 id="addbook-lookup-title">{t('addbook.lookup_title')}</h3>
              <p className="addbook-lookup-msg">{t('addbook.lookup_msg')}</p>
              <label className="addbook-field">
                <span className="addbook-label">{t('addbook.author')}</span>
                <input
                  className="addbook-input"
                  value={lookupAuthor}
                  onChange={(event) => setLookupAuthor(event.target.value)}
                  placeholder={t('addbook.author_ph')}
                />
              </label>
              <label className="addbook-field">
                <span className="addbook-label">{t('addbook.description')}</span>
                <textarea
                  className="addbook-input addbook-textarea"
                  rows={3}
                  value={lookupDescription}
                  onChange={(event) => setLookupDescription(event.target.value)}
                  placeholder={t('addbook.description_ph')}
                />
              </label>
              <div className="addbook-lookup-actions">
                <button type="button" className="quiet-action" onClick={() => setLookupOpen(false)}>
                  {t('addbook.lookup_later')}
                </button>
                <button type="button" className="addbook-submit" onClick={applyLookupDetails}>
                  {t('addbook.lookup_save')}
                </button>
              </div>
            </div>
          </div>
        )}

        {coverNoticeOpen && (
          <div className="addbook-lookup" role="presentation">
            <div
              className="addbook-lookup-card"
              role="dialog"
              aria-modal="true"
              aria-labelledby="addbook-cover-notice-title"
            >
              <p className="addbook-kicker">{t('addbook.cover_missing_kicker')}</p>
              <h3 id="addbook-cover-notice-title">{t('addbook.cover_missing_title')}</h3>
              <p className="addbook-lookup-msg">{t('addbook.cover_missing_msg')}</p>
              <div className="addbook-lookup-actions">
                <button
                  type="button"
                  className="addbook-submit"
                  onClick={() => setCoverNoticeOpen(false)}
                >
                  {t('addbook.cover_missing_ok')}
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
