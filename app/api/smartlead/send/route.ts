import { NextRequest, NextResponse } from 'next/server'
import { createClient, createServiceClient } from '@/lib/supabase/server'
import { createSmartleadCampaign, addLeadToCampaign, addSequenceToCampaign } from '@/lib/smartlead/client'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { opportunity_id, founder_email } = await request.json()
  if (!opportunity_id || !founder_email) {
    return NextResponse.json({ error: 'Missing opportunity_id or founder_email' }, { status: 400 })
  }

  const service = createServiceClient()
  const { data: settings } = await service
    .from('user_settings')
    .select('smartlead_api_key')
    .eq('user_id', user.id)
    .single()

  if (!settings?.smartlead_api_key) {
    return NextResponse.json({ error: 'Smartlead API key not configured. Add it in Settings → API Keys.' }, { status: 422 })
  }

  const { data: opp } = await supabase
    .from('opportunities')
    .select('*, icp_profiles!inner(user_id)')
    .eq('id', opportunity_id)
    .eq('icp_profiles.user_id', user.id)
    .single()

  if (!opp) return NextResponse.json({ error: 'Opportunity not found' }, { status: 404 })

  const { data: assets } = await supabase
    .from('outreach_assets')
    .select('*')
    .eq('opportunity_id', opportunity_id)
    .order('created_at', { ascending: false })

  const coldEmail = assets?.find((a) => a.asset_type === 'cold_email')
  const followup = assets?.find((a) => a.asset_type === 'followup')

  if (!coldEmail) {
    return NextResponse.json({ error: 'Generate outreach for this opportunity before pushing to Smartlead.' }, { status: 422 })
  }

  const apiKey = settings.smartlead_api_key
  const [subjectLine, ...bodyParts] = coldEmail.content.split('\n\n')
  const subject = subjectLine.replace('Subject: ', '')
  const body = bodyParts.join('\n\n')

  try {
    const campaign = await createSmartleadCampaign(apiKey, `FR - ${opp.company_name} - ${new Date().toLocaleDateString()}`)

    const sequences = [
      { seq_number: 1, subject, email_body: body, seq_delay_details: { delay_in_days: 0 } },
      ...(followup ? [{ seq_number: 2, subject: `Re: ${subject}`, email_body: followup.content, seq_delay_details: { delay_in_days: 3 } }] : []),
    ]
    await addSequenceToCampaign(apiKey, campaign.id, sequences)

    const nameParts = (opp.founder_name ?? '').split(' ')
    await addLeadToCampaign(apiKey, campaign.id, {
      email: founder_email,
      first_name: nameParts[0] ?? '',
      last_name: nameParts.slice(1).join(' ') ?? '',
      company_name: opp.company_name,
      custom_fields: {
        company_domain: opp.company_domain ?? '',
        funding_stage: opp.funding_stage ?? '',
        opportunity_score: String(opp.opportunity_score),
      },
    })

    await supabase.from('opportunities').update({ status: 'outreach_sent' }).eq('id', opportunity_id)

    return NextResponse.json({ campaign_id: campaign.id, success: true })
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Failed to create Smartlead campaign' }, { status: 502 })
  }
}
