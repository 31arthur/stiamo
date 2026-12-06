import { motion } from 'motion/react'
import { Briefcase, Inbox, Mail, Plus, Sun } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { placeOfSection, placesOf } from '@/domain/shared/places'
import type { PlaceId } from '@/domain/shared/places'
import { NavLink } from '@/presentation/routing'
import { ActionMenu } from '@/presentation/components/ActionMenu'
import { cn } from '@/lib/utils'
import { useActionCount } from '@/presentation/actions/useActionItems'
import { useAttention } from '@/presentation/app/attention'
import { useEditor } from '@/presentation/app/create'
import { useServices } from '@/presentation/app/services'
import { useWorkspaceFilter } from '@/presentation/app/workspaceFilter'
import { spring } from '@/presentation/motion/presets'
import { CREATE_MENU } from './createMenu'

/** Thumb-reach navigation for phones: the four most-used places and a create button in the middle. */
export function MobileTabBar() {
  const { open } = useEditor()
  const attention = useAttention()
  const actions = useActionCount()
  const { backend } = useServices()
  const { scope } = useWorkspaceFilter()
  const section = useLocation().pathname.split('/').filter(Boolean)[1] ?? ''
  const places = placesOf({ scope, api: backend === 'api' })
  const here = placeOfSection(places, section)
  // The same places as the sidebar, the four a thumb reaches most, with create in the middle.
  const tab = (id: PlaceId, icon: LucideIcon, badge = 0) => {
    const p = places.find((x) => x.id === id)
    return p ? { to: `/${p.home}`, label: p.label, icon, badge, active: here?.id === id } : undefined
  }
  const local = attention.overdueTasks.length + attention.dueFollowUps.length
  const items = [tab('now', Inbox, backend === 'api' ? actions.total : local), tab('day', Sun), null, tab('work', Briefcase, scope === 'sb' ? attention.hearingsToRecord.length : 0), tab('inbox', Mail)].filter((item) => item !== undefined)

  return (
    <nav aria-label="Primary" className="glass fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] lg:hidden">
      <div className="mx-auto grid h-16 max-w-md auto-cols-fr grid-flow-col items-center">
        {items.map((item) =>
          item === null ? (
            <ActionMenu
              key="new"
              trigger={
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  transition={spring.snappy}
                  aria-label="Create"
                  className="mx-auto flex size-12 -translate-y-3 items-center justify-center rounded-2xl bg-foreground text-background shadow-lift"
                />
              }
              triggerContent={<Plus className="size-6" />}
              contentProps={{ side: 'top', align: 'center', className: 'mb-2 w-56' }}
              itemClassName="py-2"
              items={CREATE_MENU.map((c, i) => ({ key: c.kind, label: c.label, icon: <c.icon />, separatorBefore: i === 4, onSelect: () => open({ kind: c.kind } as never) }))}
            />
          ) : (
            <NavLink key={item.to} to={item.to} className="relative flex h-full flex-col items-center justify-center gap-0.5">
              {({ isActive: linkActive }) => {
                const isActive = item.active ?? linkActive
                return (
                <>
                  {isActive && <motion.span layoutId="tab-active" transition={spring.snappy} className="absolute top-0 h-0.5 w-8 rounded-full bg-foreground" />}
                  <span className="relative">
                    <item.icon className={cn('size-5', isActive ? 'text-foreground' : 'text-muted-foreground')} />
                    {item.badge > 0 && <span className="absolute -top-1.5 -right-2 min-w-4 rounded-full bg-destructive px-1 text-center text-[9px] leading-4 font-semibold text-white tabular-nums">{item.badge}</span>}
                  </span>
                  <span className={cn('text-[10px]', isActive ? 'font-semibold text-foreground' : 'text-muted-foreground')}>{item.label}</span>
                </>
                )
              }}
            </NavLink>
          ),
        )}
      </div>
    </nav>
  )
}
