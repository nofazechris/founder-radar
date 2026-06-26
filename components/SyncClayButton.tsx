'use client'

import { useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { RefreshCw, Check, X, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

type SyncJob = {
  id: string
  status: 'pending' | 'running' | 'completed' | 'failed'
  records_fetched: number | null
  error: string | null
}

export default function SyncClayButton({
  icps,
  defaultIcpId,
}: {
  icps: { id: string; name: string }[]
  defaultIcpId?: string | null
}) {
  const router = useRouter()
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [selectedIcp, setSelectedIcp] = useState(defaultIcpId ?? icps[0]?.id ?? '')
  const [syncing, setSyncing] = useState(false)
  const [job, setJob] = useState<SyncJob | null>(null)
  const [error, setError] = useState<string | null>(null)

  function selectIcp(id: string) {
    setSelectedIcp(id)
    setOpen(false)
    const params = new URLSearchParams()
    if (id) params.set('icp_id', id)
    router.push(`${pathname}?${params.toString()}`)
  }

  async function triggerSync() {
    if (!selectedIcp) return
    setSyncing(true)
    setError(null)
    setJob(null)

    const res = await fetch('/api/clay/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ icp_id: selectedIcp }),
    })

    const data = await res.json()

    if (!res.ok) {
      setError(data.error)
      setSyncing(false)
      return
    }

    setJob({ id: data.job_id, status: 'running', records_fetched: null, error: null })

    const poll = setInterval(async () => {
      const pollRes = await fetch(`/api/clay/sync?icp_id=${selectedIcp}`)
      const jobs: SyncJob[] = await pollRes.json()
      const latest = jobs.find((j: SyncJob) => j.id === data.job_id)
      if (latest) {
        setJob(latest)
        if (latest.status === 'completed' || latest.status === 'failed') {
          clearInterval(poll)
          setSyncing(false)
          if (latest.status === 'completed') router.refresh()
        }
      }
    }, 3000)

    setTimeout(() => { clearInterval(poll); setSyncing(false) }, 300000)
  }

  const selectedName = icps.find(i => i.id === selectedIcp)?.name ?? 'Select ICP'

  return (
    <div className="relative">
      <div className="flex items-center">
        <div className="relative">
          <button
            onClick={() => setOpen(!open)}
            className="flex items-center gap-1.5 text-[12px] h-8 px-3 rounded-l-md border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 transition-colors border-r-0"
          >
            <span className="max-w-[120px] truncate">{selectedName}</span>
            <ChevronDown size={11} />
          </button>
          {open && (
            <div className="absolute top-full left-0 mt-1 bg-white border border-neutral-200 rounded-lg shadow-sm z-20 min-w-[160px]">
              <button
                onClick={() => selectIcp('')}
                className={cn(
                  'w-full text-left px-3 py-2 text-[12px] hover:bg-neutral-50 transition-colors rounded-t-lg',
                  !selectedIcp ? 'text-neutral-900 font-medium' : 'text-neutral-500'
                )}
              >
                All ICPs
              </button>
              {icps.map(icp => (
                <button
                  key={icp.id}
                  onClick={() => selectIcp(icp.id)}
                  className={cn(
                    'w-full text-left px-3 py-2 text-[12px] hover:bg-neutral-50 transition-colors last:rounded-b-lg',
                    icp.id === selectedIcp ? 'text-neutral-900 font-medium' : 'text-neutral-600'
                  )}
                >
                  {icp.name}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          onClick={triggerSync}
          disabled={syncing || !selectedIcp}
          className="flex items-center gap-1.5 text-[12px] h-8 px-3 rounded-r-md border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50 transition-colors disabled:opacity-50"
        >
          <RefreshCw size={12} className={syncing ? 'animate-spin' : ''} />
          {syncing ? 'Syncing…' : 'Sync Clay'}
        </button>
      </div>

      {job && (
        <div className={cn(
          'absolute top-full right-0 mt-2 text-[11px] px-3 py-2 rounded-lg border flex items-center gap-2 whitespace-nowrap z-10',
          job.status === 'completed' ? 'bg-emerald-50 border-emerald-100 text-emerald-700' :
          job.status === 'failed' ? 'bg-red-50 border-red-100 text-red-600' :
          'bg-blue-50 border-blue-100 text-blue-700'
        )}>
          {job.status === 'running' && <RefreshCw size={11} className="animate-spin" />}
          {job.status === 'completed' && <Check size={11} />}
          {job.status === 'failed' && <X size={11} />}
          {job.status === 'running' && 'Clay is enriching…'}
          {job.status === 'completed' && `Done — ${job.records_fetched ?? 0} companies imported`}
          {job.status === 'failed' && (job.error ?? 'Sync failed')}
        </div>
      )}

      {error && (
        <div className="absolute top-full right-0 mt-2 text-[11px] px-3 py-2 rounded-lg border bg-red-50 border-red-100 text-red-600 whitespace-nowrap z-10 max-w-[280px]">
          {error}
        </div>
      )}
    </div>
  )
}
