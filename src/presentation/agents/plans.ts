import type { DayPlan } from '@/domain/ai/AgentApi'

/** The plan to show for a day: the one for the workspace you are in (or the one across everything), not one that was dropped; one waiting for your yes before one already approved. */
export function planFor(plans: DayPlan[], date: string, scope: string): DayPlan | undefined {
  const mine = plans.filter((p) => p.day === date && p.status !== 'dismissed' && (scope === 'all' ? !p.workspace : p.workspace === scope))
  return mine.find((p) => p.status === 'proposed') ?? mine[0]
}
