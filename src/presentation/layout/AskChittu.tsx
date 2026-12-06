import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowUp, ExternalLink, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Spinner } from '@/components/ui/spinner'
import type { ConversationTurn } from '@/domain/ai/AgentApi'
import { useAgentAvailable } from '@/presentation/agents/useAgent'
import { TurnView } from '@/presentation/assistant/AssistantThread'
import { ASSISTANT_ID } from '@/presentation/assistant/useChatAgents'
import { useConversationActions } from '@/presentation/assistant/useConversations'
import { useWorkspaceFilter } from '@/presentation/app/workspaceFilter'
import { toast } from '@/presentation/notifications/toast'
import { Link } from '@/presentation/routing'

/**
 * One line to ask Chittu anything, on every page. The answer opens in a sheet at the side with its cards, so you never leave what you were doing; a follow-up goes in the same
 * chat, and "Open in Assistant" carries it on as a full page. It is the same chat as the Assistant's (and Telegram's), not a second one.
 */
export function AskChittu() {
  const available = useAgentAvailable()
  const { scope } = useWorkspaceFilter()
  const actions = useConversationActions()
  const [text, setText] = useState('')
  const [open, setOpen] = useState(false)
  const [turns, setTurns] = useState<{ question: string; turn?: ConversationTurn }[]>([])
  const [chat, setChat] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  if (!available) return null

  async function ask(e?: FormEvent) {
    e?.preventDefault()
    const message = text.trim()
    if (!message || busy) return
    setText('')
    setOpen(true)
    setBusy(true)
    setTurns((t) => [...t, { question: message }])
    try {
      const id = chat ?? (await actions.start(ASSISTANT_ID, scope)).id
      setChat(id)
      const turn = await actions.say(id, message)
      setTurns((t) => t.map((x, i) => (i === t.length - 1 ? { ...x, turn } : x)))
    } catch (err) {
      setTurns((t) => t.slice(0, -1))
      toast.error('Chittu couldn’t answer', { description: err instanceof Error ? err.message : undefined })
    } finally {
      setBusy(false)
    }
  }

  function fresh() {
    setTurns([])
    setChat(null)
    setOpen(false)
    input.current?.focus()
  }

  return (
    <>
      <form onSubmit={(e) => void ask(e)} role="search" aria-label="Ask Chittu" className="flex items-center gap-2 rounded-full border bg-background/80 py-1 pr-1 pl-3.5 shadow-float focus-within:ring-3 focus-within:ring-ring/20">
        <Sparkles className="size-4 shrink-0 text-muted-foreground" />
        <input ref={input} value={text} onChange={(e) => setText(e.target.value)} aria-label="Ask Chittu" placeholder="Ask Chittu: what’s on tomorrow, who do I owe a call…" className="h-8 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
        {turns.length > 0 && !open && (
          <Button type="button" variant="ghost" size="xs" onClick={() => setOpen(true)}>
            Last answer
          </Button>
        )}
        <Button type="submit" size="icon-sm" className="rounded-full" aria-label="Ask" disabled={!text.trim() || busy}>
          {busy ? <Spinner size="xs" tone="current" decorative /> : <ArrowUp />}
        </Button>
      </form>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="w-full gap-0 overflow-y-auto p-0 sm:max-w-xl">
          <SheetHeader className="border-b px-5 py-4">
            <SheetTitle className="flex items-center gap-2 text-base">
              <Sparkles className="size-4" /> Chittu
            </SheetTitle>
            <SheetDescription>
              {chat ? (
                <Link to={`/assistant/${chat}`} className="inline-flex items-center gap-1 underline-offset-2 hover:underline">
                  Open in Assistant <ExternalLink className="size-3" />
                </Link>
              ) : (
                'Asking…'
              )}
            </SheetDescription>
          </SheetHeader>
          <div className="grid flex-1 content-start gap-6 p-5">
            {turns.map((t, i) =>
              t.turn ? (
                <TurnView key={t.turn.id} turn={t.turn} />
              ) : (
                <div key={i} className="grid gap-3">
                  <p className="ml-auto max-w-[85%] rounded-2xl bg-muted px-3.5 py-2 text-sm">{t.question}</p>
                  <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
                    <Spinner size="xs" decorative /> Chittu is asking the team…
                  </p>
                </div>
              ),
            )}
          </div>
          <form onSubmit={(e) => void ask(e)} className="sticky bottom-0 flex items-center gap-2 border-t bg-background px-5 py-3">
            <input value={text} onChange={(e) => setText(e.target.value)} aria-label="Ask a follow-up" placeholder="Ask a follow-up…" className="h-9 min-w-0 flex-1 rounded-full border bg-background px-3.5 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30" />
            <Button type="submit" size="icon-sm" className="rounded-full" aria-label="Ask" disabled={!text.trim() || busy}>
              {busy ? <Spinner size="xs" tone="current" decorative /> : <ArrowUp />}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={fresh} disabled={busy}>
              New chat
            </Button>
          </form>
        </SheetContent>
      </Sheet>
    </>
  )
}
