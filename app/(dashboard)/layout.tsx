import { createClient } from '@/lib/supabase/server'
import SidebarClient from './SidebarClient'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  return (
    <div className="flex h-screen bg-[#F9F9F8]">
      <SidebarClient email={user?.email ?? ''} />
      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  )
}
