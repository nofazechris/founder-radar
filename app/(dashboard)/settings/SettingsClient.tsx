'use client'

import { useState } from 'react'
import { Check, Save } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { UserSettings } from '@/types/settings'

const TABS = ['Profile', 'API Keys', 'Scoring', 'Notifications']

export default function SettingsClient({ settings, email }: { settings: UserSettings; email: string }) {
  const [activeTab, setActiveTab] = useState('API Keys')
  const [form, setForm] = useState({
    openai_api_key: '',
    smartlead_api_key: '',
    clay_webhook_secret: settings?.clay_webhook_secret ?? '',
    weight_icp_match: settings?.weight_icp_match ?? 25,
    weight_buying_intent: settings?.weight_buying_intent ?? 25,
    weight_signal_freshness: settings?.weight_signal_freshness ?? 20,
    weight_gtm_readiness: settings?.weight_gtm_readiness ?? 20,
    weight_personalization: settings?.weight_personalization ?? 10,
    notify_high_score_threshold: settings?.notify_high_score_threshold ?? 70,
    notify_email_enabled: settings?.notify_email_enabled ?? false,
  })
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  async function handleSave() {
    setSaving(true)
    const payload = Object.fromEntries(Object.entries(form).filter(([, v]) => v !== ''))
    await fetch('/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const weightTotal = form.weight_icp_match + form.weight_buying_intent + form.weight_signal_freshness + form.weight_gtm_readiness + form.weight_personalization

  return (
    <div className="flex flex-col h-full">
      <div className="bg-white border-b border-neutral-100 px-6 py-3">
        <span className="text-[14px] font-medium text-neutral-900">Settings</span>
      </div>

      <div className="flex-1 overflow-auto p-6">
        <div className="max-w-2xl flex flex-col gap-5">
          <div className="flex gap-1 border-b border-neutral-100">
            {TABS.map((tab) => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                className={cn('text-[13px] px-3 py-2 -mb-px border-b-2 transition-colors',
                  activeTab === tab ? 'border-neutral-900 text-neutral-900 font-medium' : 'border-transparent text-neutral-400 hover:text-neutral-700')}>
                {tab}
              </button>
            ))}
          </div>

          {activeTab === 'Profile' && (
            <div className="bg-white border border-neutral-100 rounded-xl p-5 flex flex-col gap-3">
              <div>
                <label className="block text-[12px] text-neutral-500 mb-1.5">Email</label>
                <input value={email} disabled className="w-full h-9 px-3 rounded-md border border-neutral-200 text-[13px] text-neutral-500 bg-neutral-50" />
              </div>
            </div>
          )}

          {activeTab === 'API Keys' && (
            <div className="bg-white border border-neutral-100 rounded-xl p-5 flex flex-col gap-4">
              <div>
                <label className="block text-[12px] text-neutral-500 mb-1.5">OpenAI API Key</label>
                <input type="password" value={form.openai_api_key} onChange={(e) => setForm({ ...form, openai_api_key: e.target.value })}
                  placeholder={settings?.openai_api_key ?? 'sk-...'}
                  className="w-full h-9 px-3 rounded-md border border-neutral-200 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400" />
              </div>
              <div>
                <label className="block text-[12px] text-neutral-500 mb-1.5">Smartlead API Key</label>
                <input type="password" value={form.smartlead_api_key} onChange={(e) => setForm({ ...form, smartlead_api_key: e.target.value })}
                  placeholder={settings?.smartlead_api_key ?? 'Enter API key'}
                  className="w-full h-9 px-3 rounded-md border border-neutral-200 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400" />
              </div>
              <div>
                <label className="block text-[12px] text-neutral-500 mb-1.5">Clay Webhook Secret</label>
                <input value={form.clay_webhook_secret} onChange={(e) => setForm({ ...form, clay_webhook_secret: e.target.value })}
                  placeholder="Used to verify incoming Clay webhooks"
                  className="w-full h-9 px-3 rounded-md border border-neutral-200 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400" />
              </div>
            </div>
          )}

          {activeTab === 'Scoring' && (
            <div className="bg-white border border-neutral-100 rounded-xl p-5 flex flex-col gap-4">
              <p className={cn('text-[12px]', weightTotal === 100 ? 'text-neutral-400' : 'text-red-500')}>
                Total: {weightTotal}/100 {weightTotal !== 100 && '— weights should sum to 100'}
              </p>
              {[
                { key: 'weight_icp_match', label: 'ICP Match' },
                { key: 'weight_buying_intent', label: 'Buying Intent' },
                { key: 'weight_signal_freshness', label: 'Signal Freshness' },
                { key: 'weight_gtm_readiness', label: 'GTM Readiness' },
                { key: 'weight_personalization', label: 'Personalization' },
              ].map(({ key, label }) => (
                <div key={key}>
                  <div className="flex justify-between mb-1.5">
                    <span className="text-[12px] text-neutral-600">{label}</span>
                    <span className="text-[12px] text-neutral-400">{form[key as keyof typeof form]}</span>
                  </div>
                  <input type="range" min={0} max={50} value={form[key as keyof typeof form] as number}
                    onChange={(e) => setForm({ ...form, [key]: parseInt(e.target.value) })}
                    className="w-full accent-neutral-900" />
                </div>
              ))}
            </div>
          )}

          {activeTab === 'Notifications' && (
            <div className="bg-white border border-neutral-100 rounded-xl p-5 flex flex-col gap-4">
              <div>
                <label className="block text-[12px] text-neutral-500 mb-1.5">High score notification threshold</label>
                <input type="number" value={form.notify_high_score_threshold}
                  onChange={(e) => setForm({ ...form, notify_high_score_threshold: parseInt(e.target.value) })}
                  className="w-full h-9 px-3 rounded-md border border-neutral-200 text-[13px] text-neutral-900 focus:outline-none focus:border-neutral-400" />
              </div>
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input type="checkbox" checked={form.notify_email_enabled}
                  onChange={(e) => setForm({ ...form, notify_email_enabled: e.target.checked })}
                  className="rounded border-neutral-300 accent-neutral-900" />
                <span className="text-[13px] text-neutral-700">Email me when a high-score opportunity arrives</span>
              </label>
            </div>
          )}

          <button onClick={handleSave} disabled={saving}
            className="self-start flex items-center gap-1.5 h-9 px-4 bg-neutral-900 text-white text-[13px] font-medium rounded-md hover:opacity-90 disabled:opacity-50 transition-opacity">
            {saved ? <Check size={13} /> : <Save size={13} />}
            {saved ? 'Saved' : saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </div>
    </div>
  )
}
