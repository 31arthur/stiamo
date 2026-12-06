import { Spinner } from '@/components/ui/spinner'
import type { DeskReason } from '@/domain/ai/AgentApi'
import { Section, Stat } from '@/presentation/components/layout'
import { useBotScorecard } from '@/presentation/agents/useAgent'

const REASON: Record<DeskReason, string> = { not_here: 'Not for this bot', done: 'Already done', wrong_time: 'Wrong time', never: 'Never ask me this' }

/** "45 min", "3 h". */
const span = (m: number) => (m < 90 ? `${m} min` : `${Math.round(m / 60)} h`)

/** How a bot is doing over the last month: how often its questions were approved, how long you took to answer, and what you took off and why. */
export function ScorecardTab({ channelId }: { channelId: string }) {
  const { data: c, isLoading, error } = useBotScorecard(channelId)
  if (isLoading) return <Spinner label="Adding it up" />
  if (error || !c) return <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-3.5 py-2.5 text-sm">{error instanceof Error ? error.message : 'The scorecard couldn’t be read.'}</p>
  const reasons = (Object.keys(REASON) as DeskReason[]).filter((r) => c.removed.byReason[r] > 0)
  return (
    <div className="grid gap-5">
      <p className="text-xs text-muted-foreground">The last {c.days} days.</p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Questions asked" value={c.asked} />
        <Stat label="You approved" value={c.approvalRate === null ? '–' : `${Math.round(c.approvalRate * 100)}%`} tone={c.approvalRate !== null && c.approvalRate < 0.5 ? 'warning' : 'success'} />
        <Stat label="Time to answer" value={c.medianMinutes === null ? '–' : span(c.medianMinutes)} />
        <Stat label="Taken off" value={c.removed.total} tone={c.removed.total > c.approved ? 'warning' : 'default'} />
      </div>
      <Section title="Why lines were taken off" bodyClassName="p-0">
        {reasons.length === 0 ? (
          <p className="px-4 py-3 text-sm text-muted-foreground">Nothing was taken off with a reason.</p>
        ) : (
          <ul className="grid divide-y">
            {reasons.map((r) => (
              <li key={r} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                <span className="flex-1">{REASON[r]}</span>
                <span className="tabular-nums text-muted-foreground">{c.removed.byReason[r]}</span>
              </li>
            ))}
          </ul>
        )}
      </Section>
      <p className="text-xs text-muted-foreground">
        {c.dropped} dropped, {c.unanswered} never answered · {c.rules.approved} rules taught{c.rules.proposed ? `, ${c.rules.proposed} waiting for your yes` : ''}. A bot is getting better when more of its questions are approved and fewer lines are taken off.
      </p>
    </div>
  )
}
