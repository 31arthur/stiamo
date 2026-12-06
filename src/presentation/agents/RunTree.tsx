import { format, parseISO } from 'date-fns'
import { ArrowUpRight, GitBranch } from 'lucide-react'
import type { RunSummary } from '@/domain/ai/AgentApi'
import { cn } from '@/lib/utils'
import { Link } from '@/presentation/routing'
import { formatMs } from './format'
import { CHITTU_ID, ranTogether } from './team'
import { useAgentSettings } from './useAgent'

/** Where a run sits in the tree: who asked for it (a link up to Chittu's run), and the team it asked (side by side, each a link down to its own run). */
export function RunTree({ parentId, team }: { parentId?: string; team?: RunSummary[] }) {
  const { settings } = useAgentSettings()
  const name = (id: string) => settings?.agents.find((a) => a.id === id)?.name ?? id
  if (!parentId && !team?.length) return null
  return (
    <div className="grid gap-3">
      {parentId && (
        <Link to={`/agents/${CHITTU_ID}/history?run=${encodeURIComponent(parentId)}`} className="inline-flex w-fit items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium hover:border-foreground/30">
          <GitBranch className="size-3.5" /> Asked by {name(CHITTU_ID)} <ArrowUpRight className="size-3.5 text-muted-foreground" />
        </Link>
      )}
      {!!team?.length && (
        <section>
          <h3 className="mb-1.5 text-[11px] font-semibold tracking-widest text-muted-foreground uppercase">
            The team · {team.length} asked{ranTogether(team) ? ', at the same time' : ''}
          </h3>
          <ul className="grid gap-2 sm:grid-cols-2">
            {team.map((c) => (
              <li key={c.id}>
                <Link to={`/agents/${c.agentId}/history?run=${encodeURIComponent(c.id)}`} className="group flex h-full flex-col gap-1 rounded-xl border bg-card/80 p-3 text-left transition-all hover:-translate-y-px hover:border-foreground/20 hover:shadow-float">
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <span className={cn('size-2 shrink-0 rounded-full', c.status === 'ok' ? 'bg-success' : 'bg-destructive')} aria-label={c.status === 'ok' ? 'Succeeded' : 'Failed'} />
                    <span className="min-w-0 flex-1 truncate">{name(c.agentId)}</span>
                    <span className="shrink-0 text-xs font-normal text-muted-foreground">
                      {format(parseISO(c.startedAt), 'HH:mm:ss')} · {formatMs(c.durationMs)}
                    </span>
                  </span>
                  <span className="line-clamp-2 text-xs text-muted-foreground">Asked: {c.input}</span>
                  <span className={cn('line-clamp-3 text-xs', c.error && 'text-destructive')}>{c.error ?? (c.output || 'No answer')}</span>
                  {c.found > 0 && <span className="text-[11px] text-muted-foreground">{c.found} card{c.found === 1 ? '' : 's'} for you to approve</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
