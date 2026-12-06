import { useMemo, useState } from 'react'
import { CalendarClock, MessageCircle, CalendarPlus, Check, Gavel, HandHelping, ListChecks, Mail, Phone, Sunrise, Users, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import type { ActionItem } from '@/domain/ai/AgentApi'
import { WORKSPACES } from '@/domain/shared/workspace'
import type { WorkspaceId } from '@/domain/shared/workspace'
import { cn } from '@/lib/utils'
import { useWorkspaceFilter } from '@/presentation/app/workspaceFilter'
import { ItemRow } from '@/presentation/components/ItemRow'
import { PageHeader } from '@/presentation/components/layout'
import { useListKeys } from '@/presentation/components/listKeys'
import { Link } from '@/presentation/routing'
import { PlanRow, ProposalRow } from '@/presentation/needs/NeedsPage'
import { DayStrip } from './DayStrip'
import { GROUPS, useActionItems, useActOnItem, useWaiting } from './useActionItems'
import { useDay, useDayActions } from './useDay'
import type { Group } from './useActionItems'

const META: Record<Group, { title: string; hint: string; tone: string }> = {
  late: { title: 'Late', hint: 'the day has passed', tone: 'text-destructive' },
  today: { title: 'Today', hint: 'on today’s list or due today', tone: '' },
  soon: { title: 'This week', hint: 'the next seven days', tone: '' },
  later: { title: 'Later', hint: 'further ahead', tone: 'text-muted-foreground' },
  unplaced: { title: 'No day yet', hint: 'not placed anywhere', tone: 'text-muted-foreground' },
}

const KIND: Record<string, { label: string; icon: LucideIcon }> = {
  task: { label: 'Task', icon: ListChecks },
  call: { label: 'Call', icon: Phone },
  message: { label: 'Message', icon: Mail },
  mail: { label: 'Mail', icon: Mail },
  meeting: { label: 'Meeting', icon: Users },
  hearing: { label: 'Hearing', icon: Gavel },
  event: { label: 'Event', icon: CalendarClock },
}

/** Every open action item, from every workspace, in one shape and one list: tasks, calls, messages, meetings, hearings, events and the mail that needs you. */
export function ActionItemsPage() {
  const { scope } = useWorkspaceFilter()
  const { items, groups, loading, error } = useActionItems()
  const { proposals, plans, total: waiting } = useWaiting()
  const total = items.length + waiting
  const { act } = useActOnItem()
  // The list as it is read top to bottom, so j and k walk it in the order you see it.
  const [chosen, setKind] = useState<string>('all')
  const kinds = useMemo(() => Object.entries(items.reduce<Record<string, number>>((n, i) => ({ ...n, [i.kind]: (n[i.kind] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]), [items])
  const kind = kinds.some(([k]) => k === chosen) ? chosen : 'all' // a kind that has run out is no longer a filter
  const { data: day } = useDay()
  const limit = day?.limits.carry ?? 3
  const { handOver, bulk } = useDayActions()
  const [handing, setHanding] = useState<ActionItem | null>(null)
  const [to, setTo] = useState('')
  // What has been carried too often must be decided, not carried again: it leaves the day's groups and waits at the top.
  const stuck = useMemo(() => items.filter((i) => (i.carried ?? 0) >= limit && canChange(i) && (kind === 'all' || i.kind === kind)), [items, limit, kind])
  const stuckRefs = useMemo(() => new Set(stuck.map((i) => i.ref)), [stuck])
  const shown = useMemo(() => Object.fromEntries(GROUPS.map((g) => [g, groups[g].filter((i) => (kind === 'all' || i.kind === kind) && !stuckRefs.has(i.ref))])) as typeof groups, [groups, kind, stuckRefs])
  const flat = useMemo(() => [...stuck, ...GROUPS.flatMap((g) => shown[g])], [stuck, shown])
  const keys = useListKeys(flat, {
    d: (i) => canChange(i) && act({ ref: i.ref, action: 'complete' }),
    t: (i) => canChange(i) && (i.carried ?? 0) < limit && act({ ref: i.ref, action: 'move', to: 'tomorrow' }),
    x: (i) => canChange(i) && act({ ref: i.ref, action: 'cancel' }),
  })
  const place = new Map(flat.map((i, n) => [i.ref, n]))

  return (
    <>
      <PageHeader
        eyebrow={scope === 'all' ? 'All workspaces' : WORKSPACES[scope].name}
        title="To do"
        description={total === 0 ? 'Nothing is open.' : `${items.length} open ${items.length === 1 ? 'item' : 'items'}${waiting ? `, and ${waiting} waiting for your yes` : ''}. The same list Chittu walks you through on Telegram.`}
      />
      {(scope === 'sb' || scope === 'all') && items.some((i) => i.kind === 'mail') && (
        <p className="mb-4 text-xs text-muted-foreground">
          Mail your agents flagged is in this list too.{' '}
          <Link to="/attention" className="font-medium text-foreground underline-offset-2 hover:underline">
            Review it one by one
          </Link>
        </p>
      )}
      {flat.length > 0 && (
        <p className="mb-4 hidden text-xs text-muted-foreground sm:block">
          <kbd className="rounded border px-1 font-sans">j</kbd> <kbd className="rounded border px-1 font-sans">k</kbd> move · <kbd className="rounded border px-1 font-sans">d</kbd> done · <kbd className="rounded border px-1 font-sans">t</kbd> tomorrow · <kbd className="rounded border px-1 font-sans">x</kbd> drop
        </p>
      )}
      {day && !loading && <DayStrip day={day} candidates={[...groups.late, ...groups.today].filter(canChange)} />}
      {error && (
        <p role="alert" className="mb-4 rounded-xl border border-destructive/30 bg-destructive/5 px-3.5 py-2.5 text-sm">
          {error}
        </p>
      )}
      {loading ? (
        <Spinner label="Loading" />
      ) : total === 0 ? (
        <div className="grid justify-items-center gap-3 rounded-2xl border border-dashed px-4 py-16 text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-success/12 text-success">
            <Check className="size-5" />
          </span>
          <p className="font-display text-3xl">You’re clear</p>
          <p className="max-w-md text-sm text-muted-foreground">New items appear here the moment you or an agent adds one, or a mail needs you.</p>
        </div>
      ) : (
        <div className="grid gap-6">
          {waiting > 0 && (
            <section aria-label="Waiting for your yes" className="grid gap-2">
              <header className="flex items-baseline gap-2 px-1">
                <h2 className="text-sm font-semibold">Waiting for your yes</h2>
                <span className="text-xs text-muted-foreground tabular-nums">{waiting}</span>
                <span className="hidden text-xs text-muted-foreground sm:inline">· something an agent made is ready to save</span>
              </header>
              <ul className="grid divide-y overflow-hidden rounded-2xl border bg-card/80">
                {proposals.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 px-3.5 py-3">
                    <ProposalRow n={{ key: p.id, section: 'approve', kind: 'proposal', item: p }} />
                  </li>
                ))}
                {plans.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 px-3.5 py-3">
                    <PlanRow n={{ key: p.id, section: 'approve', kind: 'plan', item: p }} />
                  </li>
                ))}
              </ul>
            </section>
          )}
          {stuck.length > 0 && (
            <section aria-label="Decide" className="grid gap-2">
              <header className="flex flex-wrap items-baseline gap-2 px-1">
                <h2 className="text-sm font-semibold text-destructive">Decide</h2>
                <span className="text-xs text-muted-foreground tabular-nums">{stuck.length}</span>
                <span className="hidden text-xs text-muted-foreground sm:inline">· put off {limit} times or more: do it, drop it or hand it over</span>
                <Button variant="ghost" size="xs" className="ml-auto" disabled={bulk.isPending} onClick={() => bulk.mutate({ refs: stuck.map((i) => i.ref), action: 'cancel' })}>
                  <X /> Drop all {stuck.length}
                </Button>
              </header>
              {handing && (
                <form
                  className="flex flex-wrap items-center gap-2 rounded-xl border bg-card/80 px-3.5 py-2.5"
                  onSubmit={(e) => {
                    e.preventDefault()
                    handOver.mutate({ ref: handing.ref, to }, { onSuccess: () => { setHanding(null); setTo('') } })
                  }}
                >
                  <span className="min-w-0 flex-1 truncate text-sm">Hand over “{handing.title}” to</span>
                  <Input autoFocus value={to} onChange={(e) => setTo(e.target.value)} placeholder="Name" className="h-8 w-44" maxLength={60} aria-label="Who it is handed to" />
                  <Button size="xs" type="submit" disabled={!to.trim() || handOver.isPending}>
                    Hand over
                  </Button>
                  <Button size="xs" type="button" variant="ghost" onClick={() => setHanding(null)}>
                    Cancel
                  </Button>
                </form>
              )}
              <ul className="grid divide-y overflow-hidden rounded-2xl border border-destructive/30 bg-card/80">
                {stuck.map((i) => (
                  <li key={i.ref}>
                    <ActionRow item={i} stuck onHandOver={() => setHanding(i)} {...keys.rowProps(place.get(i.ref) ?? 0)} />
                  </li>
                ))}
              </ul>
            </section>
          )}
          {kinds.length > 1 && (
            <div role="group" aria-label="Show" className="flex flex-wrap gap-1.5">
              {[['all', items.length] as const, ...kinds].map(([k, n]) => (
                <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={cn('rounded-full border px-3 py-1 text-xs transition-colors', kind === k ? 'border-foreground bg-foreground text-background' : 'text-muted-foreground hover:text-foreground')}>
                  {k === 'all' ? 'All' : k === 'mail' ? 'Mail' : (KIND[k]?.label ?? k) + 's'} <span className="tabular-nums">{n}</span>
                </button>
              ))}
            </div>
          )}
          {GROUPS.map((g) =>
            shown[g].length === 0 ? null : (
              <section key={g} aria-label={META[g].title} className="grid gap-2">
                <header className="flex items-baseline gap-2 px-1">
                  <h2 className={cn('text-sm font-semibold', META[g].tone)}>{META[g].title}</h2>
                  <span className="text-xs text-muted-foreground tabular-nums">{shown[g].length}</span>
                  <span className="hidden text-xs text-muted-foreground sm:inline">· {META[g].hint}</span>
                </header>
                <ul className="grid divide-y overflow-hidden rounded-2xl border bg-card/80">
                  {shown[g].map((i) => (
                    <li key={i.ref}>
                      <ActionRow item={i} {...keys.rowProps(place.get(i.ref) ?? 0)} />
                    </li>
                  ))}
                </ul>
              </section>
            ),
          )}
        </div>
      )}
    </>
  )
}

