import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { mapRowToOpportunity, extractSignalsFromRow } from '@/lib/clay/processor'

export async function POST(request: NextRequest) {
  // Verify webhook secret
  const secret = request.headers.get('x-clay-secret')
  if (secret !== process.env.CLAY_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createServiceClient()

  let payload: {
    table_name: string
    user_email?: string
    rows: Record<string, unknown>[]
  }

  try {
    payload = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const { table_name, rows, user_email } = payload

  if (!table_name || !rows?.length) {
    return NextResponse.json({ error: 'Missing table_name or rows' }, { status: 400 })
  }

  // Find the user — either by email header or get first user (for single-tenant demo)
  let userId: string | null = null

  if (user_email) {
    const { data: userData } = await supabase.auth.admin.listUsers()
    const user = userData?.users?.find(u => u.email === user_email)
    userId = user?.id ?? null
  }

  if (!userId) {
    // Fallback: get most recently created user (works for single-user setup)
    const { data: userData } = await supabase.auth.admin.listUsers()
    if (userData?.users?.length) {
      userId = userData.users.sort((a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )[0].id
    }
  }

  if (!userId) {
    return NextResponse.json({ error: 'No user found' }, { status: 404 })
  }

  // Auto-create or find ICP from table_name
  const { data: existingIcp } = await supabase
    .from('icp_profiles')
    .select('*')
    .eq('user_id', userId)
    .eq('clay_table_name', table_name)
    .single()

  let icp = existingIcp

  if (!icp) {
    const { data: newIcp, error: icpError } = await supabase
      .from('icp_profiles')
      .insert({
        user_id: userId,
        name: table_name,
        clay_table_name: table_name,
        auto_created: true,
        industry: [],
        funding_stages: [],
        geography: [],
        signals: {
          hiring_sdrs: false,
          recently_raised: false,
          founder_linkedin_active: false,
          hiring_ae: false,
          hiring_revops: false,
          new_crm_tool: false,
        },
      })
      .select()
      .single()

    if (icpError || !newIcp) {
      return NextResponse.json({ error: 'Failed to create ICP' }, { status: 500 })
    }
    icp = newIcp
  }

  // Process each row
  let inserted = 0
  const errors: string[] = []

  for (const row of rows) {
    try {
      const opportunityData = {
        ...mapRowToOpportunity(row as Parameters<typeof mapRowToOpportunity>[0], icp),
        clay_table_name: table_name,
      }

      // Upsert by company_domain + icp_id to avoid duplicates
      const upsertKey = row.company_domain
        ? { company_domain: row.company_domain as string, icp_id: icp.id }
        : null

      let opportunity
      if (upsertKey) {
        const { data } = await supabase
          .from('opportunities')
          .upsert(opportunityData, { onConflict: 'company_domain,icp_id', ignoreDuplicates: false })
          .select()
          .single()
        opportunity = data
      } else {
        const { data } = await supabase
          .from('opportunities')
          .insert(opportunityData)
          .select()
          .single()
        opportunity = data
      }

      if (!opportunity) continue

      // Insert signals (delete old ones first to avoid duplicates)
      await supabase.from('signals').delete().eq('opportunity_id', opportunity.id)
      const signals = extractSignalsFromRow(row as Parameters<typeof extractSignalsFromRow>[0])
      if (signals.length > 0) {
        await supabase.from('signals').insert(
          signals.map(s => ({ ...s, opportunity_id: opportunity.id }))
        )
      }

      inserted++
    } catch (err) {
      errors.push(String(err))
    }
  }

  return NextResponse.json({
    success: true,
    icp_id: icp.id,
    icp_name: icp.name,
    inserted,
    total: rows.length,
    errors: errors.length > 0 ? errors : undefined,
  })
}
