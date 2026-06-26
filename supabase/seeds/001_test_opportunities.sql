-- Fill in these two values before running:
-- v_icp_id: the UUID of an ICP profile you've created (from the ICP detail page URL)
-- v_user_id: your Supabase user UUID (Authentication → Users)

do $$
declare
  v_icp_id uuid := 'REPLACE_WITH_YOUR_ICP_ID';
  v_opp_id uuid;
begin

  -- Revelo AI — score 89
  insert into opportunities (icp_id, company_name, company_domain, founder_name, funding_stage, funding_amount, funding_date, headcount, location, opportunity_score, icp_match_score, buying_intent_score, signal_freshness_score, gtm_readiness_score, personalization_score, status)
  values (v_icp_id, 'Revelo AI', 'revelo.ai', 'Maya Chen', 'seed', 3200000, current_date - interval '5 days', 18, 'San Francisco, US', 89, 25, 23, 20, 18, 3)
  returning id into v_opp_id;
  insert into signals (opportunity_id, signal_type, signal_date, description, source) values
    (v_opp_id, 'funding', current_date - interval '5 days', 'Raised Seed round ($3.2M)', 'clay'),
    (v_opp_id, 'hiring', current_date - interval '2 days', 'Hiring SDR / Sales Development Representative', 'clay');

  -- Quantpath — score 82
  insert into opportunities (icp_id, company_name, company_domain, founder_name, funding_stage, funding_amount, funding_date, headcount, location, opportunity_score, icp_match_score, buying_intent_score, signal_freshness_score, gtm_readiness_score, personalization_score, status)
  values (v_icp_id, 'Quantpath', 'quantpath.io', 'Sarah Okonkwo', 'series_a', 11000000, current_date - interval '12 days', 34, 'New York, US', 82, 22, 21, 19, 17, 3)
  returning id into v_opp_id;
  insert into signals (opportunity_id, signal_type, signal_date, description, source) values
    (v_opp_id, 'funding', current_date - interval '12 days', 'Raised Series A ($11.0M)', 'clay'),
    (v_opp_id, 'hiring', current_date - interval '4 days', 'Hiring SDR / Sales Development Representative', 'clay');
  update opportunities set status = 'reviewed' where id = v_opp_id;

  -- Cloverfield HQ — score 77
  insert into opportunities (icp_id, company_name, company_domain, founder_name, funding_stage, funding_amount, funding_date, headcount, location, opportunity_score, icp_match_score, buying_intent_score, signal_freshness_score, gtm_readiness_score, personalization_score, status)
  values (v_icp_id, 'Cloverfield HQ', 'cloverfield.io', 'James Patel', 'series_a', 8000000, current_date - interval '18 days', 41, 'Austin, US', 77, 21, 19, 17, 17, 3)
  returning id into v_opp_id;
  insert into signals (opportunity_id, signal_type, signal_date, description, source) values
    (v_opp_id, 'funding', current_date - interval '18 days', 'Raised Series A ($8.0M)', 'clay'),
    (v_opp_id, 'hiring', current_date - interval '6 days', 'Hiring SDR / Sales Development Representative', 'clay');

  -- Loxos — score 61
  insert into opportunities (icp_id, company_name, company_domain, founder_name, funding_stage, funding_amount, funding_date, headcount, location, opportunity_score, icp_match_score, buying_intent_score, signal_freshness_score, gtm_readiness_score, personalization_score, status)
  values (v_icp_id, 'Loxos', 'loxos.com', 'Daniela Reyes', 'seed', 1800000, current_date - interval '35 days', 12, 'Miami, US', 61, 18, 15, 12, 13, 3)
  returning id into v_opp_id;
  insert into signals (opportunity_id, signal_type, signal_date, description, source) values
    (v_opp_id, 'funding', current_date - interval '35 days', 'Raised Seed round ($1.8M)', 'clay'),
    (v_opp_id, 'hiring', current_date - interval '10 days', 'Hiring SDR / Sales Development Representative', 'clay');

  -- Nodalink — score 55
  insert into opportunities (icp_id, company_name, company_domain, founder_name, funding_stage, funding_amount, funding_date, headcount, location, opportunity_score, icp_match_score, buying_intent_score, signal_freshness_score, gtm_readiness_score, personalization_score, status)
  values (v_icp_id, 'Nodalink', 'nodalink.co', 'Tom Berg', 'pre_seed', 800000, current_date - interval '40 days', 6, 'Seattle, US', 55, 16, 13, 11, 11, 4)
  returning id into v_opp_id;
  insert into signals (opportunity_id, signal_type, signal_date, description, source) values
    (v_opp_id, 'funding', current_date - interval '40 days', 'Raised Pre-seed round ($0.8M)', 'clay'),
    (v_opp_id, 'social', current_date - interval '8 days', 'Founder actively posting on LinkedIn', 'clay');

end $$;
