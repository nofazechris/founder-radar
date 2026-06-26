import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { cn } from '@/lib/utils'
import { scoreLabel } from '@/lib/scoring/opportunity-scorer'
import OpportunityTabs from './OpportunityTabs'

const FUNDING_LABELS: Record<string, string> = {
  pre_seed: 'Pre-seed', seed: 'Seed', series_a: 'Series A', series_b: 'Series B', series_c_plus: 'Series C+',
}

export default async function OpportunityDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: opp } = await supabase
    .from('opportunities')
    .select('*')
    .eq('id', id)
    .single()

  if (!opp) notFound()

  const { data: signals } = await supabase
    .from('signals')
    .select('*')
    .eq('opportunity_id', id)
    .order('signal_date', { ascending: false })

  const { data: brief } = await supabase
    .from('gtm_briefs')
    .select('*')
    .eq('opportunity_id', id)
    .single()

  const { data: assets } = await supabase
    .from('outreach_assets')
    .select('*')
    .eq('opportunity_id', id)

  const label = scoreLabel(opp.opportunity_score ?? 0)
  const scoreColor = label === 'high' ? 'text-emerald-600' : label === 'medium' ? 'text-amber-600' : 'text-red-500'

  const dims = [
    { label: 'ICP Match', value: opp.icp_match_score, max: 25 },
    { label: 'Buying Intent', value: opp.buying_intent_score, max: 25 },
    { label: 'Signal Freshness', value: opp.signal_freshness_score, max: 20 },
    { label: 'GTM Readiness', value: opp.gtm_readiness_score, max: 20 },
    { label: 'Personalization', value: opp.personalization_score, max: 10 },
  ]

  return (
    <div className="flex flex-col h-full">
      <div className="bg-white border-b border-neutral-100 px-6 py-3 flex items-center gap-3">
        <Link href="/opportunities" className="text-neutral-400 hover:text-neutral-700 transition-colors">
          <ArrowLeft size={15} />
        </Link>
        <span className="text-[14px] font-medium text-neutral-900">{opp.company_name}</span>
        {opp.funding_stage && (
          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
            {FUNDING_LABELS[opp.funding_stage] ?? opp.funding_stage}
          </span>
        )}
      </div>

      <div className="flex-1 overflow-auto p-6">
        <div className="grid grid-cols-3 gap-5">
          <div className="col-span-2 flex flex-col gap-5">
            <OpportunityTabs
              opportunityId={opp.id}
              existingBrief={brief}
              existingAssets={assets ?? []}
              founderEmail={opp.founder_email}
              founderLinkedin={opp.founder_linkedin}
            />
          </div>

          <div className="flex flex-col gap-4">
            <div className="bg-white border border-neutral-100 rounded-xl p-4 flex flex-col gap-4">
              <p className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider">Opportunity Score</p>
              <p className={cn('text-[32px] font-medium leading-none', scoreColor)}>{opp.opportunity_score}</p>
              <div className="flex flex-col gap-2.5">
                {dims.map((d) => (
                  <div key={d.label}>
                    <div className="flex justify-between mb-1">
                      <span className="text-[11px] text-neutral-500">{d.label}</span>
                      <span className="text-[11px] text-neutral-400">{d.value}/{d.max}</span>
                    </div>
                    <div className="h-1 bg-neutral-100 rounded-full overflow-hidden">
                      <div className="h-full bg-neutral-900 rounded-full" style={{ width: `${(d.value / d.max) * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-neutral-100 rounded-xl p-4 flex flex-col gap-3">
              <p className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider">Company Details</p>
              <div className="flex flex-col gap-2 text-[12px]">
                <div className="flex justify-between"><span className="text-neutral-400">Domain</span><span className="text-neutral-700">{opp.company_domain ?? '—'}</span></div>
                <div className="flex justify-between"><span className="text-neutral-400">Founder</span><span className="text-neutral-700">{opp.founder_name ?? '—'}</span></div>
                <div className="flex justify-between"><span className="text-neutral-400">Headcount</span><span className="text-neutral-700">{opp.headcount ?? '—'}</span></div>
                <div className="flex justify-between"><span className="text-neutral-400">Location</span><span className="text-neutral-700">{opp.location ?? '—'}</span></div>
                <div className="flex justify-between"><span className="text-neutral-400">Funding</span><span className="text-neutral-700">{opp.funding_amount ? `$${(opp.funding_amount / 1_000_000).toFixed(1)}M` : '—'}</span></div>
              </div>
            </div>

            {signals && signals.length > 0 && (
              <div className="bg-white border border-neutral-100 rounded-xl p-4 flex flex-col gap-3">
                <p className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider">Signals</p>
                <div className="flex flex-col gap-2">
                  {signals.map((s) => (
                    <div key={s.id} className="flex flex-col gap-0.5">
                      <span className="text-[12px] text-neutral-700">{s.description}</span>
                      <span className="text-[10px] text-neutral-400">{s.signal_date}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
