import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const icpId = searchParams.get('icp_id')
  const status = searchParams.get('status')
  const minScore = searchParams.get('min_score')

  let query = supabase
    .from('opportunities')
    .select(`*, icp_profiles!inner(user_id), signals(id, signal_type, signal_date, description), gtm_briefs(id, gtm_stage, confidence)`)
    .eq('icp_profiles.user_id', user.id)
    .order('opportunity_score', { ascending: false })

  if (icpId) query = query.eq('icp_id', icpId)
  if (status) query = query.eq('status', status)
  if (minScore) query = query.gte('opportunity_score', parseInt(minScore))

  const { data, error } = await query

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
