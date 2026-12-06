import { useEffect } from 'react'

const APP = 'Stiamo'

/** Sets the browser tab title, e.g. "Mehta Textiles v. Coastal Freight · Stiamo". */
export function useDocumentTitle(title: string | undefined) {
  useEffect(() => {
    if (title !== undefined) document.title = title ? `${title} · ${APP}` : APP
  }, [title])
}

export const SECTION_TITLES: Record<string, string> = {
  overview: 'Overview',
  agents: 'Agents',
  today: 'Today',
  calendar: 'Calendar',
  tasks: 'Tasks',
  'follow-ups': 'Follow-ups',
  meetings: 'Meetings & appointments',
  cases: 'Cases',
  mail: 'Mail',
  contacts: 'Contacts',
  insights: 'Insights',
  needs: 'Needs me',
  actions: 'To do',
  rapport: 'Rapport',
  campaigns: 'Campaigns',
  bots: 'Bot desks',
  review: 'The week',
  setup: 'Setup and health',
  attention: 'Attention',
  news: 'News',
  pages: 'Workspace pages',
  letters: 'Letters',
  diary: 'Case diary',
  counsel: 'Counsel',
  clients: 'Clients',
  projects: 'Projects',
  plans: 'Action plans',
  goals: 'Goals',
}
