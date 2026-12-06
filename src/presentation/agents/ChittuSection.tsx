import { ChevronRight, Sparkles } from 'lucide-react'
import { toast } from '@/presentation/notifications/toast'
import type { AgentSummary, ChittuState } from '@/domain/ai/AgentApi'
import { cn } from '@/lib/utils'
import { Switch } from '@/presentation/components/Switch'
import { Link } from '@/presentation/routing'
import { ago, compact, money } from './format'
import { offAfter, splitAgents } from './team'
import type { Lane } from './team'
import { useAgentAction, useAgentStats } from './useAgent'

/** Chittu at the top of the agents, and under it one lane for each of the team it asks: what it is for, its model, how it has been doing, and whether Chittu may ask it. */
export function ChittuSection({ agents, state }: { agents: AgentSummary[]; state: ChittuState }) {
  const { chittu, lanes } = splitAgents(agents, state.team)
  const change = useAgentAction((agent, c: { enabled?: boolean; off?: string[] }) => agent.setChittu(c))
  if (!chittu) return null
  const toggle = (c: { enabled?: boolean; off?: string[] }) => void change.run(c).catch(() => toast.error('Couldn’t change that'))
  return (
    <section aria-label="Chittu and its team" className="grid gap-3">
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card/80 p-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-foreground text-background">
          <Sparkles className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">{chittu.name}</h2>
          <p className="text-sm text-muted-foreground">
            {state.enabled ? 'Answers your messages: asks the team below, at the same time, and gives one answer.' : 'Off. The assistant that picks one agent still answers. Turn it on and Chittu takes over, asking the team.'}
          </p>
          <p className={cn('mt-0.5 text-xs', chittu.selection ? 'text-muted-foreground' : 'text-warning')}>Model: {chittu.selection?.modelId || 'not chosen'}</p>
        </div>
        <Link to={`/agents/${chittu.id}`} className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
          Open <ChevronRight className="size-4" />
        </Link>
        <Switch checked={state.enabled} onChange={(on) => toggle({ enabled: on })} label="Chittu answers" disabled={change.pending} />
      </div>
      <ul className={cn('grid gap-3 md:grid-cols-2 xl:grid-cols-3', !state.enabled && 'opacity-60')}>
        {lanes.map((l) => (
          <li key={l.agentId}>
            <LaneCard lane={l} onSwitch={(on) => toggle({ off: offAfter(state.team, l.agentId, on) })} busy={change.pending} />
          </li>
        ))}
      </ul>
    </section>
  )
}

function LaneCard({ lane, onSwitch, busy }: { lane: Lane; onSwitch: (on: boolean) => void; busy: boolean }) {
  const stats = useAgentStats(lane.agentId)
  const s = stats.data
  return (
    <div className={cn('flex h-full flex-col gap-3 rounded-2xl border bg-card/80 p-4', !lane.on && 'opacity-70')}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold">{lane.name}</h3>
          <p className="line-clamp-2 text-sm text-muted-foreground">{lane.about}</p>
        </div>
        <Switch checked={lane.on} onChange={onSwitch} label={`Chittu may ask ${lane.name}`} disabled={busy} />
      </div>
      <dl className="mt-auto grid grid-cols-4 gap-2 border-t pt-3 text-xs">
        <Fact label="Last asked" value={s?.lastRun ? ago(s.lastRun.startedAt) : '—'} />
        <Fact label="Runs, 30 days" value={s ? compact(s.runs) : '—'} />
        <Fact label="Cost" value={s ? money(s.cost) : '—'} />
        <Fact label="Model" value={lane.agent?.selection?.modelId || 'Not chosen'} warn={!!lane.agent && !lane.agent.selection} />
      </dl>
      {lane.agent && (
        <Link to={`/agents/${lane.agent.id}`} className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground">
          Open {lane.name} <ChevronRight className="size-3.5" />
        </Link>
      )}
    </div>
  )
}

function Fact({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn('truncate font-medium tabular-nums', warn && 'text-warning')}>{value}</dd>
    </div>
  )
}