const canChange = (i: ActionItem) => !i.fixed && i.source !== 'google' && i.kind !== 'hearing'

function ActionRow({ item: i, stuck, onHandOver, ...rest }: { item: ActionItem; stuck?: boolean; onHandOver?: () => void } & Record<`data-${string}`, unknown> & { onMouseDown?: () => void }) {
  const { act, pending } = useActOnItem()
  const k = KIND[i.kind] ?? { label: i.kind, icon: CalendarPlus }
  const when = [i.dayLabel ?? i.day, i.time, i.dueLabel && i.dueLabel !== i.dayLabel ? `due ${i.dueLabel}` : null].filter(Boolean).join(' · ')
  const late = !!i.daysLate && i.daysLate > 0
  const reason = [k.label, when, i.daysLate ? `${i.daysLate} ${i.daysLate === 1 ? 'day' : 'days'} late` : null, i.contact, i.case].filter(Boolean).join(' · ')
  const change = canChange(i)
  return (
    <ItemRow
      {...rest}
      active={rest['data-active'] === true}
      icon={k.icon}
      workspace={i.workspace in WORKSPACES ? (i.workspace as WorkspaceId) : undefined}
      title={i.title}
      badge={
        i.priority === 'urgent' || i.priority === 'high' ? (
          <span className="rounded-full bg-destructive/10 px-1.5 py-0.5 text-[10px] font-medium text-destructive">{i.priority}</span>
        ) : (i.carried ?? 0) > 0 ? (
          <span className="rounded-full bg-warning/15 px-1.5 py-0.5 text-[10px] font-medium text-warning">put off {i.carried}×</span>
        ) : i.fixed ? (
          <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">fixed</span>
        ) : null
      }
      reason={reason}
      late={late}
      primary={change ? { label: i.whatsapp ? 'Sent' : 'Done', icon: <Check />, disabled: pending, onSelect: () => act({ ref: i.ref, action: 'complete' }) } : undefined}
      menu={
        change
          ? [
              ...(i.whatsapp ? [{ key: 'wa', label: 'Open WhatsApp', icon: <MessageCircle />, onSelect: () => window.open(i.whatsapp, '_blank', 'noopener') }] : []),
              ...(stuck ? [{ key: 'hand', label: 'Hand over…', icon: <HandHelping />, onSelect: () => onHandOver?.() }] : [{ key: 'tomorrow', label: 'Tomorrow', icon: <Sunrise />, onSelect: () => act({ ref: i.ref, action: 'move', to: 'tomorrow' }) }]),
              { key: 'drop', label: 'Drop it', icon: <X />, separatorBefore: true, onSelect: () => act({ ref: i.ref, action: 'cancel' }) },
            ]
          : []
      }
    >
      {i.draft && <p className="mt-0.5 line-clamp-2 text-xs">{i.draft}</p>}
    </ItemRow>
  )
}
