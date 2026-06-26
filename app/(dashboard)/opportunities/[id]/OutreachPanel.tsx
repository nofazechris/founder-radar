'use client'

import { useState } from 'react'
import { MailCheck, RefreshCw, Copy, Check, ChevronDown, ChevronUp, Send, Sparkles, User, Link2, Save } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { OutreachAsset, OutreachBundle } from '@/types'

const TABS = [
  { key: 'cold_email', label: 'Cold Email' },
  { key: 'linkedin', label: 'LinkedIn' },
  { key: 'loom_script', label: 'Loom Script' },
  { key: 'followup', label: 'Follow-up' },
]

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500) }}
      className="flex items-center gap-1 text-[11px] text-neutral-400 hover:text-neutral-700 transition-colors">
      {copied ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
      {copied ? 'Copied' : 'Copy'}
    </button>
  )
}

export default function OutreachPanel({
  opportunityId,
  existingAssets,
  hasBrief,
  onSwitchToBrief,
  founderEmail: initialEmail,
  founderLinkedin: initialLinkedin,
}: {
  opportunityId: string
  existingAssets: OutreachAsset[]
  hasBrief: boolean
  onSwitchToBrief?: () => void
  founderEmail?: string | null
  founderLinkedin?: string | null
}) {
  const [assets, setAssets] = useState<OutreachAsset[]>(existingAssets)
  const [bundle, setBundle] = useState<OutreachBundle | null>(null)
  const [activeTab, setActiveTab] = useState('cold_email')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showReasoning, setShowReasoning] = useState(false)

  const [founderEmail, setFounderEmail] = useState(initialEmail ?? '')
  const [founderLinkedin, setFounderLinkedin] = useState(initialLinkedin ?? '')
  const [savingContact, setSavingContact] = useState(false)
  const [contactSaved, setContactSaved] = useState(false)

  const [pushing, setPushing] = useState(false)
  const [pushSuccess, setPushSuccess] = useState(false)
  const [pushError, setPushError] = useState<string | null>(null)

  async function generate() {
    setLoading(true); setError(null)
    try {
      const res = await fetch('/api/ai/outreach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ opportunity_id: opportunityId }),
      })
      if (!res.ok) throw new Error((await res.json()).error)
      setBundle(await res.json())
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to generate outreach')
    } finally {
      setLoading(false)
    }
  }

  async function saveContact() {
    setSavingContact(true)
    await fetch(`/api/opportunities/${opportunityId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ founder_email: founderEmail, founder_linkedin: founderLinkedin }),
    })
    setSavingContact(false)
    setContactSaved(true)
    setTimeout(() => setContactSaved(false), 2000)
  }

  async function pushToSmartlead() {
    if (!founderEmail) return
    setPushing(true); setPushError(null)
    const res = await fetch('/api/smartlead/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ opportunity_id: opportunityId, founder_email: founderEmail }),
    })
    setPushing(false)
    if (!res.ok) { setPushError((await res.json()).error); return }
    setPushSuccess(true)
  }

  function getContent(type: string): { content: string; reasoning: string } | null {
    if (bundle) {
      if (type === 'cold_email') return { content: `Subject: ${bundle.cold_email.subject}\n\n${bundle.cold_email.body}`, reasoning: bundle.cold_email.reasoning }
      if (type === 'linkedin') return { content: bundle.linkedin.message, reasoning: bundle.linkedin.reasoning }
      if (type === 'loom_script') return { content: bundle.loom_script.script, reasoning: bundle.loom_script.reasoning }
      if (type === 'followup') return { content: bundle.followup.body, reasoning: bundle.followup.reasoning }
    }
    const asset = assets.find((a) => a.asset_type === type)
    if (asset) return { content: asset.content, reasoning: asset.reasoning }
    return null
  }

  const hasContent = bundle !== null || assets.length > 0
  const current = getContent(activeTab)

  if (!hasBrief) {
    return (
      <div className="px-5 py-10 text-center flex flex-col items-center gap-3">
        <p className="text-[13px] text-neutral-500">Generate a GTM brief first before creating outreach.</p>
        <button onClick={onSwitchToBrief}
          className="flex items-center gap-1.5 text-[12px] px-3 py-1.5 rounded-md bg-neutral-900 text-white hover:opacity-90 transition-opacity">
          <Sparkles size={12} /> Go to AI Brief
        </button>
      </div>
    )
  }

  return (
    <div>
      <div className="px-5 py-4 border-b border-neutral-100 flex flex-col gap-3">
        <p className="text-[12px] font-medium text-neutral-700">Founder contact</p>
        <div className="grid grid-cols-2 gap-2">
          <div className="flex items-center gap-2 h-9 px-3 rounded-md border border-neutral-200 bg-white">
            <User size={12} className="text-neutral-400 flex-shrink-0" />
            <input
              type="email"
              value={founderEmail}
              onChange={(e) => setFounderEmail(e.target.value)}
              placeholder="founder@company.com"
              className="flex-1 text-[12px] text-neutral-900 placeholder:text-neutral-400 focus:outline-none bg-transparent"
            />
          </div>
          <div className="flex items-center gap-2 h-9 px-3 rounded-md border border-neutral-200 bg-white">
            <Link2 size={12} className="text-neutral-400 flex-shrink-0" />
            <input
              type="url"
              value={founderLinkedin}
              onChange={(e) => setFounderLinkedin(e.target.value)}
              placeholder="linkedin.com/in/founder"
              className="flex-1 text-[12px] text-neutral-900 placeholder:text-neutral-400 focus:outline-none bg-transparent"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            onClick={saveContact}
            disabled={savingContact}
            className="flex items-center gap-1.5 text-[11px] px-2.5 py-1.5 rounded-md border border-neutral-200 text-neutral-600 hover:bg-neutral-50 transition-colors disabled:opacity-50"
          >
            {contactSaved ? <Check size={11} className="text-emerald-500" /> : <Save size={11} />}
            {contactSaved ? 'Saved' : savingContact ? 'Saving…' : 'Save contact'}
          </button>
        </div>
      </div>

      <div className="px-5 py-3.5 border-b border-neutral-100 flex items-center justify-between">
        <p className="text-[12px] text-neutral-500">
          {hasContent ? 'Personalised outreach based on GTM brief' : 'Generate outreach from your GTM brief'}
        </p>
        <button onClick={generate} disabled={loading}
          className="flex items-center gap-1.5 text-[12px] px-3 py-1.5 rounded-md border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 transition-colors disabled:opacity-50">
          {loading ? <RefreshCw size={12} className="animate-spin" /> : <MailCheck size={12} />}
          {hasContent ? 'Regenerate' : 'Generate outreach'}
        </button>
      </div>

      {error && <div className="px-5 py-3 bg-red-50 border-b border-red-100"><p className="text-[12px] text-red-600">{error}</p></div>}

      {loading && (
        <div className="px-5 py-10 text-center flex flex-col items-center gap-3">
          <RefreshCw size={18} className="animate-spin text-neutral-300" />
          <p className="text-[13px] text-neutral-400">Writing personalised outreach…</p>
        </div>
      )}

      {hasContent && !loading && (
        <>
          <div className="flex border-b border-neutral-100 px-2">
            {TABS.map((tab) => (
              <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                className={cn('text-[12px] py-2.5 px-3 -mb-px border-b-2 transition-colors',
                  activeTab === tab.key ? 'border-neutral-900 text-neutral-900 font-medium' : 'border-transparent text-neutral-400 hover:text-neutral-700')}>
                {tab.label}
              </button>
            ))}
          </div>

          {current && (
            <div className="p-5 flex flex-col gap-3">
              <div className="flex justify-end"><CopyButton text={current.content} /></div>
              <pre className="text-[13px] text-neutral-700 whitespace-pre-wrap font-sans leading-relaxed bg-neutral-50 rounded-lg p-4 border border-neutral-100">
                {current.content}
              </pre>
              <button onClick={() => setShowReasoning(!showReasoning)}
                className="flex items-center gap-1 text-[11px] text-neutral-400 hover:text-neutral-700 transition-colors self-start">
                Why this message? {showReasoning ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              </button>
              {showReasoning && (
                <div className="bg-neutral-50 rounded-lg px-4 py-3 border border-neutral-100">
                  <p className="text-[12px] text-neutral-600 italic">{current.reasoning}</p>
                </div>
              )}
            </div>
          )}

          <div className="px-5 pb-5 border-t border-neutral-100 pt-4 flex flex-col gap-3">
            <p className="text-[12px] font-medium text-neutral-700">Push to Smartlead</p>
            {pushSuccess ? (
              <div className="flex items-center gap-2 text-[12px] text-emerald-600 bg-emerald-50 px-3 py-2 rounded-md">
                <Check size={13} /> Campaign created successfully
              </div>
            ) : (
              <>
                <div className="flex gap-2">
                  <input type="email" value={founderEmail} onChange={(e) => setFounderEmail(e.target.value)}
                    placeholder="founder@company.com"
                    className="flex-1 h-9 px-3 rounded-md border border-neutral-200 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400" />
                  <button onClick={pushToSmartlead} disabled={pushing || !founderEmail}
                    className="flex items-center gap-1.5 text-[12px] px-3 py-1.5 rounded-md bg-neutral-900 text-white hover:opacity-90 disabled:opacity-40 transition-opacity">
                    {pushing ? <RefreshCw size={12} className="animate-spin" /> : <Send size={12} />}
                    {pushing ? 'Pushing…' : 'Send campaign'}
                  </button>
                </div>
                {pushError && <p className="text-[12px] text-red-600 bg-red-50 px-3 py-2 rounded-md">{pushError}</p>}
                <p className="text-[11px] text-neutral-400">Creates a Smartlead campaign with cold email + follow-up. Requires Smartlead API key in Settings.</p>
              </>
            )}
          </div>
        </>
      )}

      {!hasContent && !loading && (
        <div className="px-5 py-10 text-center text-[13px] text-neutral-400">
          Click &ldquo;Generate outreach&rdquo; to create personalised messages from the GTM brief.
        </div>
      )}
    </div>
  )
}
