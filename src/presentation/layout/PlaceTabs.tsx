import { placeOfSection, placesOf } from '@/domain/shared/places'
import { cn } from '@/lib/utils'
import { useServices } from '@/presentation/app/services'
import { useWorkspaceFilter } from '@/presentation/app/workspaceFilter'
import { OpenApp } from '@/presentation/components/OpenApp'
import { NavLink } from '@/presentation/routing'

const TAB = 'relative -mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm transition-colors'

/**
 * The pages of the place you are in, as one row of tabs above the page: the same row in every workspace, so moving between a
 * workspace's tasks, calendar or mail is always a tab, never a hunt through a sidebar.
 */
export function PlaceTabs({ section }: { section: string }) {
  const { scope } = useWorkspaceFilter()
  const { backend } = useServices()
  const place = placeOfSection(placesOf({ scope, api: backend === 'api' }), section)
  if (!place || place.tabs.length < 2) return null
  return (
    <nav aria-label={place.label} className="scrollbar-none -mb-2 flex gap-1 overflow-x-auto border-b">
      {place.tabs.map((t) =>
        t.app ? (
          <OpenApp key={t.section} to={`/${t.section}`} className={cn(TAB, 'border-transparent text-muted-foreground hover:text-foreground')}>
            {t.label}
          </OpenApp>
        ) : (
          <NavLink key={t.section} to={`/${t.section}`} className={({ isActive }) => cn(TAB, isActive ? 'border-foreground font-medium text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground')}>
            {t.label}
          </NavLink>
        ),
      )}
    </nav>
  )
}
