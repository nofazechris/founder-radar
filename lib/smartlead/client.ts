const SMARTLEAD_BASE = 'https://server.smartlead.ai/api/v1'

export async function createSmartleadCampaign(apiKey: string, name: string) {
  const res = await fetch(`${SMARTLEAD_BASE}/campaigns/create?api_key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, track_settings: ['DONT_REPLY_TO_AN_EMAIL'] }),
  })
  if (!res.ok) throw new Error(`Smartlead error: ${res.statusText}`)
  return res.json()
}

export async function addLeadToCampaign(apiKey: string, campaignId: number, lead: {
  email: string
  first_name?: string
  last_name?: string
  company_name?: string
  custom_fields?: Record<string, string>
}) {
  const res = await fetch(`${SMARTLEAD_BASE}/campaigns/${campaignId}/leads?api_key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lead_list: [lead] }),
  })
  if (!res.ok) throw new Error(`Smartlead error: ${res.statusText}`)
  return res.json()
}

export async function addSequenceToCampaign(apiKey: string, campaignId: number, sequences: {
  seq_number: number
  subject: string
  email_body: string
  seq_delay_details: { delay_in_days: number }
}[]) {
  const res = await fetch(`${SMARTLEAD_BASE}/campaigns/${campaignId}/sequences?api_key=${apiKey}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sequences }),
  })
  if (!res.ok) throw new Error(`Smartlead error: ${res.statusText}`)
  return res.json()
}
