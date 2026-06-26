'use client'

import { useMemo, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, Cell,
} from 'recharts'
import { AlertTriangle, ArrowUpRight, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import Link from 'next/link'

type Signal = { signal_type: string; signal_date: string }
type Opp = {
  id: string
  opportunity_score: number
  icp_match_score: number
  buying_intent_score: number
  signal_freshness_score: number
  gtm_readiness_score: number
  personalization_score: number
  status: string
  funding_stage: string | null
  created_at: string
  company_name: string
  icp_id: string
  icp_profiles: { name: string } | { name: string }[]
  signals: Signal[]
  gtm_briefs: { id: string }[]
}

const TOOLTIP = { fontSize: 12, borderRadius: 8, border: '1px solid #E5E7EB', boxShadow: 'none' }

function KpiCard({ label, value, sub, note, noteColor }: {
  label: string; value: string | number; sub?: string; note?: string; noteColor?: string
}) {
  return (
    <div className="bg-white border border-neutral-100 rounded-xl p-5">
      <p className="text-[11px] text-neutral-400 uppercase tracking-wider mb-2">{label}</p>
      <p className="text-[28px] font-medium text-neutral-900 leading-none">{value}</p>
      {sub && <p className="text-[12px] text-neutral-500 mt-1">{sub}</p>}
      {note && <p className={cn('text-[11px] mt-2 font-medium', noteColor ?? 'text-neutral-400')}>{note}</p>}
    </div>
  )
}

function Divider({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-3 mt-2">
      <p className="text-[13px] font-medium text-neutral-900 whitespace-nowrap">{title}</p>
      <div className="flex-1 h-px bg-neutral-100" />
    </div>
  )
}

function IcpDropdown({ icps, selectedIcpId }: { icps: { id: string; name: string }[]; selectedIcpId: string | null }) {
  const router = useRouter()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const selectedName = selectedIcpId ? icps.find(i => i.id === selectedIcpId)?.name ?? 'All ICPs' : 'All ICPs'

  function select(id: string) {
    setOpen(false)
    const params = new URLSearchParams()
    if (id) params.set('icp_id', id)
    router.push(`${pathname}?${params.toString()}`)
  }

  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 text-[12px] h-8 px-3 rounded-md border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 transition-colors">
        <span className="font-medium">{selectedName}</span>
        <ChevronDown size={11} />
      </button>
      {open && (
        <div className="absolute top-full right-0 mt-1 bg-white border border-neutral-200 rounded-lg shadow-sm z-20 min-w-[180px]">
          <button onClick={() => select('')}
            className={cn('w-full text-left px-3 py-2 text-[12px] hover:bg-neutral-50 transition-colors rounded-t-lg', !selectedIcpId ? 'text-neutral-900 font-medium' : 'text-neutral-500')}>
            All ICPs
          </button>
          {icps.map(icp => (
            <button key={icp.id} onClick={() => select(icp.id)}
              className={cn('w-full text-left px-3 py-2 text-[12px] hover:bg-neutral-50 transition-colors last:rounded-b-lg', icp.id === selectedIcpId ? 'text-neutral-900 font-medium' : 'text-neutral-600')}>
              {icp.name}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default function AnalyticsClient({
  opportunities,
  icps,
  selectedIcpId,
}: {
  opportunities: Opp[]
  icps: { id: string; name: string }[]
  selectedIcpId: string | null
}) {
  const total = opportunities.length

  const stats = useMemo(() => {
    if (!total) return null
    const briefed = opportunities.filter(o => o.gtm_briefs?.length > 0).length
    const sent = opportunities.filter(o => o.status === 'outreach_sent').length
    const reviewed = opportunities.filter(o => o.status === 'reviewed').length
    const highScore = opportunities.filter(o => o.opportunity_score >= 70).length
    const avgScore = Math.round(opportunities.reduce((s, o) => s + o.opportunity_score, 0) / total)
    const goingCold = opportunities.filter(o => {
      const days = (Date.now() - new Date(o.created_at).getTime()) / 86400000
      return o.opportunity_score >= 70 && o.status === 'new' && days >= 5
    })
    return { briefed, sent, reviewed, highScore, avgScore, goingCold }
  }, [opportunities, total])

  const timeline = useMemo(() => {
    const map: Record<string, number> = {}
    opportunities.forEach(o => {
      const d = new Date(o.created_at)
      const key = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      map[key] = (map[key] ?? 0) + 1
    })
    return Object.entries(map).slice(-10).map(([date, count]) => ({ date, count }))
  }, [opportunities])

  const icpData = useMemo(() => {
    const map: Record<string, { scores: number[]; sent: number; briefed: number }> = {}
    opportunities.forEach(o => {
      const name = (Array.isArray(o.icp_profiles) ? o.icp_profiles[0]?.name : o.icp_profiles?.name) ?? 'Unknown'
      if (!map[name]) map[name] = { scores: [], sent: 0, briefed: 0 }
      map[name].scores.push(o.opportunity_score)
      if (o.status === 'outreach_sent') map[name].sent++
      if (o.gtm_briefs?.length > 0) map[name].briefed++
    })
    return Object.entries(map).map(([name, d]) => ({
      name,
      opps: d.scores.length,
      avgScore: Math.round(d.scores.reduce((a, b) => a + b, 0) / d.scores.length),
      sent: d.sent,
      briefed: d.briefed,
    })).sort((a, b) => b.avgScore - a.avgScore)
  }, [opportunities])

  const signalData = useMemo(() => {
    const map: Record<string, { total: number; count: number }> = {}
    opportunities.forEach(o => {
      const seen = new Set((o.signals ?? []).map((s: Signal) => s.signal_type))
      seen.forEach(type => {
        if (!map[type]) map[type] = { total: 0, count: 0 }
        map[type].total += o.opportunity_score
        map[type].count++
      })
    })
    return Object.entries(map).map(([type, d]) => ({
      signal: type.charAt(0).toUpperCase() + type.slice(1),
      avgScore: Math.round(d.total / d.count),
      companies: d.count,
    })).sort((a, b) => b.avgScore - a.avgScore)
  }, [opportunities])

  const scoreDist = useMemo(() => [
    { range: '0–40', label: 'Low', count: opportunities.filter(o => o.opportunity_score < 40).length, color: '#FCA5A5' },
    { range: '40–60', label: 'Medium', count: opportunities.filter(o => o.opportunity_score >= 40 && o.opportunity_score < 60).length, color: '#FCD34D' },
    { range: '60–80', label: 'Good', count: opportunities.filter(o => o.opportunity_score >= 60 && o.opportunity_score < 80).length, color: '#6EE7B7' },
    { range: '80–100', label: 'Strong', count: opportunities.filter(o => o.opportunity_score >= 80).length, color: '#34D399' },
  ], [opportunities])

  const headerLabel = selectedIcpId ? (icps.find(i => i.id === selectedIcpId)?.name ?? 'ICP') : 'All ICPs'

  if (!total) {
    return (
      <div className="flex flex-col h-full">
        <div className="bg-white border-b border-neutral-100 px-6 py-3 flex items-center gap-3">
          <span className="text-[14px] font-medium text-neutral-900">Analytics</span>
          <div className="ml-auto"><IcpDropdown icps={icps} selectedIcpId={selectedIcpId} /></div>
        </div>
        <div className="flex-1 flex items-center justify-center flex-col gap-2">
          <p className="text-[14px] font-medium text-neutral-700">No data yet</p>
          <p className="text-[13px] text-neutral-400">Sync Clay with an ICP to start seeing analytics.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full">
      <div className="bg-white border-b border-neutral-100 px-6 py-3 flex items-center gap-3">
        <span className="text-[14px] font-medium text-neutral-900">Analytics</span>
        <span className="text-neutral-300">›</span>
        <span className="text-[13px] text-neutral-500">{headerLabel}</span>
        <div className="ml-auto"><IcpDropdown icps={icps} selectedIcpId={selectedIcpId} /></div>
      </div>

      <div className="flex-1 overflow-auto p-6 flex flex-col gap-8">

        {stats?.goingCold && stats.goingCold.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <AlertTriangle size={14} className="text-amber-600 flex-shrink-0" />
              <p className="text-[13px] font-medium text-amber-800">
                {stats.goingCold.length} strong {stats.goingCold.length === 1 ? 'lead has' : 'leads have'} been sitting untouched for 5+ days
              </p>
            </div>
            <div className="flex flex-col gap-1 pl-5">
              {stats.goingCold.slice(0, 4).map((o: Opp) => (
                <Link key={o.id} href={`/opportunities/${o.id}`}
                  className="flex items-center gap-1.5 text-[12px] text-amber-700 hover:text-amber-900 w-fit">
                  {o.company_name} — score {o.opportunity_score} <ArrowUpRight size={11} />
                </Link>
              ))}
            </div>
          </div>
        )}

        <div>
          <Divider title="Overview" />
          <div className="grid grid-cols-4 gap-3 mt-4">
            <KpiCard label="Total leads" value={total} sub="companies discovered" />
            <KpiCard
              label="Avg lead score"
              value={stats?.avgScore ?? 0}
              sub="out of 100"
              note={stats && stats.avgScore >= 70 ? '↑ Strong pipeline' : stats && stats.avgScore >= 50 ? '→ Room to improve' : '↓ Refine your ICP'}
              noteColor={stats && stats.avgScore >= 70 ? 'text-emerald-600' : stats && stats.avgScore >= 50 ? 'text-amber-600' : 'text-red-500'}
            />
            <KpiCard
              label="Ready to contact"
              value={stats?.highScore ?? 0}
              sub="scored 70 or above"
              note={`${total ? Math.round(((stats?.highScore ?? 0) / total) * 100) : 0}% of your feed`}
            />
            <KpiCard
              label="Outreach sent"
              value={stats?.sent ?? 0}
              sub="pushed to Smartlead"
              note={`${stats?.briefed ?? 0} briefs generated`}
            />
          </div>
        </div>

        <div>
          <Divider title="Pipeline status" />
          <p className="text-[12px] text-neutral-400 mt-1 mb-4">Where each lead currently sits in your workflow</p>
          <div className="bg-white border border-neutral-100 rounded-xl overflow-hidden">
            <table className="w-full text-[13px]">
              <thead>
                <tr className="border-b border-neutral-100 bg-neutral-50">
                  <th className="text-left py-3 px-5 text-[11px] font-medium text-neutral-500 uppercase tracking-wider">Stage</th>
                  <th className="text-left py-3 px-5 text-[11px] font-medium text-neutral-500 uppercase tracking-wider">Count</th>
                  <th className="text-left py-3 px-5 text-[11px] font-medium text-neutral-500 uppercase tracking-wider">Share of pipeline</th>
                  <th className="text-left py-3 px-5 text-[11px] font-medium text-neutral-500 uppercase tracking-wider">What this means</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { stage: 'New', count: opportunities.filter(o => o.status === 'new').length, meaning: 'Discovered but not yet reviewed', color: 'bg-blue-500' },
                  { stage: 'Reviewed', count: stats?.reviewed ?? 0, meaning: 'Looked at, brief not yet generated', color: 'bg-amber-400' },
                  { stage: 'Brief generated', count: stats?.briefed ?? 0, meaning: 'AI has analysed the signals', color: 'bg-purple-400' },
                  { stage: 'Outreach sent', count: stats?.sent ?? 0, meaning: 'Campaign pushed to Smartlead', color: 'bg-emerald-500' },
                ].map(row => (
                  <tr key={row.stage} className="border-b border-neutral-50 hover:bg-neutral-50/50">
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-2">
                        <div className={cn('w-2 h-2 rounded-full', row.color)} />
                        <span className="font-medium text-neutral-800">{row.stage}</span>
                      </div>
                    </td>
                    <td className="py-3 px-5 text-neutral-700">{row.count}</td>
                    <td className="py-3 px-5">
                      <div className="flex items-center gap-2">
                        <div className="w-24 h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                          <div className={cn('h-full rounded-full', row.color)} style={{ width: `${total ? Math.round((row.count / total) * 100) : 0}%` }} />
                        </div>
                        <span className="text-[12px] text-neutral-500">{total ? Math.round((row.count / total) * 100) : 0}%</span>
                      </div>
                    </td>
                    <td className="py-3 px-5 text-[12px] text-neutral-500">{row.meaning}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <Divider title="Lead quality" />
          <p className="text-[12px] text-neutral-400 mt-1 mb-4">How strong your leads are — you want most to be in the Good or Strong range</p>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-white border border-neutral-100 rounded-xl p-5">
              <p className="text-[12px] font-medium text-neutral-700 mb-4">Score distribution</p>
              <ResponsiveContainer width="100%" height={160}>
                <BarChart data={scoreDist} barSize={36}>
                  <XAxis dataKey="range" tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={TOOLTIP} formatter={(v) => [v, 'Companies']} />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {scoreDist.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              <div className="flex gap-4 mt-2">
                {scoreDist.map(s => (
                  <div key={s.range} className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ background: s.color }} />
                    <span className="text-[11px] text-neutral-500">{s.label} ({s.count})</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-neutral-100 rounded-xl p-5">
              <p className="text-[12px] font-medium text-neutral-700 mb-4">Leads discovered over time</p>
              {timeline.length > 1 ? (
                <ResponsiveContainer width="100%" height={160}>
                  <LineChart data={timeline}>
                    <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#9CA3AF' }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip contentStyle={TOOLTIP} formatter={(v) => [v, 'New leads']} />
                    <Line type="monotone" dataKey="count" stroke="#171717" strokeWidth={2} dot={{ r: 3, fill: '#171717' }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[160px] flex items-center justify-center">
                  <p className="text-[12px] text-neutral-400 text-center">Sync Clay regularly to build a history of lead discovery over time.</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {!selectedIcpId && (
          <div>
            <Divider title="What's working" />
            <p className="text-[12px] text-neutral-400 mt-1 mb-4">Which signals produce the strongest leads, and which ICP is performing best</p>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white border border-neutral-100 rounded-xl p-5">
                <p className="text-[12px] font-medium text-neutral-700 mb-1">Best signals by lead score</p>
                <p className="text-[11px] text-neutral-400 mb-4">When a company shows this signal, their average score is...</p>
                <ResponsiveContainer width="100%" height={160}>
                  <BarChart data={signalData} layout="vertical" barSize={16}>
                    <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
                    <YAxis dataKey="signal" type="category" tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} width={65} />
                    <Tooltip contentStyle={TOOLTIP} formatter={(v) => [`${v}/100`, 'Avg score']} />
                    <Bar dataKey="avgScore" fill="#171717" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-white border border-neutral-100 rounded-xl p-5">
                <p className="text-[12px] font-medium text-neutral-700 mb-1">ICP performance</p>
                <p className="text-[11px] text-neutral-400 mb-4">Which ICP definition is producing the best leads</p>
                <div className="flex flex-col gap-3">
                  {icpData.map((icp, i) => (
                    <div key={icp.name} className="flex flex-col gap-1">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {i === 0 && <span className="text-[10px] bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded font-medium">Best</span>}
                          <span className="text-[13px] font-medium text-neutral-800">{icp.name}</span>
                        </div>
                        <div className="flex items-center gap-3 text-[11px] text-neutral-500">
                          <span>{icp.opps} leads</span>
                          <span className={cn('font-medium', icp.avgScore >= 70 ? 'text-emerald-600' : 'text-amber-600')}>avg {icp.avgScore}</span>
                          <span>{icp.sent} sent</span>
                        </div>
                      </div>
                      <div className="h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                        <div className="h-full bg-neutral-900 rounded-full" style={{ width: `${icp.avgScore}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {selectedIcpId && (
          <div>
            <Divider title="What's working" />
            <p className="text-[12px] text-neutral-400 mt-1 mb-4">Which signals produce the strongest leads in this ICP</p>
            <div className="bg-white border border-neutral-100 rounded-xl p-5">
              <p className="text-[12px] font-medium text-neutral-700 mb-1">Best signals by lead score</p>
              <p className="text-[11px] text-neutral-400 mb-4">When a company shows this signal, their average score is...</p>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={signalData} layout="vertical" barSize={18}>
                  <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
                  <YAxis dataKey="signal" type="category" tick={{ fontSize: 11, fill: '#6B7280' }} axisLine={false} tickLine={false} width={65} />
                  <Tooltip contentStyle={TOOLTIP} formatter={(v) => [`${v}/100`, 'Avg score']} />
                  <Bar dataKey="avgScore" fill="#171717" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 mt-4">
              <p className="text-[12px] text-blue-700">
                <strong>Coming soon:</strong> once you send real campaigns through Smartlead for this ICP, reply rate, open rate, and bounce rate will appear here.
              </p>
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
