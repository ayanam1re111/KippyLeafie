import { useCallback, useMemo, useState } from 'react';
import MarginNav from '../components/MarginNav';
import SpecularButton from '../components/SpecularButton/TypedSpecularButton';
import { RackCarousel } from '../components/RackCarousel';
import { FragmentDetail } from '../components/FragmentDetail';
import { previewFragments, type FragmentRecord } from '../data/fragments';
import '../styles/home.css';

export default function Home() {
  const [fragments, setFragments] = useState<FragmentRecord[]>(previewFragments);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showDetail, setShowDetail] = useState(false);
  const [batchNo, setBatchNo] = useState(1);
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);
  const [hiddenIds, setHiddenIds] = useState<string[]>([]);
  const [threadId, setThreadId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState('');

  const visibleFragments = useMemo(
    () => fragments.filter((fragment) => !hiddenIds.includes(fragment.id)),
    [fragments, hiddenIds],
  );
  const selectedFragment = visibleFragments.find((fragment) => fragment.id === selectedId) ?? null;
  const activeThread = visibleFragments.find((fragment) => fragment.id === threadId) ?? null;

  const shuffleField = useCallback(() => {
    setFragments((current) => {
      const pinned = current.filter((fragment) => pinnedIds.includes(fragment.id));
      const loose = current.filter((fragment) => !pinnedIds.includes(fragment.id));
      const next = [...loose].sort(() => Math.random() - 0.5);
      return [...pinned, ...next];
    });
    setThreadId(null);
    setStatusMessage('The field has been rearranged.');
  }, [pinnedIds]);

  const togglePin = useCallback((id: string) => {
    setPinnedIds((current) => {
      const isPinned = current.includes(id);
      setStatusMessage(isPinned ? 'Fragment unpinned.' : 'Fragment pinned to your field.');
      return isPinned ? current.filter((item) => item !== id) : [...current, id];
    });
  }, []);

  const hideFragment = useCallback((id: string) => {
    setHiddenIds((current) => [...current, id]);
    setSelectedId(null);
    setShowDetail(false);
    setStatusMessage('Fragment hidden for now.');
  }, []);

  const followThread = useCallback((id: string) => {
    setThreadId(id);
    setSelectedId(null);
    setShowDetail(false);
    setStatusMessage('Related fragments are now connected.');
  }, []);

  const openFragment = useCallback((id: string) => {
    setThreadId(null);
    setSelectedId(id);
    setShowDetail(true);
  }, []);

  const closeFragment = useCallback(() => {
    setShowDetail(false);
    setSelectedId(null);
  }, []);

  return (
    <div className="margin-home">
      <a className="skip-link" href="#main-content">Skip to content</a>

      <MarginNav />

      <main id="main-content" className="home-main">
        <section className="drift-hero" aria-labelledby="home-title">
          <h1 id="home-title" className="hero-title-text">
            Some thoughts<br />find their way back.
          </h1>
          <SpecularButton
            className="spec-print-batch"
            size="sm"
            radius={2}
            tint="#111111"
            tintOpacity={0.025}
            textColor="#111111"
            lineColor="#111111"
            baseColor="#F2F2F2"
            intensity={1.15}
            idleIntensity={0.16}
            shineSize={7}
            shineFade={28}
            thickness={1.1}
            glow={0.55}
            speed={0.55}
            onClick={() => { shuffleField(); setBatchNo((n) => n + 1); }}
          >PRINT BATCH N°{String(batchNo).padStart(2, '0')} &#8635;</SpecularButton>
        </section>

        <section
          className={`drift-field ${activeThread ? 'has-thread' : ''}`}
          aria-label="Interactive carousel of reading fragments on a rotating rack. Drag sideways to spin the rack; select a card to open it."
        >
          <RackCarousel fragments={visibleFragments} selectedId={selectedId} onSelect={(f) => openFragment(f.id)} />
          {showDetail && selectedFragment && (
            <button
              className="field-back"
              onClick={() => {
                setShowDetail(false);
              }}
            >
              ← Back to the field
            </button>
          )}
          {activeThread && (
            <div className="thread-banner" role="status">
              <span><i /> THREAD ACTIVE</span>
              <strong>{activeThread.tags.slice(0, 2).join(' / ').toUpperCase()}</strong>
              <button onClick={() => setThreadId(null)}>Clear thread <span>×</span></button>
            </div>
          )}
          {visibleFragments.length === 0 && (
            <div className="empty-field">
              <p className="hero-eyebrow">THE FIELD IS QUIET</p>
              <h2>Every fragment is resting.</h2>
              <button className="quiet-action" onClick={() => { setHiddenIds([]); setStatusMessage('Hidden fragments restored.'); }}>Restore hidden fragments ↗</button>
            </div>
          )}
        </section>

        {hiddenIds.length > 0 && (
          <div className="field-controls">
            <button className="quiet-action restore-action" onClick={() => { setHiddenIds([]); setStatusMessage('Hidden fragments restored.'); }}>
              Restore hidden ({hiddenIds.length})
            </button>
          </div>
        )}
      </main>

      <footer className="home-footer">
        <span>MARGIN / THE AFTERIMAGE OF READING</span>
        <span>THE BOOK ENDS. THE THOUGHT KEEPS MOVING.</span>
        <span>© 2026</span>
      </footer>

      <div className="sr-only" aria-live="polite">{statusMessage}</div>

      {selectedFragment && showDetail && (
        <FragmentDetail
          fragment={selectedFragment}
          pinned={pinnedIds.includes(selectedFragment.id)}
          onClose={closeFragment}
          onTogglePin={togglePin}
          onFollowThread={followThread}
          onHide={hideFragment}
        />
      )}

    </div>
  );
}
