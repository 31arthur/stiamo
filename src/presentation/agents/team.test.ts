import { describe, expect, it } from 'vitest'
import type { AgentSummary, TeamMember } from '@/domain/ai/AgentApi'
import { holdingBy, offAfter, ranTogether, splitAgents } from './team'

const agent = (id: string): AgentSummary => ({ id, kind: 'chat', name: id, description: '', suggestions: [], selection: null, selectionInherited: false, customPrompt: false, workspaces: [] })
const member = (agentId: string, on = true): TeamMember => ({ tool: `ask_${agentId}`, agentId, name: agentId, about: '', on })

describe('splitAgents', () => {
  const agents = ['chittu', 'calendar', 'doer', 'cases', 'daily-planner', 'mine'].map(agent)
  it('puts Chittu first, the team in its own order, and every other agent in the rest', () => {
    const { chittu, lanes, rest } = splitAgents(agents, [member('doer'), member('calendar'), member('cases')])
    expect(chittu?.id).toBe('chittu')
    expect(lanes.map((l) => l.agent?.id)).toEqual(['doer', 'calendar', 'cases'])
    expect(rest.map((a) => a.id)).toEqual(['daily-planner', 'mine'])
  })
  it('hides nothing until the team is known', () => {
    const { lanes, rest } = splitAgents(agents, undefined)
    expect(lanes).toEqual([])
    expect(rest).toHaveLength(6)
  })
  it('keeps a lane whose agent is not listed (it is shown without a page)', () => {
    const { lanes } = splitAgents([agent('chittu')], [member('people')])
    expect(lanes[0]).toMatchObject({ agentId: 'people', agent: undefined })
  })
})

describe('offAfter', () => {
  const team = [member('calendar'), member('doer', false), member('inbox')]
  it('turns one off and keeps those already off', () => {
    expect(offAfter(team, 'inbox', false)).toEqual(['doer', 'inbox'])
  })
  it('turns one back on', () => {
    expect(offAfter(team, 'doer', true)).toEqual([])
  })
})

describe('ranTogether', () => {
  const at = (s: string, ms: number) => ({ startedAt: `2026-12-07T10:00:${s}.000Z`, durationMs: ms })
  it('is true when one began before another had finished', () => {
    expect(ranTogether([at('00', 3000), at('01', 3000)])).toBe(true)
  })
  it('is false for runs one after another, and for one run', () => {
    expect(ranTogether([at('00', 1000), at('05', 1000)])).toBe(false)
    expect(ranTogether([at('00', 1000)])).toBe(false)
    expect(ranTogether([])).toBe(false)
  })
})

describe('holdingBy', () => {
  it('counts the cards each agent made that are waiting', () => {
    expect(holdingBy([{ agentId: 'doer' }, { agentId: 'doer' }, { agentId: 'cases' }])).toEqual({ doer: 2, cases: 1 })
    expect(holdingBy([])).toEqual({})
  })
})
