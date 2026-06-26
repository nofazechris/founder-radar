import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { generateGtmBrief } from '@/lib/openai/prompts/gtm-brief'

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

  const { data: signals } = await supabase
    .from('signals')
    .select('*')
    .eq('opportunity_id', opportunity_id)
    .order('signal_date', { ascending: false })

  const analysis = await generateGtmBrief(opportunity, signals ?? [])

  const { data: brief, error: briefError } = await supabase
    .from('gtm_briefs')
    .upsert({
      opportunity_id,
      gtm_stage: analysis.gtm_stage,
      challenges: analysis.challenges,
      positioning: analysis.positioning,
      confidence: analysis.confidence,
      full_analysis: analysis,
    }, { onConflict: 'opportunity_id' })
    .select()
    .single()

  if (briefError) return NextResponse.json({ error: briefError.message }, { status: 500 })
  return NextResponse.json(brief)
}
