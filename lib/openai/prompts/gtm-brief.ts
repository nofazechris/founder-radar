import { z } from 'zod'
import { getOpenAI } from '../client'
import type { Opportunity, Signal, GtmAnalysis } from '@/types'

export const GtmAnalysisSchema = z.object({
  gtm_stage: z.string(),
  challenges: z.array(z.string()).min(1).max(5),
  positioning: z.string(),
  recommended_outreach_strategy: z.string(),
  why_now: z.string(),
  why_this_company_matters: z.string(),
  confidence: z.number().int().min(0).max(100),
  reasoning: z.string(),
})

const SYSTEM_PROMPT = `You are a senior GTM strategist with deep expertise in B2B SaaS go-to-market.
You analyze enriched data about startups and founders to produce actionable GTM intelligence.
You think in terms of buying signals, pipeline stages, and outbound positioning.
You are direct, specific, and always explain the "why" behind your analysis.
Never give generic advice. Every insight must be grounded in the specific signals provided.
Respond ONLY with valid JSON matching the provided schema. No prose, no markdown.`

function buildContext(opportunity: Opportunity, signals: Signal[]): string {
  const signalLines = signals
    .sort((a, b) => new Date(b.signal_date).getTime() - new Date(a.signal_date).getTime())
    .map((s) => `  - [${s.signal_date}] ${s.signal_type.toUpperCase()}: ${s.description}`)
    .join('\n')

  return `
COMPANY: ${opportunity.company_name}
DOMAIN: ${opportunity.company_domain ?? 'unknown'}
FOUNDER: ${opportunity.founder_name ?? 'unknown'}
FUNDING STAGE: ${opportunity.funding_stage ?? 'unknown'}
FUNDING AMOUNT: ${opportunity.funding_amount ? `$${(opportunity.funding_amount / 1_000_000).toFixed(1)}M` : 'unknown'}
FUNDING DATE: ${opportunity.funding_date ?? 'unknown'}
HEADCOUNT: ${opportunity.headcount ?? 'unknown'}
LOCATION: ${opportunity.location ?? 'unknown'}
TECH STACK: ${opportunity.tech_stack?.join(', ') || 'unknown'}

RECENT SIGNALS:
${signalLines || '  - No signals detected'}

OPPORTUNITY SCORES:
  - ICP Match: ${opportunity.icp_match_score}/25
  - Buying Intent: ${opportunity.buying_intent_score}/25
  - Signal Freshness: ${opportunity.signal_freshness_score}/20
  - GTM Readiness: ${opportunity.gtm_readiness_score}/20
  - Personalization: ${opportunity.personalization_score}/10
  - TOTAL: ${opportunity.opportunity_score}/100
`.trim()
}

export async function generateGtmBrief(opportunity: Opportunity, signals: Signal[]): Promise<GtmAnalysis> {
  const openai = getOpenAI()
  const context = buildContext(opportunity, signals)

  const userPrompt = `
Analyze this startup and generate a GTM intelligence brief.

${context}

Return a JSON object with these exact fields:
{
  "gtm_stage": "One sentence describing their current GTM stage",
  "challenges": ["Array of 2-4 specific GTM pain points based on the signals"],
  "positioning": "One sentence on how to position an outbound solution for them",
  "recommended_outreach_strategy": "Specific channel + approach recommendation",
  "why_now": "Why this is the right moment to reach out — based on the signals",
  "why_this_company_matters": "Why this company is a strong fit — based on the data",
  "confidence": 0-100 integer confidence in this analysis,
  "reasoning": "2-3 sentences explaining how you arrived at this analysis"
}
`.trim()

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    temperature: 0.3,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userPrompt },
    ],
  })

  const raw = response.choices[0]?.message?.content
  if (!raw) throw new Error('Empty response from OpenAI')

  const parsed = JSON.parse(raw)
  return GtmAnalysisSchema.parse(parsed)
}
