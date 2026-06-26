import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { icp_id } = await request.json()
  if (!icp_id) return NextResponse.json({ error: 'Missing icp_id' }, { status: 400 })

  const { data: icp } = await supabase
    .from('icp_profiles')
    .select('*')
    .eq('id', icp_id)
    .eq('user_id', user.id)
    .single()

  if (!icp) return NextResponse.json({ error: 'ICP not found' }, { status: 404 })

  const { data: settings } = await supabase
    .from('user_settings')
    .select('clay_webhook_secret')
    .eq('user_id', user.id)
    .single()

  const clayWebhookUrl = process.env.CLAY_TRIGGER_WEBHOOK_URL
  if (!clayWebhookUrl) {
    return NextResponse.json({ error: 'CLAY_TRIGGER_WEBHOOK_URL not configured. Add it to your .env.local file.' }, { status: 422 })
  }

  const { data: job } = await supabase
    .from('clay_sync_jobs')
    .insert({ icp_id, status: 'pending' })
    .select()
    .single()

  const clayPayload = {
    icp_id: icp.id,
    icp_name: icp.name,
    filters: {
      industry: icp.industry,
      funding_stages: icp.funding_stages,
      geography: icp.geography,
      headcount_min: icp.headcount_min,
      headcount_max: icp.headcount_max,
      signals: icp.signals,
    },
    webhook_return_url: `${process.env.NEXT_PUBLIC_APP_URL}/api/clay/webhook`,
    job_id: job?.id,
  }

  try {
    const clayRes = await fetch(clayWebhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-clay-secret': settings?.clay_webhook_secret ?? process.env.CLAY_WEBHOOK_SECRET ?? '',
      },
      body: JSON.stringify(clayPayload),
    })

    if (!clayRes.ok) {
      await supabase.from('clay_sync_jobs').update({ status: 'failed', error: 'Clay rejected the request' }).eq('id', job?.id)
      return NextResponse.json({ error: 'Clay rejected the sync request' }, { status: 502 })
    }

    await supabase.from('clay_sync_jobs').update({ status: 'running', started_at: new Date().toISOString() }).eq('id', job?.id)

    return NextResponse.json({ job_id: job?.id, status: 'running' })
  } catch (err) {
    await supabase.from('clay_sync_jobs').update({ status: 'failed', error: String(err) }).eq('id', job?.id)
    return NextResponse.json({ error: 'Failed to reach Clay' }, { status: 502 })
  }
}

export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const icp_id = searchParams.get('icp_id')

  let query = supabase
    .from('clay_sync_jobs')
    .select('*, icp_profiles!inner(user_id, name)')
    .eq('icp_profiles.user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(10)

  if (icp_id) query = query.eq('icp_id', icp_id)

  const { data } = await query
  return NextResponse.json(data ?? [])
}
