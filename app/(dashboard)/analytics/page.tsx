import { createClient } from '@/lib/supabase/server'
import AnalyticsClient from './AnalyticsClient'

export default async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ icp_id?: string }>
}) {
  const { icp_id: selectedIcpId } = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: icps } = await supabase
    .from('icp_profiles')
    .select('id, name')
    .eq('user_id', user?.id)

  let query = supabase
    .from('opportunities')
    .select(`
      id, opportunity_score, icp_match_score, buying_intent_score, signal_freshness_score,
      gtm_readiness_score, personalization_score, status, funding_stage, created_at, company_name, icp_id,
      icp_profiles!inner(user_id, name),
      signals(signal_type, signal_date),
      gtm_briefs(id)
    `)
    .eq('icp_profiles.user_id', user?.id)

  if (selectedIcpId) query = query.eq('icp_id', selectedIcpId)

  const { data: opportunities } = await query

  return (
    <AnalyticsClient
      opportunities={opportunities ?? []}
      icps={icps ?? []}
      selectedIcpId={selectedIcpId ?? null}
    />
  )
}
