export type FundingStage = 'pre_seed' | 'seed' | 'series_a' | 'series_b' | 'series_c_plus'
export type OpportunityStatus = 'new' | 'reviewed' | 'outreach_sent' | 'archived'
export type SignalType = 'funding' | 'hiring' | 'social' | 'tech' | 'news'
export type OutreachAssetType = 'cold_email' | 'linkedin' | 'loom_script' | 'followup'

export interface IcpSignals {
  hiring_sdrs: boolean
  recently_raised: boolean
  founder_linkedin_active: boolean
  hiring_ae: boolean
  hiring_revops: boolean
  new_crm_tool: boolean
}

export interface IcpProfile {
  id: string
  user_id: string
  name: string
  industry: string[]
  funding_stages: FundingStage[]
  geography: string[]
  headcount_min: number | null
  headcount_max: number | null
  signals: IcpSignals
  technologies: string[]
  custom_filters: Record<string, unknown>
  created_at: string
}

export type IcpProfileInsert = Omit<IcpProfile, 'id' | 'user_id' | 'created_at'>

export interface OpportunityScores {
  opportunity_score: number
  icp_match_score: number
  buying_intent_score: number
  signal_freshness_score: number
  gtm_readiness_score: number
  personalization_score: number
}

export interface Opportunity extends OpportunityScores {
  id: string
  icp_id: string
  company_name: string
  company_domain: string | null
  founder_name: string | null
  founder_linkedin: string | null
  founder_email: string | null
  funding_stage: FundingStage | null
  funding_amount: number | null
  funding_date: string | null
  headcount: number | null
  location: string | null
  tech_stack: string[]
  hiring_signals: Record<string, unknown>
  raw_clay_data: Record<string, unknown>
  status: OpportunityStatus
  created_at: string
}

export interface Signal {
  id: string
  opportunity_id: string
  signal_type: SignalType
  signal_date: string
  description: string
  source: string | null
  metadata: Record<string, unknown>
  created_at: string
}

export interface GtmBrief {
  id: string
  opportunity_id: string
  gtm_stage: string
  challenges: string[]
  positioning: string
  confidence: number
  full_analysis: GtmAnalysis
  generated_at: string
}

export interface GtmAnalysis {
  gtm_stage: string
  challenges: string[]
  positioning: string
  recommended_outreach_strategy: string
  why_now: string
  why_this_company_matters: string
  confidence: number
  reasoning: string
}

export interface OutreachAsset {
  id: string
  opportunity_id: string
  asset_type: OutreachAssetType
  content: string
  reasoning: string
  version: number
  created_at: string
}

export interface OutreachBundle {
  cold_email: { subject: string; body: string; reasoning: string }
  linkedin: { message: string; reasoning: string }
  loom_script: { script: string; reasoning: string }
  followup: { body: string; reasoning: string }
}

export interface ClayWebhookPayload {
  run_id: string
  table_name: string
  rows: ClayRow[]
}

export interface ClayRow {
  company_name?: string
  company_domain?: string
  founder_name?: string
  founder_linkedin?: string
  founder_email?: string
  funding_stage?: string
  funding_amount?: number
  funding_date?: string
  employee_count?: number
  location?: string
  tech_stack?: string[]
  hiring_signals?: Record<string, unknown>
  [key: string]: unknown
}

export interface ClaySyncJob {
  id: string
  icp_id: string
  status: 'pending' | 'running' | 'completed' | 'failed'
  records_fetched: number | null
  error: string | null
  started_at: string | null
  completed_at: string | null
}
