import type { ReactNode } from 'react'
import { Ellipsis } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { WorkspaceId } from '@/domain/shared/workspace'
import { ActionMenu } from './ActionMenu'
import type { ActionMenuItem } from './ActionMenu'
import { WorkspaceBadge } from './workspace'

export interface RowAction {
  label: string
  icon?: ReactNode
  onSelect: () => void
  disabled?: boolean
}

/**
 * The one shape of a thing in a list, so every list reads the same: a kind icon, the title (with its workspace), one line of reason,
 * ONE button for the thing you most likely want, and a menu for the rest. A row waiting on you says so in its tone, not with more buttons.
 */
export function ItemRow({
  icon: Icon,
  workspace,
  title,
  badge,
  reason,
  late,
  primary,
  menu = [],
  active,
  children,
  ...rest
}: {
  icon: LucideIcon
  workspace?: WorkspaceId
  title: ReactNode
  /** A short chip after the title: urgent, fixed. */
  badge?: ReactNode
  /** One line: what it is and when ("Call · Thu 26 Nov · 10 days late"). */
  reason?: ReactNode
  late?: boolean
  primary?: RowAction & { icon?: ReactNode }
  /** The other things you can do, in a menu. */
  menu?: (RowAction & { key?: string; separatorBefore?: boolean })[]
  active?: boolean
  children?: ReactNode
} & Record<`data-${string}`, unknown> & { onMouseDown?: () => void }) {
  const items: ActionMenuItem[] = menu.map((m, i) => ({ key: m.key ?? String(i), label: m.label, icon: m.icon, separatorBefore: m.separatorBefore, onSelect: m.onSelect }))
  return (
    <div
      {...rest}
      className={cn('group flex items-center gap-3 px-3.5 py-3 transition-colors', active ? 'bg-muted/60 ring-1 ring-inset ring-ring/30' : 'hover:bg-muted/30')}
    >
      <span className={cn('grid size-9 shrink-0 place-items-center rounded-xl', late ? 'bg-destructive/10 text-destructive' : 'bg-muted')}>
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 truncate text-sm font-medium">
          {workspace && <WorkspaceBadge ws={workspace} />}
          <span className="truncate">{title}</span>
          {badge}
        </p>
        {reason && <p className={cn('truncate text-xs', late ? 'text-destructive' : 'text-muted-foreground')}>{reason}</p>}
        {children}
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {primary && (
          <Button size="xs" disabled={primary.disabled} onClick={primary.onSelect}>
            {primary.icon} {primary.label}
          </Button>
        )}
        {items.length > 0 && (
          <ActionMenu
            trigger={<Button variant="ghost" size="icon-xs" aria-label="More" />}
            triggerContent={<Ellipsis />}
            items={items}
            contentProps={{ align: 'end' }}
          />
        )}
      </div>
    </div>
  )
}
