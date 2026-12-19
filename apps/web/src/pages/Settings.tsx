import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import MarginNav from '../components/MarginNav';
import { meApi } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useI18n } from '../lib/i18n';
import { THEME_PRESETS, useTheme } from '../lib/theme';
import type { ThemeColors } from '../lib/color';
import '../styles/tool-pages.css';

export default function Settings() {
  const { status, user, updateUser, logout } = useAuth();
  const { t, locale, setLocale } = useI18n();
  const { preset, colors, setPreset, setColors } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  const [displayName, setDisplayName] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  useEffect(() => {
    document.title = `${t('settings.title')} — MARGIN / SETTINGS`;
  }, [t]);

  useEffect(() => {
    if (user) setDisplayName(user.display_name ?? '');
  }, [user]);

  useEffect(() => {
    if (status !== 'authenticated' || location.hash !== '#export') return;
    const timer = window.setTimeout(() => {
      document.getElementById('export')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [status, location.hash]);

  const saveProfile = useCallback(async () => {
    if (saving) return;
    setSaving(true);
    setSaved(false);
    setError(null);
    try {
      const updated = await meApi.update({ display_name: displayName.trim() || null });
      updateUser(updated);
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('settings.error'));
    } finally {
      setSaving(false);
    }
  }, [saving, displayName, updateUser, t]);

  const exportArchive = useCallback(async () => {
    if (exporting) return;
    setExporting(true);
    setExportError(null);
    try {
      const data = await meApi.exportArchive();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const stamp = new Date().toISOString().slice(0, 10);
      link.href = url;
      link.download = `margin-archive-${stamp}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : t('settings.error'));
    } finally {
      setExporting(false);
    }
  }, [exporting, t]);

  const signOut = useCallback(async () => {
    await logout();
    navigate('/auth');
  }, [logout, navigate]);

  return (
    <div className="spec-page tool-page settings-page">
      <MarginNav />
      <main className="tool-main settings-main">
        <header className="tool-heading">
          <p className="tool-kicker">{t('settings.kicker')}</p>
          <h1>{t('settings.title')}</h1>
          <p className="tool-sub">{t('settings.subtitle')}</p>
        </header>

        {status === 'loading' ? (
          <p className="tool-note">{t('common.loading')}</p>
        ) : status !== 'authenticated' ? (
          <div className="tool-empty">
            <span>{t('settings.signin_kicker')}</span>
            <p>{t('settings.signin_msg')}</p>
            <Link to="/auth">{t('common.sign_in_create')}</Link>
          </div>
        ) : (
          <>
            <section className="settings-section">
              <h2>{t('settings.profile')}</h2>
              <p className="settings-identifier">{user?.email ?? user?.phone ?? '—'}</p>

              <label className="settings-field">
                <span>{t('settings.display_name')}</span>
                <input
                  value={displayName}
                  onChange={(event) => {
                    setDisplayName(event.target.value);
                    setSaved(false);
                  }}
                  placeholder={t('settings.display_name_ph')}
                  maxLength={80}
                />
              </label>

              <div className="settings-locale-row">
                <div>
                  <h3>{t('settings.locale')}</h3>
                  <p>{t('settings.locale_help')}</p>
                </div>
                <div className="settings-locale" role="group" aria-label={t('settings.locale')}>
                  <button
                    type="button"
                    className={locale === 'en' ? 'is-active' : ''}
                    aria-pressed={locale === 'en'}
                    onClick={() => setLocale('en')}
                  >
                    {t('settings.english')}
                  </button>
                  <button
                    type="button"
                    className={locale === 'zh-CN' ? 'is-active' : ''}
                    aria-pressed={locale === 'zh-CN'}
                    onClick={() => setLocale('zh-CN')}
                  >
                    {t('settings.chinese')}
                  </button>
                </div>
              </div>

              <div className="settings-actions">
                <button type="button" onClick={() => void saveProfile()} disabled={saving}>
                  {saving ? t('settings.saving') : t('settings.save')}
                </button>
                {saved && <span className="settings-status">{t('settings.saved')}</span>}
                {error && <span className="settings-status is-error">{error}</span>}
              </div>
            </section>

            <section className="settings-section">
              <h2>{t('settings.palette')}</h2>
              <p>{t('settings.palette_help')}</p>
              <div className="settings-palettes" role="group" aria-label={t('settings.palette_presets')}>
                {THEME_PRESETS.map((item) => {
                  const active = preset === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`settings-palette-card${active ? ' is-active' : ''}`}
                      onClick={() => setPreset(item.id)}
                      aria-pressed={active}
                    >
                      <span className="settings-palette-swatches" aria-hidden="true">
                        {item.colors.map((color) => (
                          <i key={color} style={{ background: color }} />
                        ))}
                      </span>
                      <span className="settings-palette-name">{t(`settings.preset_${item.id}`)}</span>
                    </button>
                  );
                })}
              </div>

              <h3>{t('settings.palette_custom')}</h3>
              <p>{t('settings.palette_custom_help')}</p>
              <div className="settings-color-inputs">
                {colors.map((color, i) => (
                  <label key={i} className="settings-color-input">
                    <input
                      type="color"
                      value={color}
                      onChange={(event) => {
                        const next = [...colors] as ThemeColors;
                        next[i] = event.target.value;
                        setColors(next);
                      }}
                    />
                    <span>{color.toUpperCase()}</span>
                  </label>
                ))}
              </div>
            </section>

            <section id="export" className="settings-section">
              <h2>{t('settings.data')}</h2>
              <h3>{t('settings.export')}</h3>
              <p>{t('settings.export_help')}</p>
              <button
                type="button"
                className="settings-export"
                onClick={() => void exportArchive()}
                disabled={exporting}
              >
                {exporting ? t('settings.exporting') : t('settings.export_button')}
              </button>
              {exportError && (
                <p className="settings-status is-error" role="alert">{exportError}</p>
              )}
            </section>

            <div className="settings-signout">
              <button type="button" onClick={() => void signOut()}>{t('settings.signout')}</button>
            </div>
          </>
        )}
      </main>
    </div>
  );
}
