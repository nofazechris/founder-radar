# Founder Radar

An AI GTM strategist sitting on top of Clay. Founder Radar turns raw enriched company data into scored opportunities, AI-generated GTM briefs, and personalized outreach — then pushes campaigns straight to Smartlead.

## Stack

- Next.js 16 (App Router, TypeScript, Tailwind)
- Supabase (Postgres, Auth, Row Level Security)
- OpenAI GPT-4o (GTM brief + outreach generation)
- Clay (enrichment via incoming/outgoing webhooks)
- Smartlead (campaign push)

## Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Environment variables
Copy `.env.local.example` to `.env.local` and fill in:

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
OPENAI_API_KEY=
CLAY_WEBHOOK_SECRET=
CLAY_TRIGGER_WEBHOOK_URL=
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 3. Database setup
Run these migrations in your Supabase SQL editor, in order:

1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_user_settings.sql`
3. `supabase/migrations/003_founder_email_outreach_dedup.sql`

### 4. Run locally
```bash
npm run dev
```

### 5. (Optional) Seed test data
Edit `supabase/seeds/001_test_opportunities.sql`, replace `v_icp_id` with a real ICP profile ID (create one in the app first), then run it in the Supabase SQL editor.

## Clay integration

1. In Founder Radar Settings → API Keys, set a Clay Webhook Secret.
2. In your Clay table's outgoing webhook, set:
   - URL: `{NEXT_PUBLIC_APP_URL}/api/clay/webhook`
   - Header `x-clay-secret`: matching your webhook secret
   - Header `x-clay-icp-id`: the ICP profile ID (shown on the ICP detail page)
3. Add `CLAY_TRIGGER_WEBHOOK_URL` as your Clay table's *incoming* webhook URL — this lets Founder Radar trigger a Clay run when you click "Sync Clay."

## Smartlead integration

1. Connect and warm up a sending email account in Smartlead (1-2 weeks recommended before sending real cold email).
2. Add your Smartlead API key in Settings → API Keys.
3. Generate a GTM brief and outreach for any opportunity, then push to Smartlead from the Outreach tab.

## Architecture

```
ICP created -> Sync Clay -> Clay enriches matching companies -> Clay POSTs to webhook
  -> 5-dimension scoring engine runs -> opportunity appears in feed
  -> Generate GTM brief (GPT-4o) -> Generate outreach bundle (GPT-4o)
  -> Push to Smartlead (creates campaign + sequence + lead)
```

### Scoring weights (sum to 100)
- ICP Match: 25
- Buying Intent: 25
- Signal Freshness: 20
- GTM Readiness: 20
- Personalization: 10
