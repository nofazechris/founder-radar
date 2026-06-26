-- Run this AFTER 001_initial_schema.sql

create table user_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users not null unique,
  openai_api_key text,
  smartlead_api_key text,
  clay_webhook_secret text,
  weight_icp_match int default 25,
  weight_buying_intent int default 25,
  weight_signal_freshness int default 20,
  weight_gtm_readiness int default 20,
  weight_personalization int default 10,
  notify_high_score_threshold int default 70,
  notify_email_enabled boolean default false,
  default_icp_id uuid references icp_profiles on delete set null,
  updated_at timestamptz default now()
);

alter table user_settings enable row level security;
create policy "Users manage own settings" on user_settings for all using (auth.uid() = user_id);

create or replace function handle_new_user()
returns trigger as $$
begin
  insert into user_settings (user_id) values (new.id);
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure handle_new_user();
