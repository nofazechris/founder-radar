import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateOutreach } from '@/lib/openai/prompts/outreach'
import type { OutreachAssetType } from '@/types'

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { opportunity_id } = await request.json()
  if (!opportunity_id) return NextResponse.json({ error: 'Missing opportunity_id' }, { status: 400 })

  const { data: opportunity, error: oppError } = await supabase
    .from('opportunities')
    .select('*')
    .eq('id', opportunity_id)
    .single()

  if (oppError || !opportunity) {
    return NextResponse.json({ error: 'Opportunity not found' }, { status: 404 })
  }

  const { data: briefRow } = await supabase
    .from('gtm_briefs')
    .select('full_analysis')
    .eq('opportunity_id', opportunity_id)
    .single()

  if (!briefRow) {
    return NextResponse.json({ error: 'Generate a GTM brief first before creating outreach' }, { status: 422 })
  }

  const bundle = await generateOutreach(opportunity, briefRow.full_analysis)

  const assets = [
    { type: 'cold_email' as OutreachAssetType, content: `Subject: ${bundle.cold_email.subject}\n\n${bundle.cold_email.body}`, reasoning: bundle.cold_email.reasoning },
    { type: 'linkedin' as OutreachAssetType, content: bundle.linkedin.message, reasoning: bundle.linkedin.reasoning },
    { type: 'loom_script' as OutreachAssetType, content: bundle.loom_script.script, reasoning: bundle.loom_script.reasoning },
    { type: 'followup' as OutreachAssetType, content: bundle.followup.body, reasoning: bundle.followup.reasoning },
  ]

  const { error: insertError } = await supabase
    .from('outreach_assets')
    .upsert(
      assets.map((a) => ({ opportunity_id, asset_type: a.type, content: a.content, reasoning: a.reasoning })),
      { onConflict: 'opportunity_id,asset_type' }
    )

  if (insertError) return NextResponse.json({ error: insertError.message }, { status: 500 })
  return NextResponse.json(bundle)
}
