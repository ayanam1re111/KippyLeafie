import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import Archive from './pages/Archive'
import Auth from './pages/Auth'
import BookArchive from './pages/BookArchive'
import Capture from './pages/Capture'
import Circulation from './pages/Circulation'
import MarginAI from './pages/MarginAI'
import Reports from './pages/Reports'
import Search from './pages/Search'
import Settings from './pages/Settings'
import MarginNav from './components/MarginNav'
import { ErrorBoundary } from './components/ErrorBoundary'
import { AuthProvider } from './lib/auth'
import { LanguageProvider, useI18n } from './lib/i18n'
import { ThemeProvider } from './lib/theme'
import './styles/spec.css'
import './styles/polish.css'
import Bookshelf from './pages/Bookshelf'

// Start the home chunk immediately instead of waiting for the wildcard route to mount.
// This removes the route-level waterfall that made the 3D scene feel slow on first open.
const homeChunk = import('./pages/Home')
const Home = lazy(() => homeChunk)

function HomeFallback() {
  const { t } = useI18n()
  return (
    <div className="spec-page home-loading-fallback">
      <MarginNav />
      <main className="home-main">
        <section className="drift-hero">
          <h1 className="hero-title-text">
            <span className="hero-title-line">{t('home.hero1')}</span>
            <br />
            <span className="hero-title-line">{t('home.hero2')}</span>
          </h1>
          <button className="spec-print-batch" type="button">
            {t('home.print_batch', { n: '01' })}
          </button>
        </section>
      </main>
    </div>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <LanguageProvider>
        <ThemeProvider>
        <ErrorBoundary>
          <Routes>
            <Route path="/bookshelf" element={<Bookshelf />} />
            <Route path="/archive" element={<Archive />} />
            <Route path="/book/:slug" element={<BookArchive />} />
            <Route path="/capture" element={<Capture />} />
            <Route path="/circulation" element={<Circulation />} />
            <Route path="/margin-ai" element={<MarginAI />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/search" element={<Search />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/auth" element={<Auth />} />
            <Route
              path="*"
              element={(
                <Suspense fallback={<HomeFallback />}>
                  <Home />
                </Suspense>
              )}
            />
          </Routes>
        </ErrorBoundary>
        </ThemeProvider>
      </LanguageProvider>
    </AuthProvider>
  )
}
