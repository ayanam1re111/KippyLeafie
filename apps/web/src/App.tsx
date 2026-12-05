import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import Archive from './pages/Archive'
import BookArchive from './pages/BookArchive'
import Capture from './pages/Capture'
import Circulation from './pages/Circulation'
import MarginAI from './pages/MarginAI'
import MarginNav from './components/MarginNav'
import { ErrorBoundary } from './components/ErrorBoundary'
import './styles/spec.css'
import Bookshelf from './pages/Bookshelf'

// Start the home chunk immediately instead of waiting for the wildcard route to mount.
// This removes the route-level waterfall that made the 3D scene feel slow on first open.
const homeChunk = import('./pages/Home')
const Home = lazy(() => homeChunk)

function HomeFallback() {
  return (
    <div className="spec-page home-loading-fallback">
      <MarginNav />
      <main className="home-main">
        <section className="drift-hero">
          <h1 className="hero-title-text">
            <span className="hero-title-line">Some thoughts</span>
            <br />
            <span className="hero-title-line">find their way back.</span>
          </h1>
          <button className="spec-print-batch" type="button">PRINT BATCH N°01 ↻</button>
        </section>
      </main>
    </div>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <Routes>
      <Route path="/bookshelf" element={<Bookshelf />} />
      <Route path="/archive" element={<Archive />} />
      <Route path="/book/:slug" element={<BookArchive />} />
      <Route path="/capture" element={<Capture />} />
      <Route path="/circulation" element={<Circulation />} />
      <Route path="/margin-ai" element={<MarginAI />} />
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
  )
}
