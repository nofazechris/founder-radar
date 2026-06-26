import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { ArrowUpRight, Sparkles, Radio } from 'lucide-react'

export default async function OverviewPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: icps } = await supabase
    .from('icp_profiles')
    .select('id, name, clay_table_name, created_at')
    .eq('user_id', user?.id)
    .order('created_at', { ascending: false })
    .limit(5)

  const { data: opportunities } = await supabase
    .from('opportunities')
    .select('id, company_name, opportunity_score, status, created_at, icp_profiles!inner(user_id)')
    .eq('icp_profiles.user_id', user?.id)
    .order('opportunity_score', { ascending: false })
    .limit(5)

  const hasData = (icps?.length ?? 0) > 0 || (opportunities?.length ?? 0) > 0

  return (
    <div className="flex flex-col h-full">
      <div className="bg-white border-b border-neutral-100 px-6 py-3">
        <span className="text-[14px] font-medium text-neutral-900">Overview</span>
      </div>

      <div className="flex-1 overflow-auto p-6 flex flex-col gap-6">
        {!hasData && (
          <div className="bg-white border border-neutral-100 rounded-xl p-6">
            <h2 className="text-[15px] font-medium text-neutral-900 mb-1">Welcome to Founder Radar</h2>
            <p className="text-[13px] text-neutral-500 max-w-xl mb-4">
              An AI GTM strategist sitting on top of Clay. Connect your Clay table via outgoing webhook and companies will appear here automatically — scored, briefed, and ready for outreach.
            </p>
            <div className="bg-neutral-50 border border-neutral-100 rounded-lg p-4 flex flex-col gap-2">
              <p className="text-[12px] font-medium text-neutral-700">To get started:</p>
              <p className="text-[12px] text-neutral-500">1. Set up a Clay table with company data</p>
              <p className="text-[12px] text-neutral-500">2. Add an HTTP API outgoing webhook column in Clay</p>
              <p className="text-[12px] text-neutral-500">3. Point it to your Founder Radar webhook URL</p>
              <p className="text-[12px] text-neutral-500">4. Run the table — companies appear here automatically</p>
              <Link href="/settings/integrations"
                className="self-start text-[12px] px-3 py-1.5 rounded-md border border-neutral-200 text-neutral-600 hover:bg-neutral-50 transition-colors mt-1">
                View integration setup →
              </Link>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white border border-neutral-100 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-neutral-100 flex items-center justify-between">
              <span className="text-[13px] font-medium text-neutral-900">ICP Profiles</span>
              <Link href="/icp" className="text-[11px] text-neutral-400 hover:text-neutral-700 flex items-center gap-1 transition-colors">
                View all <ArrowUpRight size={11} />
              </Link>
            </div>
            {icps && icps.length > 0 ? (
              <div className="divide-y divide-neutral-50">
                {icps.map((icp) => (
                  <Link key={icp.id} href={`/icp/${icp.id}`}
                    className="flex items-center justify-between px-4 py-2.5 hover:bg-neutral-50/50 transition-colors group">
                    <div>
                      <span className="text-[13px] text-neutral-700">{icp.name}</span>
                      {icp.clay_table_name && (
                        <span className="ml-2 text-[10px] text-neutral-400 flex-shrink-0">
                          <Radio size={8} className="inline mr-0.5" />{icp.clay_table_name}
                        </span>
                      )}
                    </div>
                    <ArrowUpRight size={12} className="text-neutral-300 group-hover:text-neutral-500 transition-colors" />
                  </Link>
                ))}
              </div>
            ) : (
              <div className="px-4 py-8 text-center text-[13px] text-neutral-400">
                No profiles yet — connect Clay to get started
              </div>
            )}
          </div>

          <div className="bg-white border border-neutral-100 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-neutral-100 flex items-center justify-between">
              <span className="text-[13px] font-medium text-neutral-900">Top Opportunities</span>
              <Link href="/opportunities" className="text-[11px] text-neutral-400 hover:text-neutral-700 flex items-center gap-1 transition-colors">
                View all <ArrowUpRight size={11} />
              </Link>
            </div>
            {opportunities && opportunities.length > 0 ? (
              <div className="divide-y divide-neutral-50">
                {opportunities.map((opp) => (
                  <Link key={opp.id} href={`/opportunities/${opp.id}`}
                    className="flex items-center justify-between px-4 py-2.5 hover:bg-neutral-50/50 transition-colors group">
                    <span className="text-[13px] text-neutral-700">{opp.company_name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-medium text-neutral-500">{opp.opportunity_score}</span>
                      <Sparkles size={11} className="text-neutral-300 group-hover:text-amber-400 transition-colors" />
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="px-4 py-8 text-center text-[13px] text-neutral-400">
                No opportunities yet — sync Clay to populate
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
