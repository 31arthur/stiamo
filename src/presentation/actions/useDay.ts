import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { DayReview, DayState } from '@/domain/ai/AgentApi'
import { useAgentAvailable } from '@/presentation/agents/useAgent'
import { useServices } from '@/presentation/app/services'
import { useUserId } from '@/presentation/data/hooks'
import { toast } from '@/presentation/notifications/toast'

/** Today as it is kept: started or not, what must happen, closed or not, and what the day can hold. */
export function useDay() {
  const { agent } = useServices()
  const userId = useUserId()
  const available = useAgentAvailable()
  return useQuery<DayState>({ queryKey: ['agent', 'day', userId], queryFn: () => agent.day(), enabled: available, staleTime: 15_000, refetchInterval: 60_000, retry: false })
}

/** The week: days started and closed, what was finished, dropped and pushed, and what is stuck. */
export function useDayReview(days = 7) {
  const { agent } = useServices()
  const userId = useUserId()
  const available = useAgentAvailable()
  return useQuery<DayReview>({ queryKey: ['agent', 'day-review', userId, days], queryFn: () => agent.dayReview(days), enabled: available, staleTime: 30_000, retry: false })
}

/** Start the day, close it, hand something over, drop many at once: each refreshes everything that counts, and says what happened. */
export function useDayActions() {
  const { agent } = useServices()
  const client = useQueryClient()
  const refresh = () => void client.invalidateQueries()
  const failed = (e: unknown) => toast.error('Couldn’t do that', { description: e instanceof Error ? e.message : undefined })
  const start = useMutation({ mutationFn: (mustDo: string[]) => agent.startDay(mustDo), onSuccess: () => { refresh(); toast.success('Day started') }, onError: failed })
  const close = useMutation({ mutationFn: () => agent.closeDay(), onSuccess: () => { refresh(); toast.success('Day closed') }, onError: failed })
  const handOver = useMutation({
    mutationFn: (v: { ref: string; to: string }) => agent.handOver(v.ref, v.to),
    onSuccess: (r) => {
      refresh()
      toast.success(r.did, { action: { label: 'Undo', onClick: () => void agent.undoChange(r.changesetId).then(() => agent.actOnItem(r.followUp, 'cancel')).then(refresh).catch(() => toast.error('Couldn’t undo that')) } })
    },
    onError: failed,
  })
  const bulk = useMutation({
    mutationFn: (v: { refs: string[]; action: 'complete' | 'cancel' }) => agent.bulkClose(v.refs, v.action),
    onSuccess: (r, v) => {
      refresh()
      if (!r.changesetId) return toast.info('Nothing could be changed')
      const id = r.changesetId
      toast.success(`${v.action === 'cancel' ? 'Dropped' : 'Finished'} ${r.done}`, { action: { label: 'Undo', onClick: () => void agent.undoChange(id).then(refresh).catch(() => toast.error('Couldn’t undo that')) } })
    },
    onError: failed,
  })
  return { start, close, handOver, bulk }
}
