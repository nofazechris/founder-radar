-- Run this in Supabase SQL editor AFTER the first 3 migrations

-- Add clay_table_name as the unique identifier for auto-created ICPs
alter table icp_profiles add column if not exists clay_table_name text;
alter table icp_profiles add column if not exists auto_created boolean default false;

-- Unique constraint so we don't create duplicate ICPs per table per user
alter table icp_profiles drop constraint if exists icp_profiles_user_table_unique;
alter table icp_profiles add constraint icp_profiles_user_table_unique
  unique (user_id, clay_table_name);

-- Add clay_table_name to opportunities for direct lookup
alter table opportunities add column if not exists clay_table_name text;

-- Add smartlead_campaign_id so we can pull metrics back later
alter table opportunities add column if not exists smartlead_campaign_id text;
