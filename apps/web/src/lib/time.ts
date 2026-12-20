/**
 * Small, dependency-free time helpers used for the "time capsule" lines
 * (how long ago a thought was written) and the Home reunion subtitle.
 * Everything is computed from real timestamps; nothing here invents data.
 */

export type AgeUnit = 'today' | 'yesterday' | 'days' | 'weeks' | 'months' | 'years'

export type Age = { unit: AgeUnit; value: number }

const DAY_MS = 24 * 60 * 60 * 1000

/** Whole calendar days between two instants (local time, so "yesterday" feels right). */
export function calendarDaysBetween(from: Date, to: Date): number {
  const a = new Date(from.getFullYear(), from.getMonth(), from.getDate()).getTime()
  const b = new Date(to.getFullYear(), to.getMonth(), to.getDate()).getTime()
  return Math.round((b - a) / DAY_MS)
}

/** Coarse, human-friendly age of an ISO timestamp. Returns null for invalid/future input. */
export function ageOf(iso: string | null | undefined, now: Date = new Date()): Age | null {
  if (!iso) return null
  const then = new Date(iso)
  if (Number.isNaN(then.getTime())) return null
  const days = calendarDaysBetween(then, now)
  if (days < 0) return null
  if (days === 0) return { unit: 'today', value: 0 }
  if (days === 1) return { unit: 'yesterday', value: 1 }
  if (days < 14) return { unit: 'days', value: days }
  if (days < 60) return { unit: 'weeks', value: Math.floor(days / 7) }
  if (days < 365) return { unit: 'months', value: Math.max(2, Math.round(days / 30.44)) }
  return { unit: 'years', value: Math.max(1, wholeYearsBetween(then, now)) }
}

/** Completed calendar years (anniversary-aware, so exactly two years ago is 2, not 1.99). */
function wholeYearsBetween(from: Date, to: Date): number {
  let years = to.getFullYear() - from.getFullYear()
  const anniversaryNotYet =
    to.getMonth() < from.getMonth() ||
    (to.getMonth() === from.getMonth() && to.getDate() < from.getDate())
  if (anniversaryNotYet) years -= 1
  return years
}

/** Oldest valid timestamp in a list, or null. */
export function oldestIso(values: Array<string | null | undefined>): string | null {
  let best: { iso: string; time: number } | null = null
  for (const iso of values) {
    if (!iso) continue
    const time = new Date(iso).getTime()
    if (Number.isNaN(time)) continue
    if (!best || time < best.time) best = { iso, time }
  }
  return best ? best.iso : null
}

/** Zero-padded receipt-style number, e.g. 7 -> "N°007". */
export function receiptNumber(n: number, width = 3): string {
  return `N°${String(Math.max(0, Math.floor(n))).padStart(width, '0')}`
}
