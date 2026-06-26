import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { MailCheck, ArrowUpRight, Target } from 'lucide-react'
import CopyButton from './CopyButton'

const ASSET_LABELS: Record<string, { label: string; color: string }> = {
  cold_email: { label: 'Cold Email', color: 'bg-blue-50 text-blue-700' },
  linkedin: { label: 'LinkedIn', color: 'bg-purple-50 text-purple-700' },
  loom_script: { label: 'Loom Script', color: 'bg-amber-50 text-amber-700' },
  followup: { label: 'Follow-up', color: 'bg-green-50 text-green-700' },
}

export default async function OutreachPage({
  searchParams,
}: {
  searchParams: Promise<{ icp_id?: string }>
}) {
  const { icp_id: selectedIcpId } = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: icps } = await supabase
    .from('icp_profiles')
    .select('id, name, opportunities(id, outreach_assets(id))')
    .eq('user_id', user?.id)

  // ICP overview cards if none selected
  if (!selectedIcpId) {
    const icpCards = (icps ?? []).map((icp) => {
      type OppWithAssets = { id: string; outreach_assets: { id: string }[] }
      const opps = (icp.opportunities ?? []) as OppWithAssets[]
      const withOutreach = opps.filter((o) => o.outreach_assets?.length > 0).length
      return { id: icp.id, name: icp.name, total: opps.length, withOutreach }
    })

    return (
      <div className="flex flex-col h-full">
        <div className="bg-white border-b border-neutral-100 px-6 py-3">
          <span className="text-[14px] font-medium text-neutral-900">Outreach</span>
        </div>
        <div className="flex-1 overflow-auto p-6">
          {icpCards.length > 0 ? (
            <div className="grid grid-cols-3 gap-4">
              {icpCards.map((icp) => (
                <Link key={icp.id} href={`/outreach?icp_id=${icp.id}`}
                  className="bg-white border border-neutral-100 rounded-xl p-5 hover:border-neutral-300 transition-colors group">
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-8 h-8 rounded-lg bg-neutral-100 flex items-center justify-center">
                      <Target size={14} className="text-neutral-500" />
                    </div>
                    <ArrowUpRight size={14} className="text-neutral-300 group-hover:text-neutral-600 transition-colors" />
                  </div>
                  <p className="text-[14px] font-medium text-neutral-900 mb-1">{icp.name}</p>
                  <div className="flex gap-3 text-[12px] text-neutral-400">
                    <span>{icp.withOutreach} of {icp.total} with outreach</span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full gap-2">
              <p className="text-[13px] text-neutral-400">No ICPs yet</p>
              <Link href="/settings/integrations" className="text-[12px] text-neutral-800 underline underline-offset-2">Set up Clay integration</Link>
            </div>
          )}
        </div>
      </div>
    )
  }

  // Selected ICP — show its outreach
  const { data: selectedIcp } = await supabase
    .from('icp_profiles')
    .select('id, name')
    .eq('id', selectedIcpId)
    .eq('user_id', user?.id)
    .single()

  const { data: opportunities } = await supabase
    .from('opportunities')
    .select('id, company_name, company_domain, opportunity_score, outreach_assets(*)')
    .eq('icp_id', selectedIcpId)
    .order('opportunity_score', { ascending: false })

  const withOutreach = (opportunities ?? []).filter((o) => o.outreach_assets?.length > 0)

  return (
    <div className="flex flex-col h-full">
      <div className="bg-white border-b border-neutral-100 px-6 py-3 flex items-center gap-3">
        <Link href="/outreach" className="text-[13px] text-neutral-400 hover:text-neutral-700 transition-colors">Outreach</Link>
        <span className="text-neutral-300">›</span>
        <span className="text-[14px] font-medium text-neutral-900">{selectedIcp?.name ?? 'ICP'}</span>
      </div>

      <div className="flex-1 overflow-auto p-6 flex flex-col gap-5">
        {withOutreach.length > 0 ? (
          withOutreach.map((opp) => (
            <div key={opp.id} className="bg-white border border-neutral-100 rounded-xl overflow-hidden">
              <div className="px-5 py-3 border-b border-neutral-100 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-md bg-neutral-100 flex items-center justify-center text-[10px] font-medium text-neutral-600">
                    {opp.company_name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-medium text-[13px] text-neutral-900">{opp.company_name}</p>
                    <p className="text-[11px] text-neutral-400">{opp.company_domain}</p>
                  </div>
                </div>
                <Link href={`/opportunities/${opp.id}`} className="flex items-center gap-1 text-[11px] text-neutral-400 hover:text-neutral-700 transition-colors">
                  View opportunity <ArrowUpRight size={11} />
                </Link>
              </div>
              <div className="divide-y divide-neutral-50">
                {opp.outreach_assets.map((asset: { id: string; asset_type: string; content: string }) => {
                  const meta = ASSET_LABELS[asset.asset_type] ?? { label: asset.asset_type, color: 'bg-neutral-100 text-neutral-600' }
                  return (
                    <div key={asset.id} className="px-5 py-4 flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${meta.color}`}>{meta.label}</span>
                        <CopyButton text={asset.content} />
                      </div>
                      <p className="text-[13px] text-neutral-600 line-clamp-2">{asset.content}</p>
                    </div>
                  )
                })}
              </div>
            </div>
          ))
        ) : (
          <div className="flex flex-col items-center justify-center h-full gap-2">
            <MailCheck size={20} className="text-neutral-300" />
            <p className="text-[13px] text-neutral-400">No outreach generated yet for this ICP</p>
          </div>
        )}
      </div>
    </div>
  )
}
