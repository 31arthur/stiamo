import { ChevronRight, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ago } from '@/presentation/agents/format'
import { holdingBy } from '@/presentation/agents/team'
import { useAgentStats, useChittu, useWaitingProposals } from '@/presentation/agents/useAgent'
import { Section } from '@/presentation/components/layout'
import { Link } from '@/presentation/routing'

/** Chittu's own desk, first on Bots, with the team under it: whether it answers, and for each of the team whether it may be asked, when it was last, and what it is holding for you. */
export function ChittuDesk() {
  const { data: chittu } = useChittu()
  const waiting = holdingBy(useWaitingProposals().data ?? [])
  if (!chittu) return null
  return (
    <Section title="Chittu and the team" description={chittu.enabled ? 'Chittu answers your messages by asking these, at the same time.' : 'Chittu is off, so the assistant that picks one agent still answers. The team is here for when it is turned on.'} actions={<Link to="/agents" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">Set up <ChevronRight className="size-4" /></Link>} bodyClassName="p-0">
      <ul className="divide-y">
        <li className="flex items-center gap-3 px-3.5 py-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-foreground text-background">
            <Sparkles className="size-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium">Chittu</span>
            <span className="block text-xs text-muted-foreground">The orchestrator: the conversation, the day, the rituals</span>
          </span>
          <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', chittu.enabled ? 'bg-success/12 text-success' : 'bg-muted text-muted-foreground')}>{chittu.enabled ? 'Answering' : 'Off'}</span>
        </li>
        {chittu.team.map((m) => (
          <Member key={m.agentId} agentId={m.agentId} name={m.name} about={m.about} on={m.on} holding={waiting[m.agentId] ?? 0} />
        ))}
      </ul>
    </Section>
  )
}

function Member({ agentId, name, about, on, holding }: { agentId: string; name: string; about: string; on: boolean; holding: number }) {
  const last = useAgentStats(agentId).data?.lastRun
  return (
    <li className={cn('flex items-center gap-3 py-2.5 pr-3.5 pl-12', !on && 'opacity-60')}>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{name}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {about} · {on ? (last ? `last asked ${ago(last.startedAt)}` : 'not asked yet') : 'turned off'}
        </span>
      </span>
      {holding > 0 && (
        <Link to="/attention" className="rounded-full bg-warning/15 px-2 py-0.5 text-xs font-medium text-warning" title="Cards it made that wait for your yes">
          {holding} waiting
        </Link>
      )}
      <Link to={`/agents/${agentId}`} aria-label={`Open ${name}`} className="text-muted-foreground hover:text-foreground">
        <ChevronRight className="size-4" />
      </Link>
    </li>
  )
}
