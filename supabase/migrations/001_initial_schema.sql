-- Run this in your Supabase SQL editor FIRST
create extension if not exists "pgcrypto";

create table icp_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null,
  name text not null,
  industry text[] default '{}',
  funding_stages text[] default '{}',
  geography text[] default '{}',
  headcount_min int,
  headcount_max int,
  signals jsonb default '{"hiring_sdrs": false, "recently_raised": false, "founder_linkedin_active": false, "hiring_ae": false, "hiring_revops": false, "new_crm_tool": false}',
  technologies text[] default '{}',
  custom_filters jsonb default '{}',
  created_at timestamptz default now()
);

alter table icp_profiles enable row level security;
create policy "Users manage own ICPs" on icp_profiles for all using (auth.uid() = user_id);

create table opportunities (
  id uuid primary key default gen_random_uuid(),
  icp_id uuid references icp_profiles on delete cascade not null,
  company_name text not null,
  company_domain text,
  founder_name text,
  founder_linkedin text,
  founder_email text,
  funding_stage text,
  funding_amount bigint,
  funding_date date,
  headcount int,
  location text,
  tech_stack text[] default '{}',
  hiring_signals jsonb default '{}',
  raw_clay_data jsonb default '{}',
  opportunity_score int default 0,
  icp_match_score int default 0,
  buying_intent_score int default 0,
  signal_freshness_score int default 0,
  gtm_readiness_score int default 0,
  personalization_score int default 0,
  status text default 'new' check (status in ('new', 'reviewed', 'outreach_sent', 'archived')),
  created_at timestamptz default now()
);

alter table opportunities enable row level security;
create policy "Users manage opportunities via ICP" on opportunities for all using (
  icp_id in (select id from icp_profiles where user_id = auth.uid())
);

create table signals (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid references opportunities on delete cascade not null,
  signal_type text check (signal_type in ('funding', 'hiring', 'social', 'tech', 'news')),
  signal_date date not null,
  description text not null,
  source text,
  metadata jsonb default '{}',
  created_at timestamptz default now()
);

alter table signals enable row level security;
create policy "Users access signals via opportunity" on signals for all using (
  opportunity_id in (select o.id from opportunities o join icp_profiles icp on o.icp_id = icp.id where icp.user_id = auth.uid())
);

create table gtm_briefs (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid references opportunities on delete cascade not null unique,
  gtm_stage text not null,
  challenges text[] default '{}',
  positioning text not null,
  confidence int check (confidence between 0 and 100),
  full_analysis jsonb default '{}',
  generated_at timestamptz default now()
);

alter table gtm_briefs enable row level security;
create policy "Users access briefs via opportunity" on gtm_briefs for all using (
  opportunity_id in (select o.id from opportunities o join icp_profiles icp on o.icp_id = icp.id where icp.user_id = auth.uid())
);

create table outreach_assets (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid references opportunities on delete cascade not null,
  asset_type text check (asset_type in ('cold_email', 'linkedin', 'loom_script', 'followup')),
  content text not null,
  reasoning text not null,
  version int default 1,
  created_at timestamptz default now()
);

alter table outreach_assets enable row level security;
create policy "Users access outreach via opportunity" on outreach_assets for all using (
  opportunity_id in (select o.id from opportunities o join icp_profiles icp on o.icp_id = icp.id where icp.user_id = auth.uid())
);

create table clay_sync_jobs (
  id uuid primary key default gen_random_uuid(),
  icp_id uuid references icp_profiles on delete cascade not null,
  status text default 'pending' check (status in ('pending', 'running', 'completed', 'failed')),
  records_fetched int,
  error text,
  started_at timestamptz,
  completed_at timestamptz
);

alter table clay_sync_jobs enable row level security;
create policy "Users access sync jobs via ICP" on clay_sync_jobs for all using (
  icp_id in (select id from icp_profiles where user_id = auth.uid())
);

create index idx_opportunities_icp_id on opportunities(icp_id);
create index idx_opportunities_status on opportunities(status);
create index idx_opportunities_score on opportunities(opportunity_score desc);
create index idx_signals_opportunity_id on signals(opportunity_id);
create index idx_signals_date on signals(signal_date desc);
create index idx_gtm_briefs_opportunity_id on gtm_briefs(opportunity_id);
create index idx_outreach_assets_opportunity_id on outreach_assets(opportunity_id);
