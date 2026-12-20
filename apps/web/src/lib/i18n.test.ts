import { describe, expect, it } from 'vitest'
import { dictionariesForTest } from './i18n'

const en = dictionariesForTest.en
const zh = dictionariesForTest['zh-CN']
const placeholders = (value: string) => [...value.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()

describe('i18n dictionaries', () => {
  it('every English key has a Chinese translation and vice versa', () => {
    const missingZh = Object.keys(en).filter((key) => !(key in zh))
    const missingEn = Object.keys(zh).filter((key) => !(key in en))
    expect({ missingZh, missingEn }).toEqual({ missingZh: [], missingEn: [] })
  })

  it('translations keep the same {placeholders} as the English source', () => {
    const mismatched = Object.keys(en)
      .filter((key) => key in zh)
      .filter((key) => placeholders(en[key]).join() !== placeholders(zh[key]).join())
    expect(mismatched).toEqual([])
  })

  it('has no empty strings', () => {
    const empty = [...Object.entries(en), ...Object.entries(zh)].filter(([, v]) => v.trim() === '').map(([k]) => k)
    expect(empty).toEqual([])
  })
})
