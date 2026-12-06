import type { AgentSummary, TeamMember } from '@/domain/ai/AgentApi'

export const CHITTU_ID = 'chittu'

/** A member of Chittu's team with the agent behind it (its model, its page), when that agent is listed. */
export interface Lane extends TeamMember {
  agent?: AgentSummary
}

/** Chittu, its lanes in the team's order, and every other agent. Before the team is known, everything is "the rest" and nothing is hidden. */
export function splitAgents(agents: AgentSummary[], team: TeamMember[] | undefined): { chittu?: AgentSummary; lanes: Lane[]; rest: AgentSummary[] } {
  const chittu = agents.find((a) => a.id === CHITTU_ID)
  if (!team || !chittu) return { chittu, lanes: [], rest: agents.filter((a) => a.id !== CHITTU_ID || !team) }
  const inTeam = new Set(team.map((t) => t.agentId))
  return {
    chittu,
    lanes: team.map((t) => ({ ...t, agent: agents.find((a) => a.id === t.agentId) })),
    rest: agents.filter((a) => a.id !== CHITTU_ID && !inTeam.has(a.id)),
  }
}

/** The ids to send as `off` after one lane is switched. */
export function offAfter(team: TeamMember[], agentId: string, on: boolean): string[] {
  return team.filter((t) => (t.agentId === agentId ? !on : !t.on)).map((t) => t.agentId)
}

/** Whether some of these runs were going at the same time (the team was asked together, not one after another). */
export function ranTogether(runs: { startedAt: string; durationMs: number }[]): boolean {
  const spans = runs.map((r) => [Date.parse(r.startedAt), Date.parse(r.startedAt) + r.durationMs] as const).sort((a, b) => a[0] - b[0])
  return spans.some((s, i) => i > 0 && s[0] < spans[i - 1]![1])
}

/** How many cards each agent has made that are still waiting for your yes (by agent id): what each of the team is holding for you. */
export function holdingBy(proposals: { agentId: string }[]): Record<string, number> {
  const n: Record<string, number> = {}
  for (const p of proposals) n[p.agentId] = (n[p.agentId] ?? 0) + 1
  return n
}
