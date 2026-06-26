'use client'

import { useState } from 'react'
import { RefreshCw, Sparkles, ChevronDown, ChevronUp } from 'lucide-react'
import type { GtmBrief } from '@/types'

export default function GtmBriefPanel({
  opportunityId,
  existingBrief,
  onBriefGenerated,
}: {
  opportunityId: string
  existingBrief: GtmBrief | null
  onBriefGenerated: (brief: GtmBrief) => void
}) {
  const [brief, setBrief] = useState<GtmBrief | null>(existingBrief)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showReasoning, setShowReasoning] = useState(false)

  async function generate() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/ai/gtm-brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ opportunity_id: opportunityId }),
      })
      if (!res.ok) throw new Error((await res.json()).error)
      const data = await res.json()
      setBrief(data)
      onBriefGenerated(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate brief')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="px-5 py-10 text-center flex flex-col items-center gap-3">
        <RefreshCw size={18} className="animate-spin text-neutral-300" />
        <p className="text-[13px] text-neutral-400">Analyzing signals and generating GTM brief…</p>
      </div>
    )
  }

  if (!brief) {
    return (
      <div className="px-5 py-10 text-center flex flex-col items-center gap-3">
        <p className="text-[13px] text-neutral-500">No GTM brief generated yet.</p>
        {error && <p className="text-[12px] text-red-600 bg-red-50 px-3 py-2 rounded-md">{error}</p>}
        <button
          onClick={generate}
          className="flex items-center gap-1.5 text-[12px] px-3 py-1.5 rounded-md bg-neutral-900 text-white hover:opacity-90 transition-opacity"
        >
          <Sparkles size={12} /> Generate GTM brief
        </button>
      </div>
    )
  }

  const analysis = brief.full_analysis

  return (
    <div className="p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider">GTM Stage</span>
        <button onClick={generate} className="flex items-center gap-1 text-[11px] text-neutral-400 hover:text-neutral-700 transition-colors">
          <RefreshCw size={11} /> Regenerate
        </button>
      </div>
      <p className="text-[14px] text-neutral-900 font-medium">{brief.gtm_stage}</p>

      <div>
        <p className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-2">Challenges</p>
        <ul className="flex flex-col gap-1.5">
          {brief.challenges.map((c, i) => (
            <li key={i} className="text-[13px] text-neutral-700 flex gap-2">
              <span className="text-neutral-300">•</span> {c}
            </li>
          ))}
        </ul>
      </div>

      <div>
        <p className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5">Positioning</p>
        <p className="text-[13px] text-neutral-700">{brief.positioning}</p>
      </div>

      {analysis?.why_now && (
        <div className="bg-amber-50 border border-amber-100 rounded-lg p-3">
          <p className="text-[11px] font-medium text-amber-700 mb-1">Why now</p>
          <p className="text-[12px] text-amber-800">{analysis.why_now}</p>
        </div>
      )}

      {analysis?.recommended_outreach_strategy && (
        <div>
          <p className="text-[11px] font-medium text-neutral-400 uppercase tracking-wider mb-1.5">Recommended Strategy</p>
          <p className="text-[13px] text-neutral-700">{analysis.recommended_outreach_strategy}</p>
        </div>
      )}

      <div className="flex items-center justify-between pt-2 border-t border-neutral-100">
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-neutral-400">Confidence</span>
          <span className="text-[12px] font-medium text-neutral-700">{brief.confidence}%</span>
        </div>
        <button onClick={() => setShowReasoning(!showReasoning)} className="flex items-center gap-1 text-[11px] text-neutral-400 hover:text-neutral-700 transition-colors">
          Why this analysis? {showReasoning ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
        </button>
      </div>

      {showReasoning && analysis?.reasoning && (
        <div className="bg-neutral-50 rounded-lg px-4 py-3 border border-neutral-100">
          <p className="text-[12px] text-neutral-600 italic">{analysis.reasoning}</p>
        </div>
      )}
    </div>
  )
}
