import type { BriefingHit } from '@/domain/ai/AgentApi'

/** Chittu's team as a plan from briefs names them, in the order they are shown. */
export const SOURCES = ['Calendar', 'Doer', 'People', 'Inbox'] as const
export type Source = (typeof SOURCES)[number]

/** What each of the team put in a plan: how many things, and for Doer, People and Inbox what kind. Nothing for a plan that doesn't say who each thing is from. */
export function attribution(card: Pick<BriefingHit, 'sections'>): { source: Source; count: number }[] {
  const n = new Map<string, number>()
  for (const s of card.sections) for (const i of s.items) if (i.by) n.set(i.by, (n.get(i.by) ?? 0) + 1)
  return SOURCES.filter((s) => n.has(s)).map((source) => ({ source, count: n.get(source)! }))
}

/** "Calendar 3 · Doer 5": the line under a plan's headline. */
export const attributionLine = (card: Pick<BriefingHit, 'sections'>): string => attribution(card).map((a) => `${a.source} ${a.count}`).join(' · ')
