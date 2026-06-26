import type { ClayRow, OpportunityScores } from '@/types'

const WEIGHTS = {
  icp_match: 25,
  buying_intent: 25,
  signal_freshness: 20,
  gtm_readiness: 20,
  personalization: 10,
}

interface ScoringInput {
  row: ClayRow
  icpIndustry: string[]
  icpFundingStages: string[]
  icpHeadcountMin: number | null
  icpHeadcountMax: number | null
  icpSignals: Record<string, boolean>
  icpGeography: string[]
}

function daysSince(dateStr: string | undefined): number {
  if (!dateStr) return 999
  const diff = Date.now() - new Date(dateStr).getTime()
  return Math.floor(diff / (1000 * 60 * 60 * 24))
}

function scoreIcpMatch(input: ScoringInput): number {
  let score = 0
  const { row, icpIndustry, icpFundingStages, icpHeadcountMin, icpHeadcountMax, icpGeography } = input

  if (icpIndustry.length === 0 || icpIndustry.some((i) => row.company_name?.toLowerCase().includes(i.toLowerCase()))) {
    score += 8
  }
  if (icpFundingStages.length === 0 || icpFundingStages.includes(row.funding_stage ?? '')) {
    score += 8
  }
  const hc = row.employee_count ?? 0
  const minOk = icpHeadcountMin === null || hc >= icpHeadcountMin
  const maxOk = icpHeadcountMax === null || hc <= icpHeadcountMax
  if (minOk && maxOk) score += 5

  if (icpGeography.length === 0 || icpGeography.some((g) => row.location?.toLowerCase().includes(g.toLowerCase()))) {
    score += 4
  }
  return Math.min(score, WEIGHTS.icp_match)
}

function scoreBuyingIntent(row: ClayRow): number {
  let score = 0
  const signals = row.hiring_signals as Record<string, boolean> | undefined
  if (signals?.hiring_sdrs) score += 10
  if (signals?.hiring_ae) score += 8
  if (signals?.new_crm_tool) score += 7
  return Math.min(score, WEIGHTS.buying_intent)
}

function scoreSignalFreshness(row: ClayRow): number {
  const days = daysSince(row.funding_date as string | undefined)
  if (days <= 7) return 20
  if (days >= 90) return 0
  return Math.round(20 * (1 - (days - 7) / 83))
}

function scoreGtmReadiness(row: ClayRow): number {
  let score = 0
  const days = daysSince(row.funding_date as string | undefined)
  if (days <= 30) score += 14
  else if (days <= 60) score += 8
  else if (days <= 90) score += 4

  const hc = row.employee_count ?? 0
  if (hc >= 5 && hc <= 50) score += 6
  else if (hc > 50 && hc <= 150) score += 3

  return Math.min(score, WEIGHTS.gtm_readiness)
}

function scorePersonalization(row: ClayRow, icpSignals: Record<string, boolean>): number {
  let score = 0
  const signals = row.hiring_signals as Record<string, boolean> | undefined
  if (icpSignals.founder_linkedin_active && signals?.founder_linkedin_active) score += 7
  if (row.founder_name) score += 3
  return Math.min(score, WEIGHTS.personalization)
}

export function scoreOpportunity(input: ScoringInput): OpportunityScores {
  const icp_match_score = scoreIcpMatch(input)
  const buying_intent_score = scoreBuyingIntent(input.row)
  const signal_freshness_score = scoreSignalFreshness(input.row)
  const gtm_readiness_score = scoreGtmReadiness(input.row)
  const personalization_score = scorePersonalization(input.row, input.icpSignals)

  const opportunity_score =
    icp_match_score + buying_intent_score + signal_freshness_score + gtm_readiness_score + personalization_score

  return { opportunity_score, icp_match_score, buying_intent_score, signal_freshness_score, gtm_readiness_score, personalization_score }
}

export function scoreLabel(score: number): 'high' | 'medium' | 'low' {
  if (score >= 70) return 'high'
  if (score >= 45) return 'medium'
  return 'low'
}
