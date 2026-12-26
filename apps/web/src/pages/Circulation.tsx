import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent, type PointerEvent, type WheelEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import ArchiveFragmentDetail from '../components/archive/ArchiveFragmentDetail';
import MarginNav from '../components/MarginNav';
import ReflectiveCard from '../components/ReflectiveCard/TypedReflectiveCard';
import { previewFragments } from '../data/fragments';
import type { FragmentRecord } from '../data/fragments';
import type { ShelfDisplayBook } from '../data/shelfDisplay';
import { connectionsApi, deckApi, fragmentsApi, type ApiConnection } from '../lib/api';
import { useAuth } from '../lib/auth';
import { toCaptureRecord } from '../lib/fragments';
import { useI18n } from '../lib/i18n';
import { useLibraryBooks } from '../lib/library';
import { useTheme } from '../lib/theme';

const PAPER_INDEX: Record<FragmentRecord['variant'], number> = {
  hero: 0,
  fold: 1,
  strip: 2,
  index: 3,
  wide: 4,
};

const RELATIONS: Array<[string, string]> = [
  ['related', 'circulation.rel_related'],
  ['extends', 'circulation.rel_extends'],
  ['contrast', 'circulation.rel_contrast'],
  ['cause', 'circulation.rel_cause'],
];

// 与 CSS 网格一致的几何常量，用于在 3D 平面内计算连线端点。
const COLS = 9;
const CARD_W = 220;
const CARD_H = 324;
const GAP = 24;
const PLANE_PAD = 58;

type Mode = 'browse' | 'connect';

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

// 近似复现 .circulation-matrix 的 CSS 3D 投影，用于把指定卡片平移到视口中央。
function projectPlane(x: number, y: number) {
  const scale = 1.12;
  const rz = (-10 * Math.PI) / 180;
  const rx = (31 * Math.PI) / 180;
  const sx = x * scale;
  const sy = y * scale;
  const x1 = sx * Math.cos(rz) - sy * Math.sin(rz);
  const y1 = sx * Math.sin(rz) + sy * Math.cos(rz);
  const y2 = y1 * Math.cos(rx);
  const z2 = y1 * Math.sin(rx);
  const perspective = 1300 / (1300 - z2);
  return { x: x1 * perspective, y: y2 * perspective };
}

