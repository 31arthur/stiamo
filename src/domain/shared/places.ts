import type { WorkspaceScope } from './workspace'

/**
 * The six places the whole app is made of, the same in every workspace. A place is for one thing; the pages inside it are its tabs.
 *
 *   Now     decide what needs you        Day     do the day        Work     the matters of this workspace
 *   People  who you keep up with         Inbox   what came in      Bots     the assistants and their health
 *
 * A workspace changes what is inside Work (Cases for S&B, Projects for FSA, Goals for the rest) and nothing else about the shape.
 */
export type PlaceId = 'now' | 'day' | 'work' | 'people' | 'inbox' | 'bots'

export interface Tab {
  /** The address segment: `/sb/<section>`. */
  section: string
  label: string
  /** An app of its own that opens in a new tab on a computer. */
  app?: boolean
}

export interface Place {
  id: PlaceId
  label: string
  /** Every address segment that belongs to this place, in this scope. */
  tabs: Tab[]
  /** Where the place opens. */
  home: string
}

interface Context {
  scope: WorkspaceScope
  /** With a backend (mail, contacts, the assistants) or only the records on this device. */
  api: boolean
}

const WORK_BY_SCOPE: Record<WorkspaceScope, Tab[]> = {
  sb: [
    { section: 'cases', label: 'Cases' },
    { section: 'diary', label: 'Case diary' },
    { section: 'counsel', label: 'Counsel' },
    { section: 'letters', label: 'Letters' },
  ],
  fsa: [
    { section: 'projects', label: 'Projects' },
    { section: 'clients', label: 'Clients' },
  ],
  personal: [],
  media: [],
  all: [{ section: 'overview', label: 'Overview' }],
}

/** The places of a workspace, in the order they are shown. A place with nothing in it here is left out. */
export function placesOf({ scope, api }: Context): Place[] {
  const common: Tab[] = [
    { section: 'goals', label: 'Goals' },
    { section: 'plans', label: 'Action plans' },
    ...(api ? [{ section: 'stories', label: 'Stories' }, { section: 'cast', label: 'Cast' }] : []),
  ]
  const work = [...WORK_BY_SCOPE[scope], ...common]
  const places: Place[] = [
    {
      id: 'now',
      label: 'Now',
      home: 'actions',
      tabs: [
        { section: 'actions', label: api ? 'To do' : 'Needs me' },
        { section: 'tasks', label: 'Tasks' },
        { section: 'follow-ups', label: 'Follow-ups' },
        { section: 'meetings', label: 'Meetings' },
        ...(api ? [{ section: 'review', label: 'The week' }] : []),
      ],
    },
    {
      id: 'day',
      label: 'Day',
      home: 'today',
      tabs: [
        { section: 'today', label: 'Today' },
        { section: 'calendar', label: 'Calendar' },
      ],
    },
    { id: 'work', label: 'Work', home: work[0].section, tabs: work },
  ]
  if (api) {
    places.push(
      { id: 'people', label: 'People', home: 'contacts', tabs: [{ section: 'contacts', label: 'Contacts' }, { section: 'rapport', label: 'Rapport' }, { section: 'campaigns', label: 'Campaigns' }] },
      {
        id: 'inbox',
        label: 'Inbox',
        home: 'mail',
        tabs: [
          { section: 'mail', label: 'Mail' },
          ...(scope === 'sb' ? [{ section: 'attention', label: 'Needs a look' }, { section: 'news', label: 'News' }] : []),
          { section: 'insights', label: 'Insights' },
        ],
      },
      { id: 'bots', label: 'Bots', home: 'bots', tabs: [{ section: 'bots', label: 'Desks' }, { section: 'setup', label: 'Setup and health' }, { section: 'agents', label: 'Developer', app: true }] },
    )
  }
  return places
}

/** The place an address segment belongs to, or undefined for a page outside them (the assistant, a sign-in). */
export function placeOfSection(places: Place[], section: string): Place | undefined {
  return places.find((p) => p.tabs.some((t) => t.section === section))
}
