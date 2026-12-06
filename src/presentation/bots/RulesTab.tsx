import { useState } from 'react'
import { BellOff, CalendarOff, Check, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import type { DeskRule } from '@/domain/ai/AgentApi'
import { useBotRules, useRuleActions } from '@/presentation/agents/useAgent'
import { EmptyState, Section } from '@/presentation/components/layout'

function Proposed({ rule, onApprove, onDismiss, busy }: { rule: DeskRule; onApprove: (text: string) => void; onDismiss: () => void; busy: boolean }) {
  const [text, setText] = useState(rule.text)
  return (
    <li className="grid gap-2 px-4 py-3">
      <Input value={text} onChange={(e) => setText(e.target.value)} maxLength={300} aria-label="The rule, in words" />
      <p className="text-xs text-muted-foreground">
        {rule.evidence > 1 ? `Proposed because you took off ${rule.evidence} like this.` : 'Proposed because you said never.'}
        {rule.kind === 'mute_sender' && rule.sender ? ` It also stops mail alerts about ${rule.sender}.` : ''}
        {rule.kind === 'mute_plan' ? ' It also stops the evening plan for this workspace.' : ''}
      </p>
      <div className="flex gap-2">
        <Button size="xs" disabled={busy || !text.trim()} onClick={() => onApprove(text)}>
          <Check /> Teach it
        </Button>
        <Button size="xs" variant="ghost" disabled={busy} onClick={onDismiss}>
          <X /> Not this
        </Button>
      </div>
    </li>
  )
}

/** What this bot has been taught, in words you can read: the rules it proposes (read, change, then approve or refuse) and the ones it follows. */
export function RulesTab({ channelId }: { channelId: string }) {
  const { data, isLoading, error } = useBotRules(channelId)
  const { approve, dismiss, forget } = useRuleActions(channelId)
  if (isLoading) return <Spinner label="Reading the rules" />
  if (error || !data) return <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-3.5 py-2.5 text-sm">{error instanceof Error ? error.message : 'The rules couldn’t be read.'}</p>
  const proposed = data.filter((r) => r.status === 'proposed')
  const taught = data.filter((r) => r.status === 'approved')
  const busy = approve.isPending || dismiss.isPending || forget.isPending
  return (
    <div className="grid gap-5">
      {proposed.length > 0 && (
        <Section title={`Proposed · ${proposed.length}`} description="The bot noticed a pattern in what you take off. Nothing changes until you say yes." bodyClassName="p-0">
          <ul className="grid divide-y">
            {proposed.map((r) => (
              <Proposed key={r.id} rule={r} busy={busy} onApprove={(text) => approve.mutate({ id: r.id, text })} onDismiss={() => dismiss.mutate(r.id)} />
            ))}
          </ul>
        </Section>
      )}
      <Section title={`Taught${taught.length ? ` · ${taught.length}` : ''}`} description="What this bot follows. These are written into its instructions, the same for any model." bodyClassName="p-0">
        {taught.length === 0 ? (
          <p className="px-4 py-3 text-sm text-muted-foreground">Nothing yet. Take a line off the desk and say why; after a few of the same, a rule is proposed here.</p>
        ) : (
          <ul className="grid divide-y">
            {taught.map((r) => (
              <li key={r.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                {r.kind === 'mute_sender' && <BellOff className="size-4 shrink-0 text-muted-foreground" aria-label="Stops alerts" />}
                {r.kind === 'mute_plan' && <CalendarOff className="size-4 shrink-0 text-muted-foreground" aria-label="Stops the evening plan" />}
                <span className="min-w-0 flex-1">{r.text}</span>
                <Button variant="ghost" size="icon-xs" aria-label="Forget this rule" disabled={busy} onClick={() => forget.mutate(r.id)}>
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Section>
      {proposed.length === 0 && taught.length === 0 && <EmptyState title="No rules yet">The four answers when you take a line off: not for this bot, already done, wrong time, never ask me this.</EmptyState>}
    </div>
  )
}