export default function Circulation() {
  const { status } = useAuth();
  const { t } = useI18n();
  const { palette } = useTheme();
  const { books } = useLibraryBooks();
  const [searchParams, setSearchParams] = useSearchParams();

  const [mode, setMode] = useState<Mode>('browse');
  const [selected, setSelected] = useState<FragmentRecord | null>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [zooms, setZooms] = useState<number[]>([]);
  const [deckFragments, setDeckFragments] = useState<FragmentRecord[] | null>(null);
  const [deckConnections, setDeckConnections] = useState<ApiConnection[]>([]);
  const [loading, setLoading] = useState(status === 'loading');
  const [error, setError] = useState<string | null>(null);
  const [deckVersion, setDeckVersion] = useState(0);

  const [source, setSource] = useState<string | null>(null);
  const [targets, setTargets] = useState<string[]>([]);
  const [relation, setRelation] = useState('related');
  const [explanation, setExplanation] = useState('');
  const [saving, setSaving] = useState(false);
  const [connMsg, setConnMsg] = useState<{ text: string; kind: 'ok' | 'error' } | null>(null);

  const drag = useRef<{ pointerId: number; startX: number; startY: number; originX: number; originY: number; moved: boolean; active: boolean } | null>(null);

  const focusParam = searchParams.get('focus') ?? searchParams.get('seed');
  const threadParam = searchParams.get('thread_id');
  const bookParam = searchParams.get('book_id');

  const bookById = useMemo(() => {
    const map = new Map<string, ShelfDisplayBook>();
    for (const book of books) {
      if (book.id) map.set(book.id, book);
    }
    return map;
  }, [books]);

  useEffect(() => {
    document.title = `${t('circulation.title')} — MARGIN / DECK`;
  }, [t]);

  useEffect(() => {
    if (!connMsg) return;
    const timer = window.setTimeout(() => setConnMsg(null), 4000);
    return () => window.clearTimeout(timer);
  }, [connMsg]);

  useEffect(() => {
    if (status !== 'authenticated') {
      setDeckFragments(null);
      setDeckConnections([]);
      setLoading(status === 'loading');
      setError(null);
      return;
    }
    const scope = threadParam ? 'thread' : bookParam ? 'book' : 'all';
    let active = true;
    setLoading(true);
    setError(null);
    deckApi
      .get({
        scope,
        book_id: !threadParam && bookParam ? bookParam : undefined,
        thread_id: threadParam ?? undefined,
        limit: 100,
      })
      .then((deck) => {
        if (!active) return;
        const records = deck.fragments.map((fragment, index) =>
          toCaptureRecord(
            fragment,
            fragment.book_id ? bookById.get(fragment.book_id) : undefined,
            {
              index,
              independentLabel: t('common.independent_thought'),
              authorLabel: t('common.your_archive'),
            },
          ),
        );
        setDeckFragments(records);
        setDeckConnections(deck.connections);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setDeckFragments(null);
        setDeckConnections([]);
        setError(err instanceof Error ? err.message : t('circulation.error_load'));
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [status, bookById, t, threadParam, bookParam, deckVersion]);

  // 新用户（或未登录）牌组为空时，用示例卡片铺满版面，让人看到这一页怎么玩。
  const demoDeck =
    status !== 'authenticated' ||
    (status === 'authenticated' && !loading && !error && !threadParam && !bookParam && (deckFragments?.length ?? 0) === 0);
  const records = demoDeck ? previewFragments : deckFragments ?? [];
  const tickets = useMemo(() => records.map((fragment, index) => ({ fragment, index })), [records]);

  const idIndex = useMemo(() => {
    const map = new Map<string, number>();
    records.forEach((record, index) => map.set(record.id, index));
    return map;
  }, [records]);

  const linkedIds = useMemo(() => {
    const set = new Set<string>();
    for (const connection of deckConnections) {
      set.add(connection.from_fragment_id);
      set.add(connection.to_fragment_id);
    }
    return set;
  }, [deckConnections]);

  const existingPairs = useMemo(() => {
    const set = new Set<string>();
    for (const connection of deckConnections) {
      set.add(`${connection.from_fragment_id}|${connection.to_fragment_id}`);
      set.add(`${connection.to_fragment_id}|${connection.from_fragment_id}`);
    }
    return set;
  }, [deckConnections]);

  // 悬停某张卡：找出与它直接相连的其它卡，用于「浮现连线 + 抬升相连卡 + 压暗其余」。
  const hoveredFragment = hoverIndex !== null ? tickets[hoverIndex]?.fragment ?? null : null;

  const hoveredLinks = useMemo(() => {
    if (!hoveredFragment) return [];
    return deckConnections.filter(
      (connection) =>
        connection.from_fragment_id === hoveredFragment.id ||
        connection.to_fragment_id === hoveredFragment.id,
    );
  }, [hoveredFragment, deckConnections]);

  const rows = Math.max(5, Math.ceil(records.length / COLS));
  const planeW = COLS * CARD_W + (COLS - 1) * GAP;
  const planeH = rows * CARD_H + (rows - 1) * GAP;
  const maxPanX = Math.max(700, (planeW + PLANE_PAD * 2) * 0.55);
  const maxPanY = Math.max(340, (planeH + PLANE_PAD * 2) * 0.4);
  const centerOf = (index: number) => ({
    x: (index % COLS) * (CARD_W + GAP) + CARD_W / 2,
    y: Math.floor(index / COLS) * (CARD_H + GAP) + CARD_H / 2,
  });

  const recordCount = records.length;
  const panToIndex = useCallback(
    (index: number) => {
      const rowCount = Math.max(5, Math.ceil(recordCount / COLS));
      const gridW = COLS * CARD_W + (COLS - 1) * GAP;
      const gridH = rowCount * CARD_H + (rowCount - 1) * GAP;
      const totalW = gridW + PLANE_PAD * 2;
      const totalH = gridH + PLANE_PAD * 2;
      const cx = PLANE_PAD + (index % COLS) * (CARD_W + GAP) + CARD_W / 2 - totalW / 2;
      const cy = PLANE_PAD + Math.floor(index / COLS) * (CARD_H + GAP) + CARD_H / 2 - totalH / 2;
      const projected = projectPlane(cx, cy);
      const boundX = Math.max(700, totalW * 0.55);
      const boundY = Math.max(340, totalH * 0.4);
      setPan({
        x: clamp(-projected.x, -boundX, boundX),
        y: clamp(-projected.y - totalH * 0.05, -boundY, boundY),
      });
    },
    [recordCount],
  );

  const focusIndex = focusParam ? idIndex.get(focusParam) : undefined;

  useEffect(() => {
    if (focusIndex === undefined) return;
    panToIndex(focusIndex);
  }, [focusIndex, panToIndex]);

  const updateParams = (mutate: (next: URLSearchParams) => void) => {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        mutate(next);
        return next;
      },
      { replace: true },
    );
  };

  const changeBook = (nextBookId: string) => {
    updateParams((params) => {
      params.delete('thread_id');
      if (nextBookId) params.set('book_id', nextBookId);
      else params.delete('book_id');
    });
  };

  // 需要绘制的连线：连线模式下始终显示源卡的线 + 指向悬停卡的预览虚线；否则仅在悬停有连线的卡时显示。
  const threads = useMemo(() => {
    const list: Array<{ key: string; from: string; to: string; preview?: boolean }> = [];
    const seen = new Set<string>();
    const push = (from: string, to: string, preview = false) => {
      // 只画两端都在当前卡片池里的线，避免「压暗了所有卡却看不到线」。
      if (!idIndex.has(from) || !idIndex.has(to)) return;
      const key = `${from}->${to}${preview ? ':preview' : ''}`;
      if (seen.has(key)) return;
      seen.add(key);
      list.push({ key, from, to, preview });
    };
    if (mode === 'connect' && source) {
      for (const connection of deckConnections) {
        if (connection.from_fragment_id === source || connection.to_fragment_id === source) {
          push(connection.from_fragment_id, connection.to_fragment_id);
        }
      }
      if (hoveredFragment && hoveredFragment.id !== source) {
        push(source, hoveredFragment.id, true);
      }
      return list;
    }
    if (hoveredFragment) {
      for (const connection of hoveredLinks) {
        push(connection.from_fragment_id, connection.to_fragment_id);
      }
    }
    return list;
  }, [mode, source, deckConnections, hoveredFragment, hoveredLinks, idIndex]);

  // 线的「焦点」：连线模式下是已选源卡，否则是当前悬停的卡。
  const focusId = mode === 'connect' && source ? source : hoveredFragment?.id ?? null;

  // 与可见连线相连、且不是焦点的卡片 → 浮起；其余 → 压暗。始终与画出来的线保持一一对应。
  const threadedIds = useMemo(() => {
    const set = new Set<string>();
    for (const thread of threads) {
      if (thread.from !== focusId) set.add(thread.from);
      if (thread.to !== focusId) set.add(thread.to);
    }
    return set;
  }, [threads, focusId]);

  const hasThreads = threads.length > 0 && focusId !== null;

  const sourceRecord = source ? records.find((record) => record.id === source) ?? null : null;

  useEffect(() => {
    setZooms(Array.from({ length: records.length }, () => 1));
  }, [records.length]);

  const clearSelection = useCallback(() => {
    setSource(null);
    setTargets([]);
    setExplanation('');
    setRelation('related');
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (selected) {
        setSelected(null);
        return;
      }
      if (mode !== 'connect') return;
      if (source !== null || targets.length > 0) clearSelection();
      else setMode('browse');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selected, mode, source, targets.length, clearSelection]);

  const toggleSelect = (id: string) => {
    setConnMsg(null);
    if (source === null) {
      setSource(id);
      return;
    }
    if (id === source) {
      clearSelection();
      return;
    }
    if (existingPairs.has(`${source}|${id}`)) {
      setConnMsg({ text: t('circulation.already_linked'), kind: 'error' });
      return;
    }
    setTargets((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  };

  const confirmConnect = async () => {
    if (saving || !source || targets.length === 0) return;
    if (status !== 'authenticated' || demoDeck) {
      setConnMsg({ text: t('circulation.signin_connect'), kind: 'error' });
      return;
    }
    setSaving(true);
    setConnMsg(null);
    const results = await Promise.allSettled(
      targets.map((to) =>
        connectionsApi.create({
          from_fragment_id: source,
          to_fragment_id: to,
          relation_type: relation,
          explanation: explanation.trim() || null,
          origin: 'manual',
          status: 'confirmed',
        }),
      ),
    );
    const created = results.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []));
    const failed = results.length - created.length;
    if (created.length) setDeckConnections((current) => [...current, ...created]);
    if (failed === 0) {
      setConnMsg({ text: t('circulation.conn_saved'), kind: 'ok' });
    } else if (created.length) {
      setConnMsg({ text: t('circulation.conn_partial', { ok: created.length, failed }), kind: 'error' });
    } else {
      setConnMsg({ text: t('circulation.conn_error'), kind: 'error' });
    }
    setSaving(false);
    if (created.length > 0) clearSelection();
  };

  const beginDrag = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0) return;
    const target = event.target as HTMLElement;
    // 点在卡片 / 工具栏上不平移；同时清掉可能残留的拖动状态，保证点击能正常触发。
    if (target.closest('.matrix-ticket-shell, .circ-toolbar, .circ-connectbar, .circ-toast, .circ-empty, .archive-detail-overlay, .fragment-detail-overlay')) {
      drag.current = null;
      return;
    }
    drag.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, originX: pan.x, originY: pan.y, moved: false, active: true };
  };

  const moveDrag = (event: PointerEvent<HTMLElement>) => {
    const active = drag.current;
    if (!active || !active.active || active.pointerId !== event.pointerId) return;
    // 按键已松开（可能在元素外松开导致 pointerup 没收到）：立即结束平移。
    if (event.buttons === 0) { active.active = false; return; }
    const dx = event.clientX - active.startX;
    const dy = event.clientY - active.startY;
    if (Math.abs(dx) + Math.abs(dy) > 5) active.moved = true;
    setPan({ x: clamp(active.originX + dx, -maxPanX, maxPanX), y: clamp(active.originY + dy, -maxPanY, maxPanY) });
  };

  const endDrag = (event: PointerEvent<HTMLElement>) => {
    const active = drag.current;
    if (!active || active.pointerId !== event.pointerId) return;
    active.active = false;
    // 保留 moved 一拍用于抑制拖拽后的误触 click，随后复位。
    window.setTimeout(() => { if (drag.current === active) active.moved = false; }, 0);
  };

  const suppressDragClick = (event: ReactMouseEvent<HTMLElement>) => {
    if (drag.current?.moved) {
      event.preventDefault();
      event.stopPropagation();
      drag.current.moved = false;
    }
  };

  const zoomTicket = (index: number, event: WheelEvent<HTMLElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setZooms((current) => current.map((zoom, i) => i === index ? clamp(zoom + (event.deltaY < 0 ? 0.12 : -0.12), 1, 1.8) : zoom));
  };

  const onTicketClick = (fragment: FragmentRecord) => {
    if (mode === 'connect') {
      toggleSelect(fragment.id);
    } else {
      setSelected(fragment);
    }
  };

  const connectStep = source === null ? 1 : targets.length === 0 ? 2 : 3;
  const connectStepKey =
    connectStep === 1
      ? 'circulation.guide_step_1'
      : connectStep === 2
        ? 'circulation.guide_step_2'
        : 'circulation.guide_step_3';

  const enterConnect = () => {
    if (demoDeck) return;
    setMode('connect');
    setSelected(null);
    if (source === null && focusIndex !== undefined) {
      const focused = records[focusIndex];
      if (focused) setSource(focused.id);
    }
  };

  const deleteSelectedFragment = async () => {
    if (!selected) return;
    await fragmentsApi.remove(selected.id);
    setDeckFragments((current) =>
      current ? current.filter((fragment) => fragment.id !== selected.id) : current,
    );
    setDeckConnections((current) =>
      current.filter(
        (connection) =>
          connection.from_fragment_id !== selected.id && connection.to_fragment_id !== selected.id,
      ),
    );
    setSelected(null);
  };

  return (
    <div className="spec-page circulation-matrix-page">
      <MarginNav />
      <main
        className="circulation-matrix-main"
        onPointerDown={beginDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onClickCapture={suppressDragClick}
      >
        {loading && (
          <p className="circ-status" role="status">
            {t('circulation.loading')}
          </p>
        )}
        {error && (
          <div className="circ-status is-error" role="alert">
            <span>{error}</span>
            <button type="button" className="circ-status-retry" onClick={() => setDeckVersion((v) => v + 1)}>
              {t('circulation.retry')}
            </button>
          </div>
        )}

        <div className="circ-toolbar">
          <div className="circ-toolbar-modes" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'browse'}
              className={mode === 'browse' ? 'is-active' : ''}
              onClick={() => { setMode('browse'); clearSelection(); }}
            >
              {t('circulation.mode_browse')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'connect'}
              className={mode === 'connect' ? 'is-active' : ''}
              disabled={status !== 'authenticated' || demoDeck}
              onClick={enterConnect}
            >
              {t('circulation.mode_connect')}
            </button>
          </div>
          <p className="circ-toolbar-hint">
            {mode === 'connect' ? t('circulation.connect_hint') : t('circulation.browse_hint')}
          </p>
          {status === 'authenticated' && (
            <div className="circ-toolbar-views" role="group" aria-label={t('circulation.view_controls')}>
              {books.some((book) => book.id) && (
                <label className="circ-toolbar-book">
                  <span>{t('circulation.book_filter')}</span>
                  <select
                    className="circ-toolbar-select"
                    value={bookParam ?? ''}
                    onChange={(event) => changeBook(event.target.value)}
                  >
                    <option value="">{t('circulation.all_books')}</option>
                    {books.filter((book) => book.id).map((book) => (
                      <option key={book.id} value={book.id}>{book.title}</option>
                    ))}
                  </select>
                </label>
              )}
              {focusIndex !== undefined && (
                <button
                  type="button"
                  className="circ-toolbar-locate"
                  onClick={() => panToIndex(focusIndex)}
                >
                  {t('circulation.locate_focus')}
                </button>
              )}
            </div>
          )}
          {deckConnections.length > 0 && (
            <span className="circ-toolbar-count">{t('circulation.linked_n', { n: deckConnections.length })}</span>
          )}
        </div>

        {status === 'authenticated' && !loading && !error && records.length === 0 && (
          <div className="circ-empty">
            <h2>{t('circulation.empty_title')}</h2>
            <p>{t('circulation.empty_body')}</p>
            <Link className="library-empty-action" to="/capture">
              {t('circulation.empty_cta')}
            </Link>
          </div>
        )}

        <section
          className="circulation-matrix"
          style={{ transform: `translate(-50%, -45%) translate3d(${pan.x}px, ${pan.y}px, 0) perspective(1300px) rotateX(31deg) rotateZ(-10deg) scale(1.12)` }}
          aria-label={t('circulation.aria')}
        >
          {threads.length > 0 && (
            <svg className="matrix-threads" viewBox={`0 0 ${planeW} ${planeH}`} preserveAspectRatio="none" aria-hidden="true">
              {threads.map(({ key, from, to, preview }) => {
                const fromIndex = idIndex.get(from);
                const toIndex = idIndex.get(to);
                if (fromIndex === undefined || toIndex === undefined) return null;
                const start = centerOf(fromIndex);
                const end = centerOf(toIndex);
                const distance = Math.hypot(end.x - start.x, end.y - start.y);
                const bow = Math.min(110, Math.max(46, distance * 0.12));
                const midX = (start.x + end.x) / 2;
                const midY = (start.y + end.y) / 2 - bow;
                const path = `M ${start.x} ${start.y} Q ${midX} ${midY} ${end.x} ${end.y}`;
                return (
                  <g key={key} className={`thread-group${preview ? ' is-preview' : ''}`}>
                    <path className="thread-glow" d={path} />
                    <path className="thread-line" d={path} />
                    {!preview && <path className="thread-pulse" d={path} />}
                    {!preview && (
                      <>
                        <circle className="thread-dot" cx={start.x} cy={start.y} r="4.5" />
                        <circle className="thread-dot" cx={end.x} cy={end.y} r="4.5" />
                      </>
                    )}
                  </g>
                );
              })}
            </svg>
          )}

          {tickets.map(({ fragment, index }) => {
            const spec = palette.papers[(PAPER_INDEX[fragment.variant] ?? 1) % palette.papers.length];
            const accent = palette.line;
            const dark = spec.dark;
            const row = Math.floor(index / COLS);
            const rowDepth = row * 7;
            const shadowY = 18 + row * 10;
            const shadowBlur = 28 + row * 9;
            const isHovered = hoverIndex === index;
            const isThreaded = hasThreads && fragment.id !== focusId && threadedIds.has(fragment.id);
            const isMuted = hasThreads && fragment.id !== focusId && !isThreaded;
            const lift = isHovered ? '54px' : isThreaded ? '38px' : isMuted ? '-10px' : '0px';
            const grow = isHovered ? '1.05' : isThreaded ? '1.035' : '1';

            const vars = {
              '--ticket-paper': spec.paper,
              '--ticket-ink': spec.ink,
              '--ticket-accent': accent,
              '--ticket-zoom': zooms[index] ?? 1,
              '--ticket-lift': lift,
              '--ticket-grow': grow,
              '--row-depth': `${rowDepth}px`,
              '--row-shadow-y': `${shadowY}px`,
              '--row-shadow-blur': `${shadowBlur}px`,
              '--row-light': String(0.94 + row * 0.015),
            } as CSSProperties;

            const isSource = source === fragment.id;
            const isTarget = targets.includes(fragment.id);
            const isLinked = linkedIds.has(fragment.id);
            const isFocus = focusParam === fragment.id;

            const content = (
              <>
                <small>{t('circulation.receipt', { n: String(index + 1).padStart(2, '0') })}</small>
                <strong>{fragment.book}</strong>
                <em>{fragment.author}</em>
                <span className="matrix-ticket-quote">{fragment.body}</span>
                <span className="matrix-ticket-meta">
                  <b>{fragment.date}</b>
                  <b>{fragment.locator}</b>
                </span>
                {isLinked && <i className="matrix-ticket-linked" aria-hidden="true" />}
              </>
            );

            const classes = [
              'matrix-ticket-shell',
              isHovered ? 'is-reflective' : '',
              isThreaded ? 'is-threaded' : '',
              isMuted ? 'is-thread-muted' : '',
              isSource ? 'is-source' : '',
              isTarget ? 'is-target' : '',
              isFocus ? 'is-focus' : '',
            ].filter(Boolean).join(' ');

            return (
              <button
                key={fragment.id}
                type="button"
                className={classes}
                style={vars}
                aria-label={t('circulation.card_aria', { book: fragment.book })}
                aria-pressed={mode === 'connect' ? isSource || isTarget : undefined}
                onClick={() => onTicketClick(fragment)}
                onPointerEnter={(event) => {
                  if (event.pointerType !== 'touch') setHoverIndex(index);
                }}
                onPointerLeave={() => setHoverIndex(null)}
                onWheelCapture={(event) => zoomTicket(index, event)}
              >
                {mode === 'connect' && (isSource || isTarget) && (
                  <span className={`matrix-ticket-role${isTarget ? ' is-target' : ''}`}>
                    {isSource ? t('circulation.role_source') : t('circulation.role_target')}
                  </span>
                )}
                {hoverIndex === index ? (
                  <ReflectiveCard
                    className="matrix-reflective-card"
                    width={180}
                    height={265}
                    radius={6}
                    theme={dark ? 'dark' : 'light'}
                    tint={spec.paper}
                    metalness={0.76}
                    roughness={0.22}
                    blurStrength={3}
                    grayscale={0.35}
                    warp={0.16}
                    shine={1.18}
                    bevel={1.5}
                    glare={0.28}
                    tiltStrength={8}
                  >
                    {content}
                  </ReflectiveCard>
                ) : (
                  <article className="matrix-ticket">
                    {content}
                  </article>
                )}
              </button>
            );
          })}
        </section>

        {mode === 'connect' && (
          <div className="circ-connectbar" role="dialog" aria-label={t('circulation.connect_hint')}>
            <div className="circ-connect-guide">
              <span className="circ-connect-progress">
                {t('circulation.guide_progress', { step: connectStep })}
              </span>
              <p>{t(connectStepKey)}</p>
            </div>
            {source !== null && (
              <div className="circ-connectbar-head">
                <span>
                  <b>{t('circulation.source')}</b>
                  {sourceRecord ? sourceRecord.book : '—'}
                </span>
                <span>
                  <b>{t('circulation.targets')}</b>
                  {targets.length}
                </span>
              </div>
            )}
            {source !== null && targets.length > 0 && (
              <>
                <span className="circ-rel-label">{t('circulation.relation_label')}</span>
                <div className="circ-rel-chips">
                  {RELATIONS.map(([key, labelKey]) => (
                    <button
                      key={key}
                      type="button"
                      className={relation === key ? 'is-active' : ''}
                      onClick={() => setRelation(key)}
                    >
                      {t(labelKey)}
                    </button>
                  ))}
                </div>
                <input
                  className="circ-why"
                  value={explanation}
                  onChange={(event) => setExplanation(event.target.value)}
                  placeholder={t('circulation.why_ph')}
                />
              </>
            )}
            <div className="circ-connectbar-actions">
              {source === null ? (
                <button type="button" className="circ-cancel" onClick={() => setMode('browse')}>
                  {t('circulation.exit_connect')}
                </button>
              ) : (
                <>
                  <button type="button" className="circ-cancel" onClick={clearSelection}>
                    {t('circulation.reset_selection')}
                  </button>
                  <button
                    type="button"
                    className="circ-confirm"
                    disabled={saving || targets.length === 0}
                    onClick={confirmConnect}
                  >
                    {saving ? '…' : t('circulation.connect_action')}
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {connMsg && (
          <div className={`circ-toast ${connMsg.kind === 'error' ? 'is-error' : 'is-ok'}`} role="status">
            {connMsg.text}
          </div>
        )}

        {selected && (
          <ArchiveFragmentDetail
            fragment={selected}
            onClose={() => setSelected(null)}
            onDelete={status === 'authenticated' && !demoDeck ? deleteSelectedFragment : undefined}
          />
        )}
      </main>
    </div>
  );
}
