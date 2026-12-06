import { useMemo, useState } from 'react'
import { Check, CircleCheck, Flag, Moon, Sunrise } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { ActionItem, DayCapacity, DayState } from '@/domain/ai/AgentApi'
import { cn } from '@/lib/utils'
import { Spinner } from '@/components/ui/spinner'
import { useDayActions } from './useDay'

/** "3h 20m", "45m". */
function minutesText(m: number) {
  const h = Math.floor(m / 60)
  const r = Math.round(m % 60)
  return h ? (r ? `${h}h ${r}m` : `${h}h`) : `${r}m`
}

/** What is left to do today against what is left of the day. A day that cannot hold its work says by how much, so something has to move. */
function CapacityBar({ capacity: c }: { capacity: DayCapacity }) {
  const total = Math.max(c.freeMinutes, c.plannedMinutes, 1)
  const tone = c.state === 'over' ? 'bg-destructive' : c.state === 'tight' ? 'bg-warning' : 'bg-success'
  return (
    <div className="grid gap-1.5" role="img" aria-label={`${minutesText(c.plannedMinutes)} to do, ${minutesText(c.freeMinutes)} free`}>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div className={cn('h-full rounded-full transition-all', tone)} style={{ width: `${Math.min(100, (c.plannedMinutes / total) * 100)}%` }} />
      </div>
      <p className={cn('text-xs', c.state === 'over' ? 'font-medium text-destructive' : 'text-muted-foreground')}>
        {minutesText(c.plannedMinutes)} to do · {minutesText(c.freeMinutes)} left in the day
        {c.state === 'over' && ` · ${minutesText(c.overBy)} too much: move something to tomorrow`}
        {c.state === 'tight' && ' · nearly full'}
      </p>
    </div>
  )
}

/**
 * The ritual strip: start the day by choosing up to three things that must happen, see how much the day can hold, and close it with how it went.
 * One card, and it changes with the day: not started, in progress, closed.
 */
export function DayStrip({ day, candidates }: { day: DayState; candidates: ActionItem[] }) {
  const { start, close } = useDayActions()
  const [choosing, setChoosing] = useState(false)
  const [picked, setPicked] = useState<string[]>([])
  const max = day.limits.mustDo
  const options = useMemo(() => candidates.filter((i) => !['meeting', 'hearing', 'event'].includes(i.kind)).slice(0, 12), [candidates])
  const toggle = (ref: string) => setPicked((p) => (p.includes(ref) ? p.filter((r) => r !== ref) : p.length < max ? [...p, ref] : p))

  if (day.closedAt && day.summary) {
    return (
      <section aria-label="Day closed" className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border bg-card/80 px-4 py-3">
        <Moon className="size-4 text-muted-foreground" />
        <p className="text-sm">
          <span className="font-medium">Day closed.</span> {day.summary.done} finished
          {day.summary.mustTotal > 0 && `, ${day.summary.mustDone} of ${day.summary.mustTotal} must-dos`}
          {day.summary.carried > 0 ? `, ${day.summary.carried} carried to tomorrow` : ', nothing carried'}.
        </p>
        <Button variant="ghost" size="xs" className="ml-auto" disabled={start.isPending} onClick={() => start.mutate(day.mustDo.map((m) => m.ref))}>
          Reopen
        </Button>
      </section>
    )
  }

  if (day.startedAt) {
    return (
      <section aria-label="Today’s must-dos" className="mb-6 grid gap-3 rounded-2xl border bg-card/80 p-4">
        <header className="flex items-center gap-2">
          <Flag className="size-4" />
          <h2 className="text-sm font-semibold">Today must happen</h2>
          <Button variant="outline" size="xs" className="ml-auto" disabled={close.isPending} onClick={() => close.mutate()}>
            {close.isPending ? <Spinner size="xs" tone="current" decorative /> : <Moon />} Close the day
          </Button>
        </header>
        {day.mustDo.length === 0 ? (
          <p className="text-sm text-muted-foreground">No must-dos were chosen. That is allowed: the day is just the list.</p>
        ) : (
          <ul className="grid gap-1.5">
            {day.mustDo.map((m) => (
              <li key={m.ref} className="flex items-center gap-2 text-sm">
                <span className={cn('grid size-5 place-items-center rounded-full border', m.state === 'done' ? 'border-success bg-success/15 text-success' : 'text-transparent')}>
                  <Check className="size-3" />
                </span>
                <span className={cn(m.state !== 'open' && 'text-muted-foreground line-through')}>{m.title}</span>
                {m.state === 'dropped' && <span className="text-xs text-muted-foreground">dropped</span>}
              </li>
            ))}
          </ul>
        )}
        <CapacityBar capacity={day.capacity} />
      </section>
    )
  }

  return (
    <section aria-label="Start the day" className="mb-6 grid gap-3 rounded-2xl border bg-card/80 p-4">
      <header className="flex items-center gap-2">
        <Sunrise className="size-4" />
        <h2 className="text-sm font-semibold">Start the day</h2>
        {!choosing && (
          <Button size="xs" className="ml-auto" onClick={() => setChoosing(true)}>
            Choose what must happen
          </Button>
        )}
      </header>
      <CapacityBar capacity={day.capacity} />
      {choosing && (
        <>
          <p className="text-xs text-muted-foreground">Choose up to {max}. The rest is the list, and can wait.</p>
          {options.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing is open to choose from.</p>
          ) : (
            <ul className="grid gap-1">
              {options.map((i) => {
                const on = picked.includes(i.ref)
                return (
                  <li key={i.ref}>
                    <button type="button" aria-pressed={on} onClick={() => toggle(i.ref)} className={cn('flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors', on ? 'border-foreground bg-muted/60' : 'hover:bg-muted/30')}>
                      <CircleCheck className={cn('size-4', on ? 'text-foreground' : 'text-muted-foreground/40')} />
                      <span className="min-w-0 flex-1 truncate">{i.title}</span>
                      {!!i.daysLate && <span className="text-xs text-destructive">{i.daysLate}d late</span>}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
          <div className="flex gap-2">
            <Button size="sm" disabled={start.isPending} onClick={() => start.mutate(picked, { onSuccess: () => setChoosing(false) })}>
              {picked.length === 0 ? 'Start with no must-dos' : `Start with ${picked.length}`}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setChoosing(false)}>
              Not yet
            </Button>
          </div>
        </>
      )}
    </section>
  )
}
