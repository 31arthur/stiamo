import { Check, Moon, Sunrise } from 'lucide-react'
import { Spinner } from '@/components/ui/spinner'
import { WORKSPACES } from '@/domain/shared/workspace'
import type { WorkspaceId } from '@/domain/shared/workspace'
import { cn } from '@/lib/utils'
import { EmptyState, PageHeader, Section, Stat } from '@/presentation/components/layout'
import { Link } from '@/presentation/routing'
import { useDayReview } from './useDay'

const dayName = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short' })

/** The week looked back on: how many days were started and closed, what was finished, dropped and pushed, and what is stuck. */
export function ReviewPage() {
  const { data, isLoading, error } = useDayReview(7)
  return (
    <>
      <PageHeader eyebrow="Now" title="The week" description="Seven days: did you start and close them, what got finished, and what keeps being put off." />
      {isLoading ? (
        <Spinner label="Looking back" />
      ) : error || !data ? (
        <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-3.5 py-2.5 text-sm">{error instanceof Error ? error.message : 'The week couldn’t be read. The agent service needs to be deployed.'}</p>
      ) : (
        <div className="grid gap-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Finished" value={data.totals.done} tone="success" />
            <Stat label="Dropped" value={data.totals.dropped} />
            <Stat label="Put off" value={data.totals.moved + data.totals.snoozed} tone={data.totals.moved + data.totals.snoozed > data.totals.done ? 'warning' : 'default'} />
            <Stat label="Days kept" value={`${data.started} started · ${data.closed} closed`} />
          </div>
          <Section title="Day by day" bodyClassName="p-0">
            <ul className="grid divide-y">
              {data.grid.map((g) => (
                <li key={g.day} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                  <span className="w-10 font-medium">{dayName(g.day)}</span>
                  <span className="w-20 text-xs text-muted-foreground tabular-nums">{g.day.slice(5)}</span>
                  <span className={cn('flex items-center gap-1 text-xs', g.started ? 'text-foreground' : 'text-muted-foreground/50')}>
                    <Sunrise className="size-3.5" /> {g.started ? 'started' : 'not started'}
                  </span>
                  <span className={cn('flex items-center gap-1 text-xs', g.closed ? 'text-foreground' : 'text-muted-foreground/50')}>
                    <Moon className="size-3.5" /> {g.closed ? 'closed' : 'not closed'}
                  </span>
                  <span className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                    {g.mustTotal ? `${g.mustDone ?? 0}/${g.mustTotal} must-dos · ` : ''}
                    <Check className="size-3.5" /> {g.done}
                  </span>
                </li>
              ))}
            </ul>
          </Section>
          <Section title={`Stuck${data.stuckTotal ? ` · ${data.stuckTotal}` : ''}`} description="Put off three times or more. Each has to be done, dropped or handed over." bodyClassName="p-0">
            {data.stuck.length === 0 ? (
              <p className="px-4 py-3 text-sm text-muted-foreground">Nothing is stuck.</p>
            ) : (
              <>
                <ul className="grid divide-y">
                  {data.stuck.map((s) => (
                    <li key={s.ref} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                      <span className="min-w-0 flex-1 truncate">{s.title}</span>
                      {s.workspace in WORKSPACES && <span className="text-xs text-muted-foreground">{WORKSPACES[s.workspace as WorkspaceId].short}</span>}
                      <span className="rounded-full bg-warning/15 px-2 py-0.5 text-xs font-medium text-warning">put off {s.carried}×</span>
                    </li>
                  ))}
                </ul>
                <p className="border-t px-4 py-3 text-sm">
                  <Link to="/actions" className="font-medium underline-offset-2 hover:underline">
                    Decide them on the To do page
                  </Link>
                </p>
              </>
            )}
          </Section>
          {data.started === 0 && <EmptyState title="No day was started this week">Start the day from the To do page: choose up to three things that must happen.</EmptyState>}
        </div>
      )}
    </>
  )
}
