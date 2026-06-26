import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { ArrowUpRight, Target, Radio } from 'lucide-react'
import { cn } from '@/lib/utils'

export default async function IcpListPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: icps } = await supabase
    .from('icp_profiles')
    .select('*, opportunities(id, opportunity_score, status)')
    .eq('user_id', user?.id)
    .order('created_at', { ascending: false })

  const hasIcps = icps && icps.length > 0

  return (
    <div className="flex flex-col h-full">
      <div className="bg-white border-b border-neutral-100 px-6 py-3 flex items-center gap-3">
        <span className="text-[14px] font-medium text-neutral-900">ICP Profiles</span>
        {hasIcps && (
          <span className="text-[11px] text-neutral-400 bg-neutral-100 px-2 py-0.5 rounded-full">
            {icps.length} {icps.length === 1 ? 'profile' : 'profiles'} from Clay
          </span>
        )}
      </div>

      <div className="flex-1 overflow-auto p-6">
        {hasIcps ? (
          <>
            <p className="text-[12px] text-neutral-400 mb-4">
              Each card below was automatically created when Clay sent data from that table. 
              Click a card to see the companies and run the AI pipeline.
            </p>
            <div className="grid grid-cols-3 gap-4">
              {icps.map((icp) => {
                const opps = icp.opportunities ?? []
                const avgScore = opps.length
                  ? Math.round(opps.reduce((s: number, o: { opportunity_score: number }) => s + o.opportunity_score, 0) / opps.length)
                  : 0
                const sent = opps.filter((o: { status: string }) => o.status === 'outreach_sent').length
                const scoreColor = avgScore >= 70 ? 'text-emerald-600' : avgScore >= 45 ? 'text-amber-600' : 'text-neutral-400'

                return (
                  <Link key={icp.id} href={`/icp/${icp.id}`}
                    className="bg-white border border-neutral-100 rounded-xl p-5 hover:border-neutral-300 transition-all group hover:shadow-sm">
                    <div className="flex items-start justify-between mb-4">
                      <div className="w-9 h-9 rounded-lg bg-neutral-100 flex items-center justify-center">
                        <Target size={15} className="text-neutral-500" />
                      </div>
                      <ArrowUpRight size={14} className="text-neutral-300 group-hover:text-neutral-600 transition-colors mt-0.5" />
                    </div>

                    <p className="text-[15px] font-medium text-neutral-900 mb-0.5">{icp.name}</p>
                    {icp.clay_table_name && (
                      <p className="text-[11px] text-neutral-400 mb-3 flex items-center gap-1">
                        <Radio size={9} /> Clay table: {icp.clay_table_name}
                      </p>
                    )}

                    <div className="flex gap-4 text-[12px]">
                      <div>
                        <p className="text-neutral-400">Companies</p>
                        <p className="font-medium text-neutral-900">{opps.length}</p>
                      </div>
                      {opps.length > 0 && (
                        <>
                          <div>
                            <p className="text-neutral-400">Avg score</p>
                            <p className={cn('font-medium', scoreColor)}>{avgScore}</p>
                          </div>
                          <div>
                            <p className="text-neutral-400">Sent</p>
                            <p className="font-medium text-neutral-900">{sent}</p>
                          </div>
                        </>
                      )}
                    </div>
                  </Link>
                )
              })}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full gap-4 text-center">
            <div className="w-12 h-12 rounded-xl bg-neutral-100 flex items-center justify-center">
              <Target size={20} className="text-neutral-400" />
            </div>
            <div>
              <p className="text-[14px] font-medium text-neutral-900 mb-1">No ICP profiles yet</p>
              <p className="text-[13px] text-neutral-400 max-w-sm">
                ICP profiles are created automatically when Clay sends company data.
                Set up your Clay table and configure the outgoing webhook to get started.
              </p>
            </div>
            <Link href="/settings/integrations"
              className="text-[12px] px-3 py-1.5 rounded-md border border-neutral-200 text-neutral-600 hover:bg-neutral-50 transition-colors">
              View integration setup →
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
