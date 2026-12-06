import { describe, expect, it } from 'vitest'
import { placeOfSection, placesOf } from './places'
import { SECTIONS } from './routes'

describe('the six places', () => {
  it('are the same six in every workspace', () => {
    for (const scope of ['all', 'personal', 'sb', 'fsa', 'media'] as const) {
      expect(placesOf({ scope, api: true }).map((p) => p.id)).toEqual(['now', 'day', 'work', 'people', 'inbox', 'bots'])
    }
  })

  it('differ inside Work only: cases for S&B, projects for FSA, goals for the rest', () => {
    const first = (scope: 'sb' | 'fsa' | 'personal' | 'media' | 'all') => placesOf({ scope, api: true }).find((p) => p.id === 'work')!.home
    expect(first('sb')).toBe('cases')
    expect(first('fsa')).toBe('projects')
    expect(first('personal')).toBe('goals')
    expect(first('media')).toBe('goals')
    expect(first('all')).toBe('overview')
  })

  it('give every page one place, and every tab a real address', () => {
    for (const scope of ['all', 'personal', 'sb', 'fsa', 'media'] as const) {
      const seen = new Set<string>()
      for (const p of placesOf({ scope, api: true })) {
        expect(p.tabs.map((t) => t.section)).toContain(p.home)
        for (const t of p.tabs) {
          expect(SECTIONS).toContain(t.section)
          expect(seen.has(t.section)).toBe(false)
          seen.add(t.section)
        }
      }
    }
  })

  it('finds the place of a page, and leaves the assistant outside them', () => {
    const places = placesOf({ scope: 'sb', api: true })
    expect(placeOfSection(places, 'tasks')?.id).toBe('now')
    expect(placeOfSection(places, 'calendar')?.id).toBe('day')
    expect(placeOfSection(places, 'news')?.id).toBe('inbox')
    expect(placeOfSection(places, 'assistant')).toBeUndefined()
  })

  it('keeps only what works without a backend', () => {
    expect(placesOf({ scope: 'sb', api: false }).map((p) => p.id)).toEqual(['now', 'day', 'work'])
  })
})
