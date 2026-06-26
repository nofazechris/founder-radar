export interface UserSettings {
  id: string
  user_id: string
  openai_api_key: string | null
  smartlead_api_key: string | null
  clay_webhook_secret: string | null
  weight_icp_match: number
  weight_buying_intent: number
  weight_signal_freshness: number
  weight_gtm_readiness: number
  weight_personalization: number
  notify_high_score_threshold: number
  notify_email_enabled: boolean
  default_icp_id: string | null
  updated_at: string
}
