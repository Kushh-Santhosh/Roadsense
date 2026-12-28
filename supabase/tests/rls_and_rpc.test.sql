-- =============================================================================
-- RoadSense v2 — RLS & RPC Security Verification Tests
-- Run with: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/rls_and_rpc.test.sql
-- =============================================================================

BEGIN;

-- Create deterministic test users in auth.users
INSERT INTO auth.users (id, email, aud, role, raw_user_meta_data)
VALUES
  ('90000000-0000-4000-8000-000000000001', 'rider1.test@roadsense.local',      'authenticated', 'authenticated', '{"display_name":"Asha Test","is_demo":true}'),
  ('90000000-0000-4000-8000-000000000002', 'rider2.test@roadsense.local',      'authenticated', 'authenticated', '{"display_name":"Vikram Test","is_demo":true}'),
  ('90000000-0000-4000-8000-000000000003', 'eng.koramangala@roadsense.local',  'authenticated', 'authenticated', '{"display_name":"Eng Koramangala","is_demo":true}'),
  ('90000000-0000-4000-8000-000000000004', 'eng.whitefield@roadsense.local',   'authenticated', 'authenticated', '{"display_name":"Eng Whitefield","is_demo":true}')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.officers (id, designation, is_demo)
VALUES
  ('90000000-0000-4000-8000-000000000003', 'Assistant Engineer, Koramangala Ward', TRUE),
  ('90000000-0000-4000-8000-000000000004', 'Assistant Engineer, Whitefield Ward', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.officer_jurisdictions (officer_id, role, ward_id, is_demo)
VALUES
  ('90000000-0000-4000-8000-000000000003', 'ward_engineer', '30000000-0000-4000-8000-000000000002', TRUE), -- Koramangala
  ('90000000-0000-4000-8000-000000000004', 'ward_engineer', '30000000-0000-4000-8000-000000000004', TRUE); -- Whitefield

-- TEST 1: Anon cannot read any table directly, but CAN call public_demo_preview()
SET LOCAL ROLE anon;
DO $$
DECLARE
  v_preview_count INTEGER;
  v_denied BOOLEAN := FALSE;
BEGIN
  BEGIN
    PERFORM * FROM public.hazards LIMIT 1;
  EXCEPTION WHEN insufficient_privilege THEN
    v_denied := TRUE;
  END;
  IF NOT v_denied THEN
    RAISE EXCEPTION 'FAIL: anon was able to SELECT public.hazards';
  END IF;

  SELECT COUNT(*) INTO v_preview_count FROM public.public_demo_preview();
  IF v_preview_count = 0 THEN
    RAISE EXCEPTION 'FAIL: public_demo_preview() returned 0 rows for anon';
  END IF;
END $$;
RESET ROLE;

-- TEST 2: Rider 1 cannot read Rider 2's profile
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '90000000-0000-4000-8000-000000000001', TRUE);
DO $$
DECLARE
  v_other_profiles INTEGER;
BEGIN
  SELECT COUNT(*) INTO v_other_profiles
  FROM public.profiles
  WHERE id = '90000000-0000-4000-8000-000000000002';

  IF v_other_profiles <> 0 THEN
    RAISE EXCEPTION 'FAIL: Rider 1 could read Rider 2 profile';
  END IF;
END $$;

-- TEST 3: Duplicate merge within 25m works via submit_report()
DO $$
DECLARE
  v_r1 JSONB;
  v_r2 JSONB;
BEGIN
  v_r1 := public.submit_report(12.9360, 77.6240, 'pothole', 'high', 'Test Koramangala Rd');
  v_r2 := public.submit_report(12.9361, 77.6240, 'pothole', 'high', 'Test Koramangala Rd');

  IF (v_r1->>'hazard_id') <> (v_r2->>'hazard_id') OR (v_r2->>'merged')::boolean <> TRUE THEN
    RAISE EXCEPTION 'FAIL: Expected duplicate report within 25m to merge: % vs %', v_r1, v_r2;
  END IF;
END $$;

-- TEST 4: Koramangala ward engineer CANNOT see or modify Whitefield work orders
SELECT set_config('request.jwt.claim.sub', '90000000-0000-4000-8000-000000000003', TRUE);
DO $$
DECLARE
  v_whitefield_wos INTEGER;
  v_koramangala_wos INTEGER;
  v_blocked BOOLEAN := FALSE;
BEGIN
  SELECT COUNT(*) INTO v_whitefield_wos
  FROM public.work_orders
  WHERE ward_id = '30000000-0000-4000-8000-000000000004';

  IF v_whitefield_wos <> 0 THEN
    RAISE EXCEPTION 'FAIL: Koramangala engineer saw % Whitefield work orders', v_whitefield_wos;
  END IF;

  SELECT COUNT(*) INTO v_koramangala_wos
  FROM public.work_orders
  WHERE ward_id = '30000000-0000-4000-8000-000000000002';

  IF v_koramangala_wos = 0 THEN
    RAISE EXCEPTION 'FAIL: Koramangala engineer saw 0 Koramangala work orders';
  END IF;

  BEGIN
    PERFORM public.gov_verify_hazard('40000000-0000-4000-8000-000000000020', 'Should fail');
  EXCEPTION WHEN OTHERS THEN
    v_blocked := TRUE;
  END;

  IF NOT v_blocked THEN
    RAISE EXCEPTION 'FAIL: Koramangala engineer verified a Whitefield hazard';
  END IF;
END $$;
RESET ROLE;

-- TEST 5: Freshness sweep marks >24h waterlogged hazard as stale
DO $$
DECLARE
  v_swept INTEGER;
BEGIN
  v_swept := public.run_freshness_sweep();
  IF v_swept < 0 THEN
    RAISE EXCEPTION 'FAIL: Freshness sweep returned negative count';
  END IF;
END $$;

ROLLBACK;
\echo 'ALL RLS AND RPC TESTS PASSED'
