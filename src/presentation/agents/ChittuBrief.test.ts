import { describe, expect, it } from 'vitest'
import type { DayPlan } from '@/domain/ai/AgentApi'
import { planFor } from './plans'

const plan = (id: string, over: Partial<DayPlan>): DayPlan => ({ id, day: '2026-12-08', status: 'proposed', briefing: '', blocks: [], workspace: '', trigger: 'evening', createdAt: '2026-12-07T16:00:00Z', decidedAt: null, ...over })

describe('planFor', () => {
  it('takes the plan of the workspace you are in, or the one across everything under all', () => {
    const plans = [plan('all', {}), plan('sb', { workspace: 'sb' })]
    expect(planFor(plans, '2026-12-08', 'sb')?.id).toBe('sb')
    expect(planFor(plans, '2026-12-08', 'all')?.id).toBe('all')
    expect(planFor(plans, '2026-12-08', 'fsa')).toBeUndefined()
  })
  it('leaves out a dropped plan and another day, and puts the one waiting for a yes first', () => {
    const plans = [plan('dropped', { status: 'dismissed' }), plan('done', { status: 'applied' }), plan('waiting', {}), plan('other', { day: '2026-12-09' })]
    expect(planFor(plans, '2026-12-08', 'all')?.id).toBe('waiting')
    expect(planFor(plans.filter((p) => p.id !== 'waiting'), '2026-12-08', 'all')?.id).toBe('done')
    expect(planFor([plan('dropped', { status: 'dismissed' })], '2026-12-08', 'all')).toBeUndefined()
  })
})
