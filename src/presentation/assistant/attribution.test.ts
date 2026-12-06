import { describe, expect, it } from 'vitest'
import type { BriefingSection } from '@/domain/ai/AgentApi'
import { attribution, attributionLine } from './attribution'

const section = (kind: BriefingSection['kind'], by: (string | undefined)[]): BriefingSection => ({ kind, title: kind, items: by.map((b) => ({ type: 'task' as const, by: b })) })

describe('attribution', () => {
  it('counts what each of the team put in a plan, in the team’s order', () => {
    const card = { sections: [section('work', ['Doer', 'Doer', 'Doer']), section('fixed', ['Calendar']), section('attention', ['Inbox', 'Doer'])] }
    expect(attribution(card)).toEqual([
      { source: 'Calendar', count: 1 },
      { source: 'Doer', count: 4 },
      { source: 'Inbox', count: 1 },
    ])
    expect(attributionLine(card)).toBe('Calendar 1 · Doer 4 · Inbox 1')
  })
  it('says nothing for a plan that does not say who each thing is from', () => {
    expect(attribution({ sections: [section('work', [undefined, undefined])] })).toEqual([])
    expect(attributionLine({ sections: [] })).toBe('')
  })
  it('leaves out a name that is not one of the team', () => {
    expect(attribution({ sections: [section('work', ['Someone'])] })).toEqual([])
  })
})
