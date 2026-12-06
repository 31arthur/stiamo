import { useMemo } from 'react'
import { Sparkles } from 'lucide-react'
import type { ActionItem } from '@/domain/ai/AgentApi'
import { useWorkspaceFilter } from '@/presentation/app/workspaceFilter'
import { DayStrip } from '@/presentation/actions/DayStrip'
import { useActionItems } from '@/presentation/actions/useActionItems'
import { useDay } from '@/presentation/actions/useDay'
import { DayPlanCard } from './DayPlanCard'
import { planFor } from './plans'
import { useAgentAvailable, useChittu, useDayPlans } from './useAgent'

const canChange = (i: ActionItem) => !i.fixed && i.source !== 'google' && i.kind !== 'hearing'

/**
 * Chittu's brief, at the top of the Day: the ritual (the day's must-dos, what it can hold) and the day's plan with each part marked as from Calendar, Doer, Inbox or
 * People. Nothing at all when there is neither (and nothing without the backend), so the Day is the same as ever until Chittu has something to say.
 */
export function ChittuBrief({ date, isToday }: { date: string; isToday: boolean }) {
  const available = useAgentAvailable()
  const { scope } = useWorkspaceFilter()
  const orchestrated = useChittu().data?.enabled === true
  const plans = useDayPlans(available).data?.plans
  const { groups, loading } = useActionItems()
  const { data: day } = useDay()
  const plan = useMemo(() => planFor(plans ?? [], date, scope), [plans, date, scope])
  if (!available) return null
  const strip = isToday && day && !loading
  if (!strip && !plan) return null
  return (
    <section aria-label="Chittu’s brief" className="grid gap-3">
      <h2 className="flex items-center gap-1.5 text-xs font-semibold tracking-widest text-muted-foreground uppercase">
        <Sparkles className="size-3.5" /> Chittu{orchestrated ? ' and the team' : ''}
      </h2>
      {strip && <DayStrip day={day} candidates={[...groups.late, ...groups.today].filter(canChange)} />}
      {plan && <DayPlanCard plan={plan} />}
    </section>
  )
}
