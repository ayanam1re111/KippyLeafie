import { describe, expect, it } from 'vitest'
import { ageOf, calendarDaysBetween, oldestIso, receiptNumber } from './time'

const NOW = new Date(2026, 11, 19, 15, 30) // 19 Dec 2026, local

describe('ageOf', () => {
  it('describes today and yesterday by calendar day, not by 24h windows', () => {
    expect(ageOf(new Date(2026, 11, 19, 0, 5).toISOString(), NOW)).toEqual({ unit: 'today', value: 0 })
    expect(ageOf(new Date(2026, 11, 18, 23, 55).toISOString(), NOW)).toEqual({ unit: 'yesterday', value: 1 })
  })

  it('uses days, weeks, months and years as the distance grows', () => {
    expect(ageOf(new Date(2026, 11, 14).toISOString(), NOW)).toEqual({ unit: 'days', value: 5 })
    expect(ageOf(new Date(2026, 10, 19).toISOString(), NOW)).toEqual({ unit: 'weeks', value: 4 })
    expect(ageOf(new Date(2026, 8, 19).toISOString(), NOW)).toEqual({ unit: 'months', value: 3 })
    expect(ageOf(new Date(2024, 11, 19).toISOString(), NOW)).toEqual({ unit: 'years', value: 2 })
  })

  it('returns null for missing, invalid or future timestamps', () => {
    expect(ageOf(null, NOW)).toBeNull()
    expect(ageOf('not a date', NOW)).toBeNull()
    expect(ageOf(new Date(2027, 0, 1).toISOString(), NOW)).toBeNull()
  })
})

describe('calendarDaysBetween', () => {
  it('is stable across times of day', () => {
    expect(calendarDaysBetween(new Date(2026, 0, 1, 23, 59), new Date(2026, 0, 2, 0, 1))).toBe(1)
  })
})

describe('oldestIso', () => {
  it('finds the oldest valid timestamp and ignores junk', () => {
    expect(oldestIso(['2026-05-01T00:00:00Z', null, 'bad', '2026-02-01T00:00:00Z'])).toBe('2026-02-01T00:00:00Z')
    expect(oldestIso([])).toBeNull()
  })
})

describe('receiptNumber', () => {
  it('pads to a receipt-style number', () => {
    expect(receiptNumber(7)).toBe('N°007')
    expect(receiptNumber(1234)).toBe('N°1234')
  })
})
