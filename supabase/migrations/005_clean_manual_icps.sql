-- Run this in Supabase SQL editor
-- Removes any manually created ICP profiles that weren't auto-created from Clay
-- WARNING: this also deletes all opportunities, signals, briefs linked to those ICPs
-- Only run this if you want a clean slate

-- Option A: Delete ALL ICPs and start fresh (recommended for clean test)
truncate table outreach_assets cascade;
truncate table gtm_briefs cascade;
truncate table signals cascade;
truncate table clay_sync_jobs cascade;
truncate table opportunities cascade;
truncate table icp_profiles cascade;

-- Option B: Only delete non-auto-created ICPs (comment out Option A and use this instead)
-- delete from icp_profiles where auto_created = false or auto_created is null;
