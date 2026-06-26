import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { Sparkles, ArrowUpRight } from 'lucide-react'

const STAGE_LABELS: Record<string, string> = {
  pre_seed: 'Pre-seed', seed: 'Seed', series_a: 'Series A', series_b: 'Series B', series_c_plus: 'Series C+',
}

export default async function BriefsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: briefs } = await supabase
    .from('gtm_briefs')
    .select('*, opportunities!inner(id, company_name, funding_stage, opportunity_score, icp_id, icp_profiles!inner(user_id, name))')
    .eq('opportunities.icp_profiles.user_id', user?.id)
    .order('generated_at', { ascending: false })

  return (
    <div className="flex flex-col h-full">
      <div className="bg-white border-b border-neutral-100 px-6 py-3">
        <span className="text-[14px] font-medium text-neutral-900">AI Briefs</span>
      </div>

      <div className="flex-1 overflow-auto p-6">
        {briefs && briefs.length > 0 ? (
          <div className="grid grid-cols-2 gap-4">
            {briefs.map((brief) => {
              const opp = brief.opportunities as unknown as {
                id: string; company_name: string; funding_stage: string | null
                opportunity_score: number; icp_profiles: { name: string }
              }
              return (
                <Link key={brief.id} href={`/opportunities/${opp.id}`}
                  className="bg-white border border-neutral-100 rounded-xl p-5 hover:border-neutral-300 transition-colors group flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sparkles size={13} className="text-neutral-400" />
                      <span className="text-[14px] font-medium text-neutral-900">{opp.company_name}</span>
                    </div>
                    <ArrowUpRight size={13} className="text-neutral-300 group-hover:text-neutral-600 transition-colors" />
                  </div>
                  <div className="flex gap-1.5">
                    <span className="text-[10px] px-2 py-0.5 bg-neutral-100 text-neutral-600 rounded-full">{opp.icp_profiles?.name}</span>
                    {opp.funding_stage && (
                      <span className="text-[10px] px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full">{STAGE_LABELS[opp.funding_stage] ?? opp.funding_stage}</span>
                    )}
                  </div>
                  <p className="text-[13px] text-neutral-700 font-medium">{brief.gtm_stage}</p>
                  <div className="flex flex-wrap gap-1">
                    {brief.challenges?.slice(0, 2).map((c: string, i: number) => (
                      <span key={i} className="text-[11px] text-neutral-500">• {c}</span>
                    ))}
                  </div>
                  <p className="text-[12px] text-neutral-500 line-clamp-2">{brief.positioning}</p>
                  <div className="flex items-center justify-between pt-2 border-t border-neutral-50">
                    <span className="text-[11px] text-neutral-400">Confidence: {brief.confidence}%</span>
                    <span className="text-[11px] text-neutral-400">Score: {opp.opportunity_score}</span>
                  </div>
                </Link>
              )
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full gap-2">
            <p className="text-[13px] text-neutral-400">No GTM briefs generated yet</p>
            <Link href="/opportunities" className="text-[12px] text-neutral-800 underline underline-offset-2">Go to Opportunity Feed</Link>
          </div>
        )}
      </div>
    </div>
  )
}
