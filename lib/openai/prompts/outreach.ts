import { z } from 'zod'
import { getOpenAI } from '../client'
import type { Opportunity, GtmAnalysis, OutreachBundle } from '@/types'

const OutreachBundleSchema = z.object({
  cold_email: z.object({ subject: z.string(), body: z.string(), reasoning: z.string() }),
  linkedin: z.object({ message: z.string(), reasoning: z.string() }),
  loom_script: z.object({ script: z.string(), reasoning: z.string() }),
  followup: z.object({ body: z.string(), reasoning: z.string() }),
})

const SYSTEM_PROMPT = `You are an elite B2B outbound copywriter who specializes in personalized cold outreach for GTM and sales tools.
Your messages are short, specific, and relevant — never generic.
You write like a human who did their research, not like a template.
Every message must reference a specific signal or context detail.
Cold emails: max 5 sentences. LinkedIn: max 3 sentences. Follow-up: max 3 sentences.
Loom scripts: 60-90 second spoken script.
For each asset, include a reasoning field explaining exactly why you wrote it this way.
Respond ONLY with valid JSON. No prose, no markdown.`

export async function generateOutreach(opportunity: Opportunity, brief: GtmAnalysis): Promise<OutreachBundle> {
  const openai = getOpenAI()

  const userPrompt = `
Generate a full outreach bundle for the following opportunity.

COMPANY: ${opportunity.company_name}
FOUNDER: ${opportunity.founder_name ?? 'the founder'}
FUNDING: ${opportunity.funding_stage} ${opportunity.funding_amount ? `($${(opportunity.funding_amount / 1_000_000).toFixed(1)}M)` : ''}
FUNDING DATE: ${opportunity.funding_date ?? 'recently'}
HEADCOUNT: ${opportunity.headcount ?? 'growing team'}

GTM INTELLIGENCE:
- Stage: ${brief.gtm_stage}
- Challenges: ${brief.challenges.join(', ')}
- Positioning: ${brief.positioning}
- Why now: ${brief.why_now}

Generate a JSON object with:
{
  "cold_email": { "subject": "Short, specific subject line (under 8 words)", "body": "Max 5 sentence email. Start with a specific observation about them. End with one soft CTA.", "reasoning": "Why this specific angle was chosen" },
  "linkedin": { "message": "Max 3 sentences. Conversational. Reference something specific.", "reasoning": "Why this approach on LinkedIn" },
  "loom_script": { "script": "60-90 second spoken script. Include: hook (10s), specific observation (20s), problem framing (20s), solution teaser (15s), CTA (10s).", "reasoning": "Why a Loom makes sense for this prospect" },
  "followup": { "body": "Max 3 sentence follow-up. Adds new value, doesn't just bump.", "reasoning": "Why this follow-up angle" }
}
`.trim()

  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    temperature: 0.5,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userPrompt },
    ],
  })

  const raw = response.choices[0]?.message?.content
  if (!raw) throw new Error('Empty response from OpenAI')

  const parsed = JSON.parse(raw)
  return OutreachBundleSchema.parse(parsed)
}
