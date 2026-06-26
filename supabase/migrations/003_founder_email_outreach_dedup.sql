-- Run this AFTER 002_user_settings.sql

alter table opportunities add column if not exists founder_email text;

delete from outreach_assets a
using outreach_assets b
where a.opportunity_id = b.opportunity_id
  and a.asset_type = b.asset_type
  and a.created_at < b.created_at;

alter table outreach_assets drop constraint if exists outreach_assets_opportunity_asset_unique;
alter table outreach_assets add constraint outreach_assets_opportunity_asset_unique
  unique (opportunity_id, asset_type);
