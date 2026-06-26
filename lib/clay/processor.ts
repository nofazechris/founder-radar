import type { ClayRow, IcpProfile } from '@/types'
import { scoreOpportunity } from '@/lib/scoring/opportunity-scorer'

function normalizeFundingStage(raw: string | undefined): string | null {
  if (!raw) return null
  const lower = raw.toLowerCase()
  if (lower.includes('pre') || lower.includes('angel')) return 'pre_seed'
  if (lower.includes('seed')) return 'seed'
  if (lower.includes('series a')) return 'series_a'
  if (lower.includes('series b')) return 'series_b'
  if (lower.includes('series c') || lower.includes('series d') || lower.includes('growth')) return 'series_c_plus'
  return null
}

export function extractSignalsFromRow(row: ClayRow) {
  const signals = []
  const now = new Date().toISOString().split('T')[0]

  if (row.funding_date) {
    signals.push({
      signal_type: 'funding' as const,
      signal_date: row.funding_date,
      description: `Raised ${row.funding_stage ?? 'funding'}${row.funding_amount ? ` ($${(row.funding_amount / 1_000_000).toFixed(1)}M)` : ''}`,
      source: 'clay',
      metadata: { amount: row.funding_amount, stage: row.funding_stage },
    })
  }

  const hs = row.hiring_signals as Record<string, boolean> | undefined
  if (hs?.hiring_sdrs) signals.push({ signal_type: 'hiring' as const, signal_date: now, description: 'Hiring SDR / Sales Development Representative', source: 'clay', metadata: { role: 'sdr' } })
  if (hs?.hiring_ae) signals.push({ signal_type: 'hiring' as const, signal_date: now, description: 'Hiring Account Executive', source: 'clay', metadata: { role: 'ae' } })
  if (hs?.hiring_revops) signals.push({ signal_type: 'hiring' as const, signal_date: now, description: 'Hiring Revenue Operations / Sales Operations', source: 'clay', metadata: { role: 'revops' } })
  if (hs?.founder_linkedin_active) signals.push({ signal_type: 'social' as const, signal_date: now, description: 'Founder actively posting on LinkedIn', source: 'clay', metadata: { platform: 'linkedin' } })
  if (hs?.new_crm_tool) signals.push({ signal_type: 'tech' as const, signal_date: now, description: 'Recently adopted new CRM or sales tool', source: 'clay', metadata: {} })

  return signals
}

export function mapRowToOpportunity(row: ClayRow, icp: IcpProfile) {
  const scores = scoreOpportunity({
    row,
    icpIndustry: icp.industry,
    icpFundingStages: icp.funding_stages,
    icpHeadcountMin: icp.headcount_min,
    icpHeadcountMax: icp.headcount_max,
    icpSignals: icp.signals as unknown as Record<string, boolean>,
    icpGeography: icp.geography,
  })

  return {
    icp_id: icp.id,
    company_name: row.company_name ?? 'Unknown Company',
    company_domain: row.company_domain ?? null,
    founder_name: row.founder_name ?? null,
    founder_linkedin: row.founder_linkedin ?? null,
    founder_email: row.founder_email ?? null,
    funding_stage: normalizeFundingStage(row.funding_stage),
    funding_amount: row.funding_amount ?? null,
    funding_date: row.funding_date ?? null,
    headcount: row.employee_count ?? null,
    location: row.location ?? null,
    tech_stack: row.tech_stack ?? [],
    hiring_signals: (row.hiring_signals as Record<string, unknown>) ?? {},
    raw_clay_data: row as Record<string, unknown>,
    status: 'new' as const,
    ...scores,
  }
}
