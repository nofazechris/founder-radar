import { createClient } from '@/lib/supabase/server'
import { scoreLabel } from '@/lib/scoring/opportunity-scorer'
import { Sparkles, Eye, ArrowUpRight } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import SyncClayButton from '@/components/SyncClayButton'

const FUNDING_LABELS: Record<string, string> = {
  pre_seed: 'Pre-seed', seed: 'Seed', series_a: 'Series A', series_b: 'Series B', series_c_plus: 'Series C+',
}

const STATUS_STYLES: Record<string, string> = {
  new: 'bg-blue-50 text-blue-700',
  reviewed: 'bg-green-50 text-green-700',
  outreach_sent: 'bg-neutral-100 text-neutral-500',
  archived: 'bg-neutral-50 text-neutral-400',
}

function ScoreBar({ score }: { score: number }) {
  const label = scoreLabel(score)
  const color = label === 'high' ? 'bg-emerald-500' : label === 'medium' ? 'bg-amber-400' : 'bg-red-400'
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1 bg-neutral-100 rounded-full overflow-hidden">
        <div className={cn('h-full rounded-full', color)} style={{ width: `${score}%` }} />
      </div>
      <span className="text-[12px] font-medium text-neutral-800 min-w-[24px]">{score}</span>
    </div>
  )
}

export default async function OpportunitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ icp_id?: string }>
}) {
  const { icp_id: selectedIcpId } = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: icps } = await supabase
    .from('icp_profiles')
    .select('id, name')
    .eq('user_id', user?.id)

  const { data: settings } = await supabase
    .from('user_settings')
    .select('default_icp_id')
    .eq('user_id', user?.id)
    .single()

  let oppQuery = supabase
    .from('opportunities')
    .select(`*, icp_profiles!inner(user_id, name), signals(id, signal_type, signal_date, description), gtm_briefs(id, gtm_stage, confidence)`)
    .eq('icp_profiles.user_id', user?.id)
    .order('opportunity_score', { ascending: false })
    .limit(50)

  if (selectedIcpId) {
    oppQuery = oppQuery.eq('icp_id', selectedIcpId)
  }

  const { data: opportunities } = await oppQuery

  const stats = {
    total: opportunities?.length ?? 0,
    avgScore: opportunities?.length
      ? Math.round(opportunities.reduce((sum, o) => sum + (o.opportunity_score ?? 0), 0) / opportunities.length)
      : 0,
    briefs: opportunities?.filter((o) => o.gtm_briefs?.length > 0).length ?? 0,
    sent: opportunities?.filter((o) => o.status === 'outreach_sent').length ?? 0,
  }

  return (
    <div className="flex flex-col h-full">
      <div className="bg-white border-b border-neutral-100 px-6 py-3 flex items-center gap-3">
        <span className="text-[14px] font-medium text-neutral-900">Opportunity Feed</span>
        <span className="text-neutral-300">›</span>
        <span className="text-[13px] text-neutral-500">
          {selectedIcpId ? (icps?.find(i => i.id === selectedIcpId)?.name ?? 'All ICPs') : 'All ICPs'}
        </span>
        <div className="ml-auto flex items-center gap-2">
          <SyncClayButton icps={icps ?? []} defaultIcpId={selectedIcpId ?? settings?.default_icp_id} />
        </div>
      </div>

      <div className="flex-1 overflow-auto p-6 flex flex-col gap-5">
        <div className="grid grid-cols-4 gap-3">
          {[
            { label: 'Opportunities', value: stats.total, sub: 'total discovered' },
            { label: 'Avg score', value: stats.avgScore, sub: 'out of 100' },
            { label: 'Briefs generated', value: stats.briefs, sub: `${stats.total ? Math.round((stats.briefs / stats.total) * 100) : 0}% of feed` },
            { label: 'Outreach sent', value: stats.sent, sub: 'via Smartlead' },
          ].map((s) => (
            <div key={s.label} className="bg-white border border-neutral-100 rounded-xl p-4">
              <p className="text-[11px] text-neutral-400 uppercase tracking-wider mb-1.5">{s.label}</p>
              <p className="text-[22px] font-medium text-neutral-900">{s.value}</p>
              <p className="text-[11px] text-neutral-400 mt-0.5">{s.sub}</p>
            </div>
          ))}
        </div>

        <div className="bg-white border border-neutral-100 rounded-xl overflow-hidden">
          <table className="w-full text-[12px]">
            <thead>
              <tr className="border-b border-neutral-100">
                {['Company', 'Stage', 'Signals', 'Opp. Score', 'Status', ''].map(h => (
                  <th key={h} className="text-left py-2.5 px-4 text-[11px] font-medium text-neutral-400 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {opportunities && opportunities.length > 0 ? (
                opportunities.map((opp) => (
                  <tr key={opp.id} className="border-b border-neutral-50 hover:bg-neutral-50/50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-md bg-neutral-100 flex items-center justify-center text-[10px] font-medium text-neutral-600 flex-shrink-0">
                          {opp.company_name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-medium text-[13px] text-neutral-900">{opp.company_name}</p>
                          <p className="text-[11px] text-neutral-400">{opp.company_domain}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {opp.funding_stage && (
                        <span className="inline-flex items-center text-[10px] font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                          {FUNDING_LABELS[opp.funding_stage] ?? opp.funding_stage}
                          {opp.funding_amount ? ` · $${(opp.funding_amount / 1_000_000).toFixed(1)}M` : ''}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {(opp.signals ?? []).slice(0, 2).map((s: { id: string; description: string }) => (
                          <span key={s.id} className="text-[10px] px-2 py-0.5 bg-neutral-100 text-neutral-600 rounded-full border border-neutral-150">
                            {s.description.length > 20 ? s.description.slice(0, 20) + '…' : s.description}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-4"><ScoreBar score={opp.opportunity_score ?? 0} /></td>
                    <td className="py-3 px-4">
                      <span className={cn('text-[10px] font-medium px-2 py-0.5 rounded-full capitalize', STATUS_STYLES[opp.status] ?? STATUS_STYLES.new)}>
                        {opp.status?.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1 justify-end">
                        <Link href={`/opportunities/${opp.id}`} className="w-6 h-6 rounded-md border border-neutral-200 flex items-center justify-center hover:bg-neutral-50 text-neutral-400 hover:text-neutral-700 transition-colors">
                          {opp.gtm_briefs?.length > 0 ? <Eye size={12} /> : <Sparkles size={12} />}
                        </Link>
                        <Link href={`/opportunities/${opp.id}`} className="w-6 h-6 rounded-md border border-neutral-200 flex items-center justify-center hover:bg-neutral-50 text-neutral-400 hover:text-neutral-700 transition-colors">
                          <ArrowUpRight size={12} />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-neutral-400 text-[13px]">
                    No opportunities yet. Connect Clay via the Integrations page to start receiving companies.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
