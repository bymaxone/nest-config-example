/**
 * @fileoverview Grouped sidebar navigation for the dashboard shell.
 *
 * Visual style mirrors the shared Bymax design system:
 *   - Width: 250px, sticky on desktop (lg+), fixed overlay on mobile.
 *   - Background: rgba(12,12,12,0.98); border-right: rgba(255,255,255,0.08).
 *   - Active nav item: orange text (#ff6224), 2px left orange border, orange
 *     tinted background.
 *
 * Mobile behavior: hidden when `isOpen=false`, shown as a fixed overlay below
 * the topbar (top: 64px) when `isOpen=true`.
 * @layer components/layout
 */

'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Map,
  FlaskConical,
  ShieldAlert,
  Terminal,
  Boxes,
  BookOpen,
} from 'lucide-react'

import { cn } from '@/lib/utils'

const NAV_ITEM_BASE_CLASS =
  'flex items-center gap-3 rounded-lg border-l-2 px-3 py-[10px] text-sm transition-all duration-150'
const NAV_ITEM_INACTIVE_CLASS =
  'border-l-transparent font-normal text-[rgba(255,255,255,0.55)] hover:bg-[rgba(255,255,255,0.05)] hover:text-[rgba(255,255,255,0.8)]'
const NAV_ITEM_ACTIVE_CLASS =
  'border-l-[#ff6224] bg-[rgba(255,98,36,0.1)] font-semibold text-[#ff6224]'
const ICON_BASE_CLASS = 'h-4 w-4 shrink-0'
const ICON_INACTIVE_CLASS = 'text-[rgba(255,255,255,0.4)]'
const ICON_ACTIVE_CLASS = 'text-[#ff6224]'
/*
 * Group separation is carried by the `gap-7` on the group list rather than by
 * padding on this label: the label is the first child of its own group, so a
 * `first:`-qualified padding would match every group and collapse the spacing
 * between all of them.
 */
const GROUP_LABEL_CLASS =
  'px-3 pb-2 font-mono text-[10px] font-semibold uppercase tracking-wide text-[rgba(255,255,255,0.35)]'

const NAV_BASE_CLASSES = [
  'flex w-[250px] shrink-0 flex-col border-r border-[rgba(255,255,255,0.08)] bg-[rgba(12,12,12,0.98)]',
  'z-100 fixed left-0 top-16 h-[calc(100vh-64px)] overflow-y-auto',
  'lg:sticky lg:top-16 lg:h-[calc(100vh-64px)]',
] as const

const NAV_OPEN_CLASS = 'flex'
const NAV_CLOSED_CLASS = 'hidden lg:flex'

/** One navigable page in the sidebar. */
interface NavItem {
  readonly label: string
  readonly href: string
  readonly icon: React.ComponentType<{ className?: string }>
  /** When true, only an exact path match marks the item active. */
  readonly exact?: boolean
}

/** One labeled group of nav items, matching the phase's grouping rule. */
interface NavGroup {
  readonly label: string
  readonly items: readonly NavItem[]
}

const NAV_GROUPS: readonly NavGroup[] = [
  {
    label: 'Observe',
    items: [
      { label: 'Overview', href: '/dashboard', icon: LayoutDashboard, exact: true },
      { label: 'Mapping', href: '/dashboard/mapping', icon: Map },
    ],
  },
  {
    label: 'Failure Lab',
    items: [
      { label: 'Boot Lab', href: '/dashboard/boot-lab', icon: FlaskConical },
      { label: 'Strict Mode', href: '/dashboard/strict', icon: ShieldAlert },
    ],
  },
  {
    label: 'Playground',
    items: [
      { label: 'Access', href: '/dashboard/access', icon: Terminal },
      { label: 'Composition', href: '/dashboard/composition', icon: Boxes },
    ],
  },
  {
    label: 'Reference',
    items: [{ label: 'Testing Cookbook', href: '/dashboard/testing', icon: BookOpen }],
  },
]

interface SidebarNavItemProps {
  readonly item: NavItem
  readonly onNavClick?: (() => void) | undefined
}

/** Single nav item; extracted so the active-state check stays component-scoped. */
function SidebarNavItem({ item, onNavClick }: SidebarNavItemProps) {
  const pathname = usePathname()
  const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href)
  const Icon = item.icon
  // The conditional spread guards against passing `onClick={undefined}` to Link
  // under `exactOptionalPropertyTypes`, where an explicit `undefined` value is
  // rejected even though omitting the prop entirely is fine.
  const linkExtras = onNavClick !== undefined ? { onClick: onNavClick } : {}

  return (
    <Link
      href={item.href}
      {...linkExtras}
      className={cn(
        NAV_ITEM_BASE_CLASS,
        isActive ? NAV_ITEM_ACTIVE_CLASS : NAV_ITEM_INACTIVE_CLASS,
      )}
      aria-current={isActive ? 'page' : undefined}
    >
      <Icon className={cn(ICON_BASE_CLASS, isActive ? ICON_ACTIVE_CLASS : ICON_INACTIVE_CLASS)} />
      {item.label}
    </Link>
  )
}

interface SidebarProps {
  /** Whether the sidebar overlay is open (controlled by the app shell). */
  readonly isOpen: boolean
  /** Called when a nav link is clicked, to dismiss the mobile overlay. */
  readonly onNavClick?: (() => void) | undefined
}

/**
 * Grouped sidebar navigation for the dashboard.
 *
 * @param props - The sidebar props.
 * @param props.isOpen - Controls mobile visibility.
 * @param props.onNavClick - Closes the mobile overlay on navigation.
 */
export function Sidebar({ isOpen, onNavClick }: SidebarProps) {
  return (
    <nav
      aria-label="Main navigation"
      className={cn(...NAV_BASE_CLASSES, isOpen ? NAV_OPEN_CLASS : NAV_CLOSED_CLASS)}
    >
      <div className="flex h-full flex-col gap-7 px-4 py-6">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="flex flex-col gap-1.5">
            <span className={GROUP_LABEL_CLASS}>{group.label}</span>
            {group.items.map((item) => (
              <SidebarNavItem key={item.href} item={item} onNavClick={onNavClick} />
            ))}
          </div>
        ))}
      </div>
    </nav>
  )
}
