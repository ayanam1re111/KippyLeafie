import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import MarginNav from '../components/MarginNav'
import { useAuth } from '../lib/auth'
import { useI18n } from '../lib/i18n'
import '../styles/auth.css'

type AuthMode = 'login' | 'register'

export default function Auth() {
  const navigate = useNavigate()
  const { status, login, register } = useAuth()
  const { t } = useI18n()
  const [mode, setMode] = useState<AuthMode>('login')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    document.title = t('auth.title')
  }, [t])

  useEffect(() => {
    if (status === 'authenticated') {
      navigate('/bookshelf', { replace: true })
    }
  }, [status, navigate])

  const switchMode = () => {
    setMode((current) => (current === 'login' ? 'register' : 'login'))
    setError(null)
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (pending) return

    setPending(true)
    setError(null)
    try {
      if (mode === 'login') {
        await login(identifier.trim(), password)
      } else {
        await register(identifier.trim(), password, displayName.trim())
      }
      navigate('/bookshelf', { replace: true })
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : t('auth.error'),
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="spec-page auth-page">
      <MarginNav />
      <main className="auth-main">
        <section className="auth-card" aria-label={t('auth.aria')}>
          <p className="auth-kicker">{t('auth.kicker')}</p>
          <h1>{mode === 'login' ? t('auth.login_title') : t('auth.register_title')}</h1>
          <p className="auth-sub">
            {mode === 'login' ? t('auth.login_sub') : t('auth.register_sub')}
          </p>

          <div className="auth-rule" />

          <form onSubmit={onSubmit}>
            <label className="auth-field">
              <span>{t('auth.identifier')}</span>
              <input
                type="text"
                name="identifier"
                autoComplete="username"
                placeholder={t('auth.identifier_ph')}
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                required
                minLength={3}
              />
            </label>

            {mode === 'register' && (
              <label className="auth-field">
                <span>{t('auth.display_name')}</span>
                <input
                  type="text"
                  name="display_name"
                  autoComplete="nickname"
                  placeholder={t('auth.display_name_ph')}
                  value={displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  maxLength={80}
                />
              </label>
            )}

            <label className="auth-field">
              <span>{t('auth.password')}</span>
              <input
                type="password"
                name="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                placeholder={mode === 'login' ? t('auth.password_login_ph') : t('auth.password_new_ph')}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={mode === 'login' ? 1 : 8}
              />
            </label>

            {error && <p className="auth-error">{error}</p>}

            <div className="auth-actions">
              <button className="auth-submit" type="submit" disabled={pending}>
                {pending ? t('auth.working') : mode === 'login' ? t('auth.sign_in') : t('auth.create_file')}
              </button>
              <button className="auth-switch" type="button" onClick={switchMode}>
                {mode === 'login' ? t('auth.need_file') : t('auth.have_file')}
              </button>
            </div>
          </form>

          <p className="auth-note">{t('auth.note')}</p>
        </section>
      </main>
    </div>
  )
}
