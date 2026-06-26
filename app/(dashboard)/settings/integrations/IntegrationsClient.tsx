'use client'

import { CheckCircle2, Circle, ExternalLink } from 'lucide-react'
import type { UserSettings } from '@/types/settings'

export default function IntegrationsClient({ settings }: { settings: UserSettings | null }) {
  const integrations = [
    {
      name: 'Clay',
      desc: 'Enriches companies matching your ICP and sends them to Founder Radar via webhook.',
      connected: !!settings?.clay_webhook_secret,
      setup: [
        'Go to Settings → API Keys and set a Clay Webhook Secret',
        'In your Clay table, add a header x-clay-secret matching that value',
        'Add header x-clay-icp-id with the ICP profile ID (found on the ICP detail page)',
        `Point Clay's outgoing webhook to ${process.env.NEXT_PUBLIC_APP_URL ?? 'your-app-url'}/api/clay/webhook`,
      ],
    },
    {
      name: 'OpenAI',
      desc: 'Powers GTM brief generation and outreach copywriting.',
      connected: !!settings?.openai_api_key,
      setup: ['Go to Settings → API Keys and paste your OpenAI API key (starts with sk-)'],
    },
    {
      name: 'Smartlead',
      desc: 'Pushes generated outreach as live email campaigns.',
      connected: !!settings?.smartlead_api_key,
      setup: ['Go to Settings → API Keys and paste your Smartlead API key', 'Make sure you have at least one warmed-up sending account connected in Smartlead'],
    },
  ]

  return (
    <div className="flex flex-col h-full">
      <div className="bg-white border-b border-neutral-100 px-6 py-3">
        <span className="text-[14px] font-medium text-neutral-900">Integrations</span>
      </div>

      <div className="flex-1 overflow-auto p-6">
        <div className="max-w-2xl flex flex-col gap-4">
          {integrations.map((integration) => (
            <div key={integration.name} className="bg-white border border-neutral-100 rounded-xl p-5">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  {integration.connected ? <CheckCircle2 size={15} className="text-emerald-500" /> : <Circle size={15} className="text-neutral-300" />}
                  <span className="text-[14px] font-medium text-neutral-900">{integration.name}</span>
                </div>
                <span className={integration.connected ? 'text-[11px] text-emerald-600 font-medium' : 'text-[11px] text-neutral-400'}>
                  {integration.connected ? 'Connected' : 'Not connected'}
                </span>
              </div>
              <p className="text-[12px] text-neutral-500 mb-3">{integration.desc}</p>
              <div className="bg-neutral-50 rounded-lg p-3 flex flex-col gap-1.5">
                {integration.setup.map((step, i) => (
                  <p key={i} className="text-[11px] text-neutral-500">{i + 1}. {step}</p>
                ))}
              </div>
            </div>
          ))}

          <a href="https://docs.clay.com" target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-[12px] text-neutral-500 hover:text-neutral-800 transition-colors">
            View Clay documentation <ExternalLink size={11} />
          </a>
        </div>
      </div>
    </div>
  )
}
