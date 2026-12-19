import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../lib/auth';
import { useI18n } from '../lib/i18n';

const NAV_ITEMS = [
  { labelKey: 'nav.drift', path: '/', match: ['/'] },
  { labelKey: 'nav.bookshelf', path: '/bookshelf', match: ['/bookshelf', '/book', '/archive'] },
  { labelKey: 'nav.capture', path: '/capture', match: ['/capture', '/circulation'] },
  { labelKey: 'nav.margin_ai', path: '/margin-ai', match: ['/margin-ai'] },
  { labelKey: 'nav.reports', path: '/reports', match: ['/reports'] },
] as const;

export default function MarginNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, status, logout } = useAuth();
  const { t } = useI18n();
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuListRef = useRef<HTMLDivElement>(null);

  const isSignedIn = status === 'authenticated' && user !== null;
  const displayName = isSignedIn
    ? user.display_name?.trim() || user.email || user.phone || t('nav.guest')
    : status === 'loading'
      ? '…'
      : t('nav.guest');
  const avatarLetter = (displayName.trim()[0] || 'M').toUpperCase();

  const closeMenu = () => setIsUserMenuOpen(false);

  const handleSignOut = async () => {
    closeMenu();
    await logout();
    navigate('/auth');
  };

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setIsUserMenuOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    return () => window.removeEventListener('pointerdown', onPointerDown);
  }, []);

  useEffect(() => {
    if (!isUserMenuOpen) return;
    const first = menuListRef.current?.querySelector<HTMLElement>('[role="menuitem"]:not(:disabled)');
    first?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsUserMenuOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isUserMenuOpen]);

  const onMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled)'),
    );
    if (items.length === 0) return;
    const currentIndex = items.indexOf(document.activeElement as HTMLElement);
    let nextIndex: number | null = null;
    if (event.key === 'ArrowDown') nextIndex = (currentIndex + 1) % items.length;
    else if (event.key === 'ArrowUp') nextIndex = (currentIndex - 1 + items.length) % items.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = items.length - 1;
    else if (event.key === 'Tab') {
      setIsUserMenuOpen(false);
      return;
    }
    if (nextIndex !== null) {
      event.preventDefault();
      items[nextIndex]?.focus();
    }
  };

  const isActive = (item: (typeof NAV_ITEMS)[number]) => {
    if (item.path === '/') return pathname === '/';
    return item.match.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
  };

  return (
    <header className="spec-header">
      <nav className="spec-nav" aria-label={t('nav.main_aria')}>
        <Link className="spec-brand" to="/">{t('nav.brand')}</Link>
        <div className="spec-nav-items">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item);
            const className = `spec-nav-link${active ? ' is-active' : ''}`;
            return (
              <Link
                key={item.labelKey}
                className={className}
                to={item.path}
                aria-current={active ? 'page' : undefined}
              >
                {t(item.labelKey)}
              </Link>
            );
          })}
        </div>
      </nav>

      <div className="spec-header-tools" ref={menuRef}>
        <Link className="spec-search-button" to="/search" aria-label={t('nav.search')}>
          <svg viewBox="0 0 18 18" className="spec-search" aria-hidden="true">
            <circle cx="7.5" cy="7.5" r="5.4" fill="none" stroke="currentColor" strokeWidth="1.15" />
            <path d="M11.5 11.5 16 16" fill="none" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" />
          </svg>
        </Link>
        <button
          ref={triggerRef}
          type="button"
          className="spec-user-avatar"
          aria-label={t('nav.open_profile')}
          aria-expanded={isUserMenuOpen}
          aria-haspopup="menu"
          aria-controls="spec-user-menu"
          onClick={() => setIsUserMenuOpen((open) => !open)}
        >
          {avatarLetter}
        </button>
        {isUserMenuOpen && (
          <div
            ref={menuListRef}
            id="spec-user-menu"
            className="spec-user-menu"
            role="menu"
            aria-label={t('nav.user_menu')}
            onKeyDown={onMenuKeyDown}
          >
            <div className="spec-user-menu-head">
              <span className="spec-user-menu-avatar">{avatarLetter}</span>
              <div>
                <strong>{displayName.toUpperCase()}</strong>
                <small>{isSignedIn ? t('nav.personal_archive') : t('nav.not_signed_in')}</small>
              </div>
            </div>
            {isSignedIn ? (
              <>
                <Link to="/settings" role="menuitem" onClick={closeMenu}>{t('nav.settings')}</Link>
                <Link to="/settings#export" role="menuitem" onClick={closeMenu}>{t('nav.data_export')}</Link>
                <button type="button" role="menuitem" onClick={handleSignOut}>{t('nav.sign_out')}</button>
              </>
            ) : (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  closeMenu();
                  navigate('/auth');
                }}
              >
                {t('nav.sign_in_create')}
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
