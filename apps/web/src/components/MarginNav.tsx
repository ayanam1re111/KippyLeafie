import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';

const NAV_ITEMS = [
  { label: 'DRIFT', path: '/' },
  { label: 'BOOKSHELF', path: '/bookshelf', match: ['/bookshelf', '/book', '/archive'] },
  { label: 'CAPTURE', path: '/capture', match: ['/capture', '/circulation'] },
  { label: 'MARGIN AI', path: '/margin-ai' },
  { label: 'REPORTS', path: '/reports' },
] as const;

export default function MarginNav() {
  const { pathname } = useLocation();
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setIsUserMenuOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsUserMenuOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const isActive = (item: (typeof NAV_ITEMS)[number]) => {
    if ('match' in item) return item.match.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
    return item.path === '/' ? pathname === '/' : pathname.startsWith(item.path);
  };

  return (
    <header className="spec-header">
      <nav className="spec-nav" aria-label="Main navigation">
        <Link className="spec-brand" to="/">MARGIN</Link>
        <div className="spec-nav-items">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item);
            const className = `spec-nav-link${active ? ' is-active' : ''}`;
            const available = item.path === '/' || item.path === '/bookshelf' || item.path === '/capture' || item.path === '/margin-ai';
            if (available) {
              return (
                <Link key={item.label} className={className} to={item.path} aria-current={active ? 'page' : undefined}>
                  {item.label}
                </Link>
              );
            }
            return <button key={item.label} className={className} type="button" tabIndex={-1}>{item.label}</button>;
          })}
        </div>
      </nav>

      <div className="spec-header-tools" ref={menuRef}>
        <svg viewBox="0 0 18 18" className="spec-search" aria-hidden="true">
          <circle cx="7.5" cy="7.5" r="5.4" fill="none" stroke="currentColor" strokeWidth="1.15" />
          <path d="M11.5 11.5 16 16" fill="none" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" />
        </svg>
        <button
          type="button"
          className="spec-user-avatar"
          aria-label="Open profile settings"
          aria-expanded={isUserMenuOpen}
          onClick={() => setIsUserMenuOpen((open) => !open)}
        >
          M
        </button>
        {isUserMenuOpen && (
          <div className="spec-user-menu" role="menu" aria-label="User menu">
            <div className="spec-user-menu-head">
              <span className="spec-user-menu-avatar">M</span>
              <div>
                <strong>MARGIN USER</strong>
                <small>Personal archive</small>
              </div>
            </div>
            <button type="button" role="menuitem">Profile Settings</button>
            <button type="button" role="menuitem">Account</button>
            <button type="button" role="menuitem">Data & Sync</button>
            <button type="button" role="menuitem">Reading Preferences</button>
            <button type="button" role="menuitem">Sign Out</button>
          </div>
        )}
      </div>
    </header>
  );
}
