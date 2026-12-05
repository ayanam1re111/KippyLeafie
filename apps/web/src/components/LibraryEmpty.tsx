import { Link } from 'react-router'

type LibraryEmptyProps = {
  kicker?: string
  message: string
  action?: { label: string; to: string }
}

export default function LibraryEmpty({
  kicker = 'NO RECORDS',
  message,
  action,
}: LibraryEmptyProps) {
  return (
    <section className="library-empty" aria-live="polite">
      <span className="library-empty-kicker">{kicker}</span>
      <p>{message}</p>
      {action && (
        <Link className="library-empty-action" to={action.to}>
          {action.label} →
        </Link>
      )}
    </section>
  )
}
