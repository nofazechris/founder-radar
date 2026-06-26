'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, ListFilter, Target, Sparkles, MailCheck,
  BarChart2, Plug, Settings, Radio,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const nav = [
  { label: 'Overview', href: '/', icon: LayoutDashboard },
  { label: 'Opportunity Feed', href: '/opportunities', icon: ListFilter },
  { label: 'ICP Profiles', href: '/icp', icon: Target },
  { label: 'AI Briefs', href: '/briefs', icon: Sparkles },
  { label: 'Outreach', href: '/outreach', icon: MailCheck },
  { label: 'Analytics', href: '/analytics', icon: BarChart2 },
]

const system = [
  { label: 'Integrations', href: '/settings/integrations', icon: Plug },
  { label: 'Settings', href: '/settings', icon: Settings },
]

function NavItem({ item, active }: { item: (typeof nav)[0]; active: boolean }) {
  const Icon = item.icon
  return (
    <Link
      href={item.href}
      className={cn(
        'flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-[13px] transition-colors',
        active ? 'bg-neutral-100 text-neutral-900 font-medium' : 'text-neutral-500 hover:bg-neutral-50 hover:text-neutral-800'
      )}
    >
      <Icon size={15} className={active ? 'opacity-100' : 'opacity-60'} />
      <span>{item.label}</span>
    </Link>
  )
}

export default function SidebarClient({ email }: { email: string }) {
  const pathname = usePathname()
  const initials = email ? email.slice(0, 2).toUpperCase() : '??'

  return (
    <aside className="w-[220px] min-w-[220px] bg-white border-r border-neutral-100 flex flex-col">
      <div className="px-4 py-[18px] border-b border-neutral-100 flex items-center gap-2">
        <div className="w-[22px] h-[22px] bg-neutral-900 rounded-[5px] flex items-center justify-center">
          <Radio size={12} className="text-white" />
        </div>
        <span className="text-[14px] font-medium tracking-tight text-neutral-900">Founder Radar</span>
      </div>

      <nav className="flex-1 p-2.5 flex flex-col gap-0.5 overflow-y-auto">
        <p className="text-[10px] text-neutral-400 px-2.5 pt-2 pb-1 uppercase tracking-wider">Workspace</p>
        {nav.map((item) => (
          <NavItem key={item.href} item={item} active={item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)} />
        ))}
        <p className="text-[10px] text-neutral-400 px-2.5 pt-4 pb-1 uppercase tracking-wider">System</p>
        {system.map((item) => (
          <NavItem key={item.href} item={item} active={pathname.startsWith(item.href)} />
        ))}
      </nav>

      <div className="p-3 border-t border-neutral-100">
        <div className="flex items-center gap-2.5 px-1">
          <div className="w-6 h-6 rounded-full bg-blue-50 flex items-center justify-center text-[10px] font-medium text-blue-700 flex-shrink-0">
            {initials}
          </div>
          <span className="text-[12px] text-neutral-500 truncate">{email}</span>
        </div>
      </div>
    </aside>
  )
}
