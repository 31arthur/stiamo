import { useMemo, useState } from 'react'
import { CalendarClock, MessageCircle, CalendarPlus, Check, Gavel, ListChecks, Mail, Phone, Sunrise, Users, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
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
import { GROUPS, useActionItems, useActOnItem, useWaiting } from './useActionItems'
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
  const shown = useMemo(() => Object.fromEntries(GROUPS.map((g) => [g, groups[g].filter((i) => kind === 'all' || i.kind === kind)])) as typeof groups, [groups, kind])
  const flat = useMemo(() => GROUPS.flatMap((g) => shown[g]), [shown])
  const keys = useListKeys(flat, {
    d: (i) => canChange(i) && act({ ref: i.ref, action: 'complete' }),
    t: (i) => canChange(i) && act({ ref: i.ref, action: 'move', to: 'tomorrow' }),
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

function ActionRow({ item: i, ...rest }: { item: ActionItem } & Record<`data-${string}`, unknown> & { onMouseDown?: () => void }) {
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
              { key: 'tomorrow', label: 'Tomorrow', icon: <Sunrise />, onSelect: () => act({ ref: i.ref, action: 'move', to: 'tomorrow' }) },
              { key: 'drop', label: 'Drop it', icon: <X />, separatorBefore: true, onSelect: () => act({ ref: i.ref, action: 'cancel' }) },
            ]
          : []
      }
    >
      {i.draft && <p className="mt-0.5 line-clamp-2 text-xs">{i.draft}</p>}
    </ItemRow>
  )
}
