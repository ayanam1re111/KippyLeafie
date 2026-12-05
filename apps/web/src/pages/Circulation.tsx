import { useMemo, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent, type PointerEvent, type WheelEvent } from 'react';
import ArchiveFragmentDetail from '../components/archive/ArchiveFragmentDetail';
import MarginNav from '../components/MarginNav';
import ReflectiveCard from '../components/ReflectiveCard/TypedReflectiveCard';
import { TAG_ACCENTS, TAG_PAPERS } from '../three/palette';
import { previewFragments } from '../data/fragments';
import type { FragmentRecord } from '../data/fragments';

const PAPER_INDEX: Record<FragmentRecord['variant'], number> = {
  hero: 0,
  fold: 1,
  strip: 2,
  index: 3,
  wide: 4,
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export default function Circulation() {
  const [selected, setSelected] = useState<FragmentRecord | null>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [zooms, setZooms] = useState<number[]>(previewFragments.map(() => 1));
  const drag = useRef<{ pointerId: number; startX: number; startY: number; originX: number; originY: number; moved: boolean } | null>(null);

  const tickets = useMemo(() => previewFragments.map((fragment, index) => ({ fragment, index })), []);

  const beginDrag = (event: PointerEvent<HTMLElement>) => {
    drag.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, originX: pan.x, originY: pan.y, moved: false };
  };

  const moveDrag = (event: PointerEvent<HTMLElement>) => {
    const active = drag.current;
    if (!active || active.pointerId !== event.pointerId) return;
    const dx = event.clientX - active.startX;
    const dy = event.clientY - active.startY;
    if (Math.abs(dx) + Math.abs(dy) > 5) active.moved = true;
    setPan({ x: clamp(active.originX + dx, -420, 420), y: clamp(active.originY + dy, -120, 120) });
  };

  const endDrag = () => {
    window.setTimeout(() => { if (drag.current) drag.current.moved = false; }, 0);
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
        <section
          className="circulation-matrix"
          style={{ transform: `translate(-50%, -45%) translate3d(${pan.x}px, ${pan.y}px, 0) perspective(1300px) rotateX(31deg) rotateZ(-10deg) scale(1.12)` }}
          aria-label="Fragments in circulation card matrix"
        >
          {tickets.map(({ fragment, index }) => {
            const paper = TAG_PAPERS[PAPER_INDEX[fragment.variant]];
            const accent = TAG_ACCENTS[index % TAG_ACCENTS.length];
            const dark = paper.name === 'wine';
            const row = Math.floor(index / 6);
            const rowDepth = row * 7;
            const shadowY = 18 + row * 10;
            const shadowBlur = 28 + row * 9;
            const vars = {
              '--ticket-paper': paper.paper,
              '--ticket-ink': dark ? '#F7F1EA' : '#111111',
              '--ticket-accent': accent,
              '--ticket-zoom': zooms[index] ?? 1,
              '--row-depth': `${rowDepth}px`,
              '--row-shadow-y': `${shadowY}px`,
              '--row-shadow-blur': `${shadowBlur}px`,
              '--row-light': String(0.94 + row * 0.015),
            } as CSSProperties;

            const content = (
              <>
                <small>*** READING RECEIPT — {String(index + 1).padStart(2, '0')} ***</small>
                <strong>{fragment.book}</strong>
                <em>{fragment.author}</em>
                <span className="matrix-ticket-quote">{fragment.body}</span>
                <span className="matrix-ticket-meta">
                  <b>{fragment.date}</b>
                  <b>{fragment.locator}</b>
                </span>
              </>
            );

            return (
              <button
                key={fragment.id}
                type="button"
                className={`matrix-ticket-shell ${hoverIndex === index ? 'is-reflective' : ''}`}
                style={vars}
                onClick={() => setSelected(fragment)}
                onPointerEnter={() => setHoverIndex(index)}
                onPointerLeave={() => setHoverIndex(null)}
                onWheelCapture={(event) => zoomTicket(index, event)}
              >
                {hoverIndex === index ? (
                  <ReflectiveCard
                    className="matrix-reflective-card"
                    width={180}
                    height={265}
                    radius={6}
                    theme={dark ? 'dark' : 'light'}
                    tint={paper.paper}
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

        {selected && <ArchiveFragmentDetail fragment={selected} onClose={() => setSelected(null)} />}
      </main>
    </div>
  );
}
