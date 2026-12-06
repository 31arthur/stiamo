import { useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ActionItem } from '@/domain/ai/AgentApi'
import { useAgentAvailable, useWaitingProposals, useDayPlans } from '@/presentation/agents/useAgent'
import { useWorkspaceFilter } from '@/presentation/app/workspaceFilter'
import { useServices } from '@/presentation/app/services'
import { useToday, useUserId } from '@/presentation/data/hooks'
import { toast } from '@/presentation/notifications/toast'

export const GROUPS = ['late', 'today', 'soon', 'later', 'unplaced'] as const
export type Group = (typeof GROUPS)[number]

/** Which group an item is in, by its day (or the day it is due when it is not placed). */
export function groupOf(i: ActionItem, today: string): Group {
  if (i.daysLate && i.daysLate > 0) return 'late'
  const d = i.day ?? i.due
  if (!d) return 'unplaced'
  if (d <= today) return 'today'
  const ahead = (Date.parse(d) - Date.parse(today)) / 86_400_000
  return ahead <= 7 ? 'soon' : 'later'
}

/** Every open action item, from every workspace (or the one you are in), read from the backend in one shape. */
export function useActionItems() {
  const { agent } = useServices()
  const userId = useUserId()
  const available = useAgentAvailable()
  const { scope, matches } = useWorkspaceFilter()
  const query = useQuery({ queryKey: ['agent', 'action-items', userId], queryFn: () => agent.actionItems(), enabled: available, staleTime: 15_000, refetchInterval: 60_000, retry: false })
  const today = query.data?.today ?? ''
  const items = useMemo(() => (query.data?.items ?? []).filter((i) => scope === 'all' || matches(i.workspace as never)), [query.data, scope, matches])
  const groups = useMemo(() => {
    const by: Record<Group, ActionItem[]> = { late: [], today: [], soon: [], later: [], unplaced: [] }
    for (const i of items) by[groupOf(i, today)].push(i)
    return by
  }, [items, today])
  return { items, groups, today, loading: available && query.isLoading, error: query.error instanceof Error ? query.error.message : null, urgent: groups.late.length > 0 }
}

/**
 * What is waiting for your yes: what agents proposed, and the evening plans nobody has answered yet. A plan belongs to one workspace and to one day: it is
 * shown in its own workspace (or in "all"), and not once its day is over. The page and the sidebar count from this, so they always agree.
 */
export function useWaiting() {
  const { scope, matches } = useWorkspaceFilter()
  const today = useToday()
  const proposals = useWaitingProposals().data ?? []
  const everyPlan = useDayPlans().data?.plans
  const plans = useMemo(
    () => (everyPlan ?? []).filter((p) => p.status === 'proposed' && p.day >= today && (scope === 'all' || !p.workspace || matches(p.workspace as never))),
    [everyPlan, today, scope, matches],
  )
  return { proposals, plans, total: proposals.length + plans.length }
}

/** What the sidebar shows: what is late or today, the mail that needs you, and what is waiting for a yes. */
export function useActionCount() {
  const { groups, items } = useActionItems()
  const waiting = useWaiting().total
  return { total: new Set([...groups.late, ...groups.today, ...items.filter((i) => i.kind === 'mail')].map((i) => i.ref)).size + waiting, urgent: groups.late.length > 0 }
}

/** Done, cancel, move or snooze one item. The answer says what happened, and the toast can undo it. */
export function useActOnItem() {
  const { agent } = useServices()
  const client = useQueryClient()
  const refresh = () => void client.invalidateQueries()
  const m = useMutation({
    mutationFn: (a: { ref: string; action: 'complete' | 'cancel' | 'reopen' | 'move' | 'snooze'; to?: string }) => agent.actOnItem(a.ref, a.action, a.to),
    onSuccess: (r) => {
      refresh()
      toast.success(r.did, r.changesetId ? { action: { label: 'Undo', onClick: () => void agent.undoChange(r.changesetId).then(refresh).catch(() => toast.error('Couldn’t undo that')) } } : undefined)
    },
    onError: (e) => toast.error('Couldn’t do that', { description: e instanceof Error ? e.message : undefined }),
  })
  return { act: m.mutate, pending: m.isPending }
}
