'use client'

import { useState } from 'react'
import { Sparkles, MailCheck } from 'lucide-react'
import { cn } from '@/lib/utils'
import GtmBriefPanel from './GtmBriefPanel'
import OutreachPanel from './OutreachPanel'
import type { GtmBrief, OutreachAsset } from '@/types'

const TABS = [
  { key: 'brief', label: 'AI GTM Brief', icon: Sparkles },
  { key: 'outreach', label: 'Outreach', icon: MailCheck },
]

export default function OpportunityTabs({
  opportunityId,
  existingBrief,
  existingAssets,
  founderEmail,
  founderLinkedin,
}: {
  opportunityId: string
  existingBrief: GtmBrief | null
  existingAssets: OutreachAsset[]
  founderEmail?: string | null
  founderLinkedin?: string | null
}) {
  const [activeTab, setActiveTab] = useState('brief')
  const [brief, setBrief] = useState<GtmBrief | null>(existingBrief)

  return (
    <div className="bg-white border border-neutral-100 rounded-xl overflow-hidden">
      <div className="flex border-b border-neutral-100">
        {TABS.map((tab) => {
          const Icon = tab.icon
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                'flex items-center gap-2 px-5 py-3 text-[13px] border-b-2 transition-colors',
                activeTab === tab.key
                  ? 'border-neutral-900 text-neutral-900 font-medium'
                  : 'border-transparent text-neutral-400 hover:text-neutral-700'
              )}
            >
              <Icon size={13} />
              {tab.label}
              {tab.key === 'brief' && brief && <span className="ml-1 w-1.5 h-1.5 rounded-full bg-emerald-500" />}
              {tab.key === 'outreach' && existingAssets.length > 0 && <span className="ml-1 w-1.5 h-1.5 rounded-full bg-emerald-500" />}
            </button>
          )
        })}
      </div>

      <div>
        {activeTab === 'brief' && (
          <GtmBriefPanel
            opportunityId={opportunityId}
            existingBrief={brief}
            onBriefGenerated={(newBrief) => {
              setBrief(newBrief)
              setTimeout(() => setActiveTab('outreach'), 800)
            }}
          />
        )}
        {activeTab === 'outreach' && (
          <OutreachPanel
            opportunityId={opportunityId}
            existingAssets={existingAssets}
            hasBrief={!!brief}
            onSwitchToBrief={() => setActiveTab('brief')}
            founderEmail={founderEmail}
            founderLinkedin={founderLinkedin}
          />
        )}
      </div>
    </div>
  )
}
