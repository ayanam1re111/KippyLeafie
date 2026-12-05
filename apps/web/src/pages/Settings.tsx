import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import MarginNav from '../components/MarginNav';
import { meApi } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useI18n } from '../lib/i18n';
import '../styles/tool-pages.css';

export default function Settings() {
  const { status, user, updateUser, logout } = useAuth();
  const { t, locale, setLocale } = useI18n();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    document.title = `${t('settings.title')} — MARGIN / SETTINGS`;
  }, [t]);

  useEffect(() => {
    if (user) setDisplayName(user.display_name ?? '');
  }, [user]);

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
    setError(null);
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
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('settings.error'));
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

        {status !== 'authenticated' ? (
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
                    onClick={() => setLocale('en')}
                  >
                    {t('settings.english')}
                  </button>
                  <button
                    type="button"
                    className={locale === 'zh-CN' ? 'is-active' : ''}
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
