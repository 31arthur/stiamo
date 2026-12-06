import { useState } from 'react'
import { AlertTriangle, Bot, CalendarClock, Clock, ListChecks, Mail, MessageCircle } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Spinner } from '@/components/ui/spinner'
import type { DeskBot, DeskEntry, DeskGroup } from '@/domain/ai/AgentApi'
import { WORKSPACES, isScope } from '@/domain/shared/workspace'
import type { WorkspaceId } from '@/domain/shared/workspace'
import { cn } from '@/lib/utils'
import { ago } from '@/presentation/agents/format'
import { useBotDesk, useBots } from '@/presentation/agents/useAgent'
import { EmptyState, PageHeader, Section } from '@/presentation/components/layout'
import { ItemRow } from '@/presentation/components/ItemRow'

/** The four groups of a desk, in the order they are shown, with what each means. */
const GROUPS: { id: DeskGroup; title: string; description: string; empty: string }[] = [
  { id: 'waiting', title: 'Waiting on you', description: 'Questions, plans and mail alerts this bot asked and nobody answered.', empty: 'Nothing is waiting for an answer.' },
  { id: 'walking', title: 'Walking list', description: 'What Chittu will walk you through, one thing at a time.', empty: 'No list is being walked.' },
  { id: 'scheduled', title: 'Scheduled', description: 'What this bot sends by itself, and when.', empty: 'Nothing is scheduled.' },
  { id: 'failed', title: 'Did not arrive', description: 'Messages from the last day that Telegram did not take.', empty: 'Everything reached you.' },
]

const KIND: Record<DeskEntry['kind'], { label: string; icon: LucideIcon }> = {
  proposal: { label: 'Question', icon: MessageCircle },
  plan: { label: 'Plan', icon: CalendarClock },
  alert: { label: 'Mail alert', icon: Mail },
  walking: { label: 'On the list', icon: ListChecks },
  schedule: { label: 'Scheduled', icon: Clock },
  delivery: { label: 'Not delivered', icon: AlertTriangle },
}

/** "S&B · mail alerts"; the general bot, which sees every workspace, is "All workspaces". */
function describe(b: DeskBot) {
  const ws = b.workspace && b.workspace in WORKSPACES ? WORKSPACES[b.workspace as WorkspaceId].short : null
  return ws ? `${ws} · ${b.roleLabel.toLowerCase()}` : 'All workspaces'
}

function BotButton({ bot, selected, onSelect }: { bot: DeskBot; selected: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn('flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors', selected ? 'border-foreground/40 bg-muted/60' : 'hover:bg-muted/30', !bot.paired && 'opacity-70')}
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-muted">
        <Bot className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{bot.name}</span>
        <span className="block truncate text-xs text-muted-foreground">{bot.paired ? describe(bot) : `${describe(bot)} · not paired yet`}</span>
      </span>
      {bot.total > 0 && <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium tabular-nums', bot.counts.failed > 0 ? 'bg-destructive/10 text-destructive' : 'bg-foreground text-background')}>{bot.total}</span>}
    </button>
  )
}

function Line({ e }: { e: DeskEntry }) {
  const kind = KIND[e.kind]
  const ws = e.workspace && isScope(e.workspace) && e.workspace !== 'all' ? (e.workspace as WorkspaceId) : undefined
  const parts = [e.state, e.source, e.since ? ago(e.since) : ''].filter(Boolean)
  return (
    <ItemRow icon={kind.icon} workspace={ws} title={e.title} late={e.group === 'failed'} reason={[e.why, parts.join(' · ')].filter(Boolean).join(' — ')} />
  )
}

function Desk({ id }: { id: string }) {
  const { data, isLoading, error } = useBotDesk(id)
  if (isLoading) return <Spinner label="Looking at this bot" />
  if (error || !data) return <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-3.5 py-2.5 text-sm">{error instanceof Error ? error.message : 'This bot’s desk couldn’t be read.'}</p>
  return (
    <div className="grid gap-5">
      {GROUPS.map((g) => {
        const lines = data.groups[g.id]
        if (lines.length === 0 && g.id !== 'waiting') return null
        return (
          <Section key={g.id} title={`${g.title}${lines.length ? ` · ${lines.length}` : ''}`} description={g.description}>
            {lines.length === 0 ? (
              <p className="px-3.5 py-3 text-sm text-muted-foreground">{g.empty}</p>
            ) : (
              <div className="grid divide-y">
                {lines.map((e) => (
                  <Line key={`${e.kind}:${e.id}`} e={e} />
                ))}
              </div>
            )}
          </Section>
        )
      })}
    </div>
  )
}

/**
 * One desk per Telegram bot: what it is holding for you right now, from every place it lives (proposals, plans, mail alerts, Chittu's list, what it
 * will send by itself, what failed). Read only for now; clearing and teaching come next.
 */
export function BotsPage() {
  const { data: bots, isLoading, error } = useBots()
  const [chosen, setChosen] = useState<string | null>(null)
  const selected = bots?.find((b) => b.id === chosen) ?? bots?.find((b) => b.total > 0) ?? bots?.[0]
  return (
    <>
      <PageHeader eyebrow="Bots" title="Bot desks" description="Each bot, and everything it is holding for you right now, so you can see why it says what it says." />
      {isLoading ? (
        <Spinner label="Finding your bots" />
      ) : error ? (
        <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-3.5 py-2.5 text-sm">{error instanceof Error ? error.message : 'The bots couldn’t be listed. The agent service needs to be deployed.'}</p>
      ) : !bots || bots.length === 0 || !selected ? (
        <EmptyState title="No bots yet">Connect a Telegram bot from the Assistant page (On your phone) and its desk will appear here.</EmptyState>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[18rem_1fr]">
          <div className="grid content-start gap-2">
            {bots.map((b) => (
              <BotButton key={b.id} bot={b} selected={b.id === selected.id} onSelect={() => setChosen(b.id)} />
            ))}
          </div>
          <Desk id={selected.id} />
        </div>
      )}
    </>
  )
}
