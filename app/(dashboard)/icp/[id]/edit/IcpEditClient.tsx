'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import type { IcpProfile } from '@/types'

const INDUSTRIES = ['B2B SaaS', 'Fintech', 'DevTools', 'AI/ML', 'MarTech', 'HR Tech', 'HealthTech', 'E-commerce']
const STAGES = ['pre_seed', 'seed', 'series_a', 'series_b']
const GEOS = ['United States', 'United Kingdom', 'Canada', 'Europe', 'LATAM']
const STAGE_LABELS: Record<string, string> = { pre_seed: 'Pre-seed', seed: 'Seed', series_a: 'Series A', series_b: 'Series B' }

const SIGNAL_FIELDS = [
  { key: 'hiring_sdrs', label: 'Hiring SDRs' },
  { key: 'recently_raised', label: 'Recently raised' },
  { key: 'founder_linkedin_active', label: 'Founder active on LinkedIn' },
  { key: 'hiring_ae', label: 'Hiring AEs' },
  { key: 'hiring_revops', label: 'Hiring RevOps' },
  { key: 'new_crm_tool', label: 'Adopted new CRM' },
]

function MultiSelect({ options, selected, onChange, labelMap }: {
  options: string[]; selected: string[]; onChange: (v: string[]) => void; labelMap?: Record<string, string>
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const active = selected.includes(o)
        return (
          <button key={o} type="button"
            onClick={() => onChange(active ? selected.filter(s => s !== o) : [...selected, o])}
            className={`text-[12px] px-3 py-1.5 rounded-md border transition-colors ${active ? 'bg-neutral-900 text-white border-neutral-900' : 'bg-white text-neutral-600 border-neutral-200 hover:border-neutral-400'}`}>
            {labelMap?.[o] ?? o}
          </button>
        )
      })}
    </div>
  )
}

export default function IcpEditClient({ icp }: { icp: IcpProfile }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const signals = icp.signals as unknown as Record<string, boolean>

  const [form, setForm] = useState({
    name: icp.name,
    industry: icp.industry ?? [],
    funding_stages: (icp.funding_stages ?? []) as string[],
    geography: icp.geography ?? [],
    headcount_min: icp.headcount_min?.toString() ?? '',
    headcount_max: icp.headcount_max?.toString() ?? '',
    signals: {
      hiring_sdrs: signals?.hiring_sdrs ?? false,
      recently_raised: signals?.recently_raised ?? false,
      founder_linkedin_active: signals?.founder_linkedin_active ?? false,
      hiring_ae: signals?.hiring_ae ?? false,
      hiring_revops: signals?.hiring_revops ?? false,
      new_crm_tool: signals?.new_crm_tool ?? false,
    },
  })

  async function handleSave() {
    if (!form.name.trim()) return setError('Name is required')
    setLoading(true)
    setError(null)
    const res = await fetch(`/api/icp/${icp.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...form,
        headcount_min: form.headcount_min ? parseInt(form.headcount_min) : null,
        headcount_max: form.headcount_max ? parseInt(form.headcount_max) : null,
      }),
    })
    if (!res.ok) { setError((await res.json()).error); setLoading(false); return }
    router.push(`/icp/${icp.id}`)
    router.refresh()
  }

  return (
    <div className="flex flex-col h-full">
      <div className="bg-white border-b border-neutral-100 px-6 py-3 flex items-center gap-3">
        <Link href={`/icp/${icp.id}`} className="text-neutral-400 hover:text-neutral-700 transition-colors">
          <ArrowLeft size={15} />
        </Link>
        <span className="text-[14px] font-medium text-neutral-900">Edit — {icp.name}</span>
      </div>

      <div className="flex-1 overflow-auto p-6">
        <div className="max-w-2xl flex flex-col gap-6">
          <div className="bg-white border border-neutral-100 rounded-xl p-5 flex flex-col gap-4">
            <div>
              <label className="block text-[12px] text-neutral-500 mb-1.5">Profile name</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full h-9 px-3 rounded-md border border-neutral-200 text-[13px] text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400" />
            </div>
            <div>
              <label className="block text-[12px] text-neutral-500 mb-2">Industry</label>
              <MultiSelect options={INDUSTRIES} selected={form.industry} onChange={(v) => setForm({ ...form, industry: v })} />
            </div>
            <div>
              <label className="block text-[12px] text-neutral-500 mb-2">Funding stage</label>
              <MultiSelect options={STAGES} selected={form.funding_stages} onChange={(v) => setForm({ ...form, funding_stages: v })} labelMap={STAGE_LABELS} />
            </div>
            <div>
              <label className="block text-[12px] text-neutral-500 mb-2">Geography</label>
              <MultiSelect options={GEOS} selected={form.geography} onChange={(v) => setForm({ ...form, geography: v })} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] text-neutral-500 mb-1.5">Min headcount</label>
                <input type="number" value={form.headcount_min} onChange={(e) => setForm({ ...form, headcount_min: e.target.value })}
                  className="w-full h-9 px-3 rounded-md border border-neutral-200 text-[13px] text-neutral-900 focus:outline-none focus:border-neutral-400" />
              </div>
              <div>
                <label className="block text-[12px] text-neutral-500 mb-1.5">Max headcount</label>
                <input type="number" value={form.headcount_max} onChange={(e) => setForm({ ...form, headcount_max: e.target.value })}
                  className="w-full h-9 px-3 rounded-md border border-neutral-200 text-[13px] text-neutral-900 focus:outline-none focus:border-neutral-400" />
              </div>
            </div>
          </div>

          <div className="bg-white border border-neutral-100 rounded-xl p-5">
            <label className="block text-[12px] text-neutral-500 mb-3">Buying signals to track</label>
            <div className="flex flex-col gap-2">
              {SIGNAL_FIELDS.map(({ key, label }) => (
                <label key={key} className="flex items-center gap-2.5 cursor-pointer">
                  <input type="checkbox"
                    checked={form.signals[key as keyof typeof form.signals]}
                    onChange={(e) => setForm({ ...form, signals: { ...form.signals, [key]: e.target.checked } })}
                    className="rounded border-neutral-300 accent-neutral-900" />
                  <span className="text-[13px] text-neutral-700">{label}</span>
                </label>
              ))}
            </div>
          </div>

          {error && <p className="text-[12px] text-red-600 bg-red-50 px-3 py-2 rounded-md">{error}</p>}

          <div className="flex gap-3">
            <button onClick={handleSave} disabled={loading}
              className="flex-1 h-9 bg-neutral-900 text-white text-[13px] font-medium rounded-md hover:opacity-90 disabled:opacity-50 transition-opacity">
              {loading ? 'Saving…' : 'Save changes'}
            </button>
            <Link href={`/icp/${icp.id}`}
              className="h-9 px-4 flex items-center text-[13px] text-neutral-600 border border-neutral-200 rounded-md hover:bg-neutral-50 transition-colors">
              Cancel
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
