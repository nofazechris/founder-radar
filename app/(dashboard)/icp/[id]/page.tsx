import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, ArrowUpRight, Radio } from 'lucide-react'
import { cn } from '@/lib/utils'

const STAGE_LABELS: Record<string, string> = {
  pre_seed: 'Pre-seed', seed: 'Seed', series_a: 'Series A',
  series_b: 'Series B', series_c_plus: 'Series C+'
}

const STATUS_COLORS: Record<string, string> = {
  new: 'bg-blue-50 text-blue-700',
  reviewed: 'bg-green-50 text-green-700',
  outreach_sent: 'bg-neutral-100 text-neutral-500',
  archived: 'bg-neutral-50 text-neutral-400',
}

export default async function IcpDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: icp } = await supabase
    .from('icp_profiles')
    .select('*')
    .eq('id', id)
    .eq('user_id', user?.id)
    .single()

  if (!icp) notFound()

  const { data: opportunities } = await supabase
    .from('opportunities')
    .select('*, signals(signal_type), gtm_briefs(id)')
    .eq('icp_id', icp.id)
    .order('opportunity_score', { ascending: false })

  const opps = opportunities ?? []
  const avgScore = opps.length ? Math.round(opps.reduce((s, o) => s + o.opportunity_score, 0) / opps.length) : 0
  const highScore = opps.filter(o => o.opportunity_score >= 70).length
  const briefed = opps.filter(o => o.gtm_briefs?.length > 0).length
  const sent = opps.filter(o => o.status === 'outreach_sent').length

  const sigCount: Record<string, number> = {}
  opps.forEach(o => (o.signals ?? []).forEach((s: { signal_type: string }) => {
    sigCount[s.signal_type] = (sigCount[s.signal_type] ?? 0) + 1
  }))
  const topSignals = Object.entries(sigCount).sort((a, b) => b[1] - a[1]).slice(0, 5)
  const scoreColor = avgScore >= 70 ? 'text-emerald-600' : avgScore >= 45 ? 'text-amber-600' : 'text-red-500'

  return (
    <div className="flex flex-col h-full">
      <div className="bg-white border-b border-neutral-100 px-6 py-3 flex items-center gap-3">
        <Link href="/icp" className="text-neutral-400 hover:text-neutral-700 transition-colors">
          <ArrowLeft size={15} />
        </Link>
        <span className="text-[14px] font-medium text-neutral-900">{icp.name}</span>
        {icp.clay_table_name && (
          <span className="text-[11px] text-neutral-400 flex items-center gap-1 bg-neutral-100 px-2 py-0.5 rounded-full">
            <Radio size={9} /> {icp.clay_table_name}
          </span>
        )}
      </div>

      <div className="flex-1 overflow-auto p-6">
        <div className="grid grid-cols-3 gap-5">
          <div className="col-span-2 flex flex-col gap-5">

            {/* Clay source info */}
            <div className="bg-white border border-neutral-100 rounded-xl p-5">
              <p className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-3">Clay Source</p>
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] text-neutral-500">Table name</span>
                  <span className="text-[12px] font-medium text-neutral-800">{icp.clay_table_name ?? icp.name}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[12px] text-neutral-500">Auto-created</span>
                  <span className="text-[12px] text-neutral-800">{icp.auto_created ? 'Yes — from Clay webhook' : 'Manual'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[12px] text-neutral-500">Companies received</span>
                  <span className="text-[12px] font-medium text-neutral-800">{opps.length}</span>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-neutral-100">
                <p className="text-[11px] text-neutral-400 mb-1.5">Your Clay outgoing webhook should send to:</p>
                <div className="bg-neutral-50 rounded-lg px-3 py-2 border border-neutral-100">
                  <code className="text-[11px] text-neutral-600 break-all">
                    {process.env.NEXT_PUBLIC_APP_URL ?? 'https://your-domain.com'}/api/clay/webhook
                  </code>
                </div>
                <p className="text-[11px] text-neutral-400 mt-1.5">With header: <code className="bg-neutral-100 px-1 rounded">x-clay-secret: your_secret</code></p>
              </div>
            </div>

            {/* Opportunities table */}
            {opps.length > 0 ? (
              <div className="bg-white border border-neutral-100 rounded-xl overflow-hidden">
                <div className="px-5 py-3 border-b border-neutral-100 flex items-center justify-between">
                  <p className="text-[13px] font-medium text-neutral-900">Companies ({opps.length})</p>
                  <Link href={`/opportunities?icp_id=${icp.id}`}
                    className="text-[11px] text-neutral-400 hover:text-neutral-700 flex items-center gap-1 transition-colors">
                    View all in feed <ArrowUpRight size={11} />
                  </Link>
                </div>
                <table className="w-full text-[12px]">
                  <thead>
                    <tr className="border-b border-neutral-50 bg-neutral-50">
                      {['Company', 'Stage', 'Score', 'Status', ''].map(h => (
                        <th key={h} className="text-left py-2.5 px-4 text-[11px] font-medium text-neutral-400 uppercase tracking-wider">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {opps.map((opp) => {
                      const sc = opp.opportunity_score ?? 0
                      const sc_color = sc >= 70 ? 'text-emerald-600' : sc >= 45 ? 'text-amber-600' : 'text-red-500'
                      return (
                        <tr key={opp.id} className="border-b border-neutral-50 hover:bg-neutral-50/50 transition-colors">
                          <td className="py-2.5 px-4">
                            <div className="flex items-center gap-2">
                              <div className="w-6 h-6 rounded bg-neutral-100 flex items-center justify-center text-[9px] font-medium text-neutral-600 flex-shrink-0">
                                {opp.company_name.slice(0, 2).toUpperCase()}
                              </div>
                              <span className="font-medium text-neutral-800">{opp.company_name}</span>
                            </div>
                          </td>
                          <td className="py-2.5 px-4 text-neutral-500 capitalize">
                            {opp.funding_stage ? (STAGE_LABELS[opp.funding_stage] ?? opp.funding_stage) : '—'}
                          </td>
                          <td className={cn('py-2.5 px-4 font-medium', sc_color)}>{sc}</td>
                          <td className="py-2.5 px-4">
                            <span className={cn('text-[10px] font-medium px-2 py-0.5 rounded-full capitalize', STATUS_COLORS[opp.status] ?? STATUS_COLORS.new)}>
                              {opp.status?.replace('_', ' ')}
                            </span>
                          </td>
                          <td className="py-2.5 px-4">
                            <Link href={`/opportunities/${opp.id}`} className="text-neutral-300 hover:text-neutral-700 transition-colors">
                              <ArrowUpRight size={13} />
                            </Link>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="bg-white border border-neutral-100 rounded-xl p-8 text-center text-[13px] text-neutral-400">
                No companies yet. Run your Clay table and the companies will appear here automatically.
              </div>
            )}
          </div>

          {/* Right col */}
          <div className="flex flex-col gap-4">
            <div className="bg-white border border-neutral-100 rounded-xl p-4 flex flex-col gap-4">
              <p className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider">Performance</p>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Total', value: opps.length },
                  { label: 'Avg score', value: avgScore, color: scoreColor },
                  { label: 'Score 70+', value: highScore },
                  { label: 'Outreach sent', value: sent },
                ].map(s => (
                  <div key={s.label} className="bg-neutral-50 rounded-lg p-3">
                    <p className="text-[10px] text-neutral-400 mb-1">{s.label}</p>
                    <p className={cn('text-[18px] font-medium', s.color ?? 'text-neutral-900')}>{s.value}</p>
                  </div>
                ))}
              </div>
              {opps.length > 0 && (
                <div>
                  <div className="flex justify-between text-[11px] text-neutral-400 mb-1">
                    <span>Brief coverage</span><span>{briefed}/{opps.length}</span>
                  </div>
                  <div className="h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                    <div className="h-full bg-neutral-900 rounded-full"
                      style={{ width: `${opps.length ? Math.round((briefed / opps.length) * 100) : 0}%` }} />
                  </div>
                </div>
              )}
            </div>

            {topSignals.length > 0 && (
              <div className="bg-white border border-neutral-100 rounded-xl p-4 flex flex-col gap-3">
                <p className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider">Top Signals</p>
                {topSignals.map(([type, count]) => (
                  <div key={type}>
                    <div className="flex justify-between mb-1">
                      <span className="text-[12px] text-neutral-600 capitalize">{type}</span>
                      <span className="text-[11px] text-neutral-400">{count}</span>
                    </div>
                    <div className="h-1 bg-neutral-100 rounded-full overflow-hidden">
                      <div className="h-full bg-neutral-900 rounded-full"
                        style={{ width: `${Math.round((count / opps.length) * 100)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
