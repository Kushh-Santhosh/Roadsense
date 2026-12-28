-- =============================================================================
-- RoadSense v2 — Migration 0003: Security-Definer RPCs, Views & pg_cron Jobs
-- =============================================================================

-- 1. Public demo preview for Welcome page (ONLY endpoint callable by anon)
CREATE OR REPLACE FUNCTION public.public_demo_preview()
RETURNS TABLE (
  id UUID,
  category TEXT,
  severity TEXT,
  trust_status TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  landmark TEXT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    h.id,
    h.category,
    h.severity,
    h.trust_status,
    ROUND(ST_Y(h.location::geometry)::numeric, 3)::double precision AS lat,
    ROUND(ST_X(h.location::geometry)::numeric, 3)::double precision AS lng,
    h.landmark
  FROM public.hazards h
  WHERE h.is_demo = TRUE
    AND h.trust_status <> 'CONFIRMED_RESOLVED'
  ORDER BY h.last_confirmed_at DESC
  LIMIT 40;
$$;

GRANT EXECUTE ON FUNCTION public.public_demo_preview() TO anon, authenticated;

-- 2. Submit report with ward lookup, 15/day rate limit, and duplicate merge
CREATE OR REPLACE FUNCTION public.submit_report(
  p_lat DOUBLE PRECISION,
  p_lng DOUBLE PRECISION,
  p_category TEXT,
  p_severity TEXT DEFAULT 'high',
  p_address TEXT DEFAULT 'Bengaluru',
  p_landmark TEXT DEFAULT NULL,
  p_side_of_road TEXT DEFAULT NULL,
  p_note TEXT DEFAULT NULL,
  p_photo_path TEXT DEFAULT NULL,
  p_accuracy_m NUMERIC DEFAULT NULL,
  p_source TEXT DEFAULT 'rider',
  p_client_report_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_point GEOGRAPHY(Point, 4326);
  v_ward_id UUID;
  v_corp_id UUID;
  v_existing_id UUID;
  v_merge_radius DOUBLE PRECISION;
  v_daily_count INTEGER;
  v_hazard_id UUID;
  v_merged BOOLEAN := FALSE;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  -- Idempotency for offline queue retries
  IF p_client_report_id IS NOT NULL THEN
    SELECT hr.hazard_id INTO v_hazard_id
    FROM public.hazard_reports hr
    WHERE hr.client_report_id = p_client_report_id;
    IF v_hazard_id IS NOT NULL THEN
      RETURN jsonb_build_object('hazard_id', v_hazard_id, 'merged', TRUE, 'idempotent', TRUE);
    END IF;
  END IF;

  -- Rate limit: 15 reports per rider per 24 hours
  SELECT COUNT(*) INTO v_daily_count
  FROM public.hazard_reports
  WHERE reporter_id = v_user_id
    AND created_at >= NOW() - INTERVAL '24 hours';

  IF v_daily_count >= 15 THEN
    RAISE EXCEPTION 'Daily report limit reached (15 reports per 24 hours)';
  END IF;

  v_point := ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography;

  -- Automatic ward & corporation resolution via PostGIS
  SELECT w.id, w.corporation_id INTO v_ward_id, v_corp_id
  FROM public.wards w
  WHERE ST_Covers(w.boundary, v_point)
  LIMIT 1;

  -- Duplicate merge check: 40m for waterlogged_road, 25m for all other categories
  v_merge_radius := CASE WHEN p_category = 'waterlogged_road' THEN 40.0 ELSE 25.0 END;

  SELECT h.id INTO v_existing_id
  FROM public.hazards h
  WHERE h.category = p_category
    AND h.trust_status <> 'CONFIRMED_RESOLVED'
    AND ST_DWithin(h.location, v_point, v_merge_radius)
  ORDER BY ST_Distance(h.location, v_point) ASC
  LIMIT 1;

  IF v_existing_id IS NOT NULL THEN
    v_hazard_id := v_existing_id;
    v_merged := TRUE;

    UPDATE public.hazards
    SET reports_count = reports_count + 1,
        still_there_count = still_there_count + 1,
        last_confirmed_at = NOW(),
        stale_at = NULL,
        trust_status = CASE
          WHEN trust_status IN ('NEWLY_REPORTED', 'STALE_NEEDS_RECONFIRMATION', 'UNDER_REVIEW')
          THEN 'COMMUNITY_CORROBORATED'
          ELSE trust_status
        END,
        primary_photo_path = COALESCE(primary_photo_path, p_photo_path)
    WHERE id = v_hazard_id;

    INSERT INTO public.hazard_events (hazard_id, actor_id, actor_role, event, to_status, details)
    VALUES (
      v_hazard_id,
      v_user_id,
      'rider',
      'duplicate_report_merged',
      'COMMUNITY_CORROBORATED',
      jsonb_build_object('merge_radius_m', v_merge_radius, 'source', p_source)
    );
  ELSE
    INSERT INTO public.hazards (
      category, severity, location, address, landmark, side_of_road,
      ward_id, corporation_id, trust_status, primary_photo_path,
      first_reported_at, last_confirmed_at, reports_count, still_there_count
    )
    VALUES (
      p_category, p_severity, v_point, COALESCE(p_address, 'Bengaluru'), p_landmark, p_side_of_road,
      v_ward_id, v_corp_id, 'NEWLY_REPORTED', p_photo_path,
      NOW(), NOW(), 1, 1
    )
    RETURNING id INTO v_hazard_id;

    INSERT INTO public.hazard_events (hazard_id, actor_id, actor_role, event, to_status, details)
    VALUES (
      v_hazard_id,
      v_user_id,
      'rider',
      'hazard_reported',
      'NEWLY_REPORTED',
      jsonb_build_object('category', p_category, 'severity', p_severity, 'source', p_source)
    );
  END IF;

  INSERT INTO public.hazard_reports (
    hazard_id, reporter_id, location, accuracy_m, category, severity,
    note, photo_path, source, client_report_id
  )
  VALUES (
    v_hazard_id, v_user_id, v_point, p_accuracy_m, p_category, p_severity,
    p_note, p_photo_path, p_source, p_client_report_id
  );

  UPDATE public.profiles
  SET reports_count = reports_count + 1
  WHERE id = v_user_id;

  RETURN jsonb_build_object(
    'hazard_id', v_hazard_id,
    'merged', v_merged,
    'ward_id', v_ward_id
  );
END;
$$;

-- 3. Confirm or dispute a hazard (6-hour cooldown per user per hazard)
CREATE OR REPLACE FUNCTION public.confirm_hazard(
  p_hazard_id UUID,
  p_vote TEXT,
  p_photo_path TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_trust_level INTEGER := 1;
  v_recent BOOLEAN;
  v_prev_status TEXT;
  v_new_status TEXT;
  v_gone_count INTEGER;
  v_still_count INTEGER;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_vote NOT IN ('still_there', 'gone', 'duplicate', 'wrong') THEN
    RAISE EXCEPTION 'Invalid confirmation vote';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.hazard_confirmations
    WHERE hazard_id = p_hazard_id
      AND user_id = v_user_id
      AND created_at >= NOW() - INTERVAL '6 hours'
  ) INTO v_recent;

  IF v_recent THEN
    RAISE EXCEPTION 'You already confirmed this hazard in the last 6 hours';
  END IF;

  SELECT trust_level INTO v_trust_level FROM public.profiles WHERE id = v_user_id;
  SELECT trust_status, gone_count, still_there_count
  INTO v_prev_status, v_gone_count, v_still_count
  FROM public.hazards
  WHERE id = p_hazard_id;

  IF v_prev_status IS NULL THEN
    RAISE EXCEPTION 'Hazard not found';
  END IF;

  INSERT INTO public.hazard_confirmations (hazard_id, user_id, vote, photo_path)
  VALUES (p_hazard_id, v_user_id, p_vote, p_photo_path);

  v_new_status := v_prev_status;

  IF p_vote = 'still_there' THEN
    v_still_count := v_still_count + 1;
    IF v_prev_status = 'RESOLUTION_SUBMITTED' THEN
      -- Reopen work order automatically if rider says hazard is still there after repair
      UPDATE public.work_orders
      SET status = 'reopened', notes = COALESCE(notes, '') || E'\nReopened: rider confirmed hazard still present.'
      WHERE hazard_id = p_hazard_id AND status = 'repair_done';
      v_new_status := 'RECENTLY_CONFIRMED';
    ELSE
      v_new_status := 'RECENTLY_CONFIRMED';
    END IF;

    UPDATE public.hazards
    SET still_there_count = v_still_count,
        last_confirmed_at = NOW(),
        stale_at = NULL,
        trust_status = v_new_status
    WHERE id = p_hazard_id;
  ELSIF p_vote = 'gone' THEN
    v_gone_count := v_gone_count + 1;
    IF v_prev_status = 'RESOLUTION_SUBMITTED' AND (v_gone_count >= 2 OR v_trust_level >= 3) THEN
      v_new_status := 'CONFIRMED_RESOLVED';
      UPDATE public.work_orders
      SET status = 'closed'
      WHERE hazard_id = p_hazard_id AND status = 'repair_done';
    ELSIF v_gone_count >= 2 THEN
      v_new_status := 'DISPUTED';
    END IF;

    UPDATE public.hazards
    SET gone_count = v_gone_count,
        trust_status = v_new_status
    WHERE id = p_hazard_id;
  ELSE
    v_new_status := 'DISPUTED';
    UPDATE public.hazards
    SET trust_status = 'DISPUTED'
    WHERE id = p_hazard_id;
  END IF;

  INSERT INTO public.hazard_events (hazard_id, actor_id, actor_role, event, from_status, to_status, details)
  VALUES (
    p_hazard_id, v_user_id, 'rider', 'rider_confirmation', v_prev_status, v_new_status,
    jsonb_build_object('vote', p_vote)
  );

  UPDATE public.profiles
  SET confirmations_count = confirmations_count + 1
  WHERE id = v_user_id;

  RETURN jsonb_build_object(
    'hazard_id', p_hazard_id,
    'trust_status', v_new_status,
    'still_there_count', v_still_count,
    'gone_count', v_gone_count
  );
END;
$$;

-- 4. Spatial queries for Map, Ride Mode, and Route Matching
CREATE OR REPLACE FUNCTION public.hazards_in_view(
  min_lng DOUBLE PRECISION,
  min_lat DOUBLE PRECISION,
  max_lng DOUBLE PRECISION,
  max_lat DOUBLE PRECISION,
  p_include_resolved BOOLEAN DEFAULT FALSE
)
RETURNS TABLE (
  id UUID,
  category TEXT,
  severity TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  address TEXT,
  landmark TEXT,
  side_of_road TEXT,
  ward_id UUID,
  ward_name TEXT,
  corporation_name TEXT,
  trust_status TEXT,
  primary_photo_path TEXT,
  first_reported_at TIMESTAMPTZ,
  last_confirmed_at TIMESTAMPTZ,
  reports_count INTEGER,
  still_there_count INTEGER,
  gone_count INTEGER,
  is_demo BOOLEAN
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    h.id, h.category, h.severity,
    ST_Y(h.location::geometry) AS lat,
    ST_X(h.location::geometry) AS lng,
    h.address, h.landmark, h.side_of_road,
    h.ward_id,
    w.name AS ward_name,
    c.name AS corporation_name,
    h.trust_status, h.primary_photo_path,
    h.first_reported_at, h.last_confirmed_at,
    h.reports_count, h.still_there_count, h.gone_count, h.is_demo
  FROM public.hazards h
  LEFT JOIN public.wards w ON w.id = h.ward_id
  LEFT JOIN public.corporations c ON c.id = h.corporation_id
  WHERE auth.uid() IS NOT NULL
    AND ST_Intersects(
      h.location::geometry,
      ST_MakeEnvelope(min_lng, min_lat, max_lng, max_lat, 4326)
    )
    AND (p_include_resolved OR h.trust_status <> 'CONFIRMED_RESOLVED')
  ORDER BY h.last_confirmed_at DESC
  LIMIT 300;
$$;

CREATE OR REPLACE FUNCTION public.hazards_near(
  p_lat DOUBLE PRECISION,
  p_lng DOUBLE PRECISION,
  p_radius_m DOUBLE PRECISION DEFAULT 1500
)
RETURNS TABLE (
  id UUID,
  category TEXT,
  severity TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  address TEXT,
  landmark TEXT,
  side_of_road TEXT,
  trust_status TEXT,
  distance_m DOUBLE PRECISION,
  last_confirmed_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    h.id, h.category, h.severity,
    ST_Y(h.location::geometry) AS lat,
    ST_X(h.location::geometry) AS lng,
    h.address, h.landmark, h.side_of_road,
    h.trust_status,
    ST_Distance(h.location, ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography) AS distance_m,
    h.last_confirmed_at
  FROM public.hazards h
  WHERE auth.uid() IS NOT NULL
    AND h.trust_status <> 'CONFIRMED_RESOLVED'
    AND ST_DWithin(
      h.location,
      ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography,
      p_radius_m
    )
  ORDER BY distance_m ASC;
$$;

CREATE OR REPLACE FUNCTION public.hazards_on_route(
  p_linestring_geojson TEXT,
  p_buffer_m DOUBLE PRECISION DEFAULT 30
)
RETURNS TABLE (
  id UUID,
  category TEXT,
  severity TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  address TEXT,
  landmark TEXT,
  trust_status TEXT,
  distance_m DOUBLE PRECISION
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH route_geo AS (
    SELECT ST_SetSRID(ST_GeomFromGeoJSON(p_linestring_geojson), 4326)::geography AS g
  )
  SELECT
    h.id, h.category, h.severity,
    ST_Y(h.location::geometry) AS lat,
    ST_X(h.location::geometry) AS lng,
    h.address, h.landmark, h.trust_status,
    ST_Distance(h.location, route_geo.g) AS distance_m
  FROM public.hazards h, route_geo
  WHERE auth.uid() IS NOT NULL
    AND h.trust_status <> 'CONFIRMED_RESOLVED'
    AND ST_DWithin(h.location, route_geo.g, p_buffer_m)
  ORDER BY distance_m ASC;
$$;

-- 5. Government officer actions (all enforce jurisdiction scope + audit trail)
CREATE OR REPLACE FUNCTION public.gov_verify_hazard(p_hazard_id UUID, p_note TEXT DEFAULT NULL)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ward_id UUID;
  v_prev TEXT;
BEGIN
  SELECT ward_id, trust_status INTO v_ward_id, v_prev FROM public.hazards WHERE id = p_hazard_id;
  IF v_ward_id IS NULL OR NOT public.can_edit_ward(v_ward_id) THEN
    RAISE EXCEPTION 'Forbidden: hazard is outside your ward jurisdiction';
  END IF;

  UPDATE public.hazards
  SET trust_status = 'UNDER_REVIEW', last_confirmed_at = NOW(), stale_at = NULL
  WHERE id = p_hazard_id;

  INSERT INTO public.hazard_events (hazard_id, actor_id, actor_role, event, from_status, to_status, details)
  VALUES (p_hazard_id, auth.uid(), 'officer', 'officer_verified', v_prev, 'UNDER_REVIEW', jsonb_build_object('note', p_note));
END;
$$;

CREATE OR REPLACE FUNCTION public.gov_reject_hazard(p_hazard_id UUID, p_reason TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_ward_id UUID;
  v_prev TEXT;
BEGIN
  IF COALESCE(TRIM(p_reason), '') = '' THEN
    RAISE EXCEPTION 'A rejection reason is required';
  END IF;

  SELECT ward_id, trust_status INTO v_ward_id, v_prev FROM public.hazards WHERE id = p_hazard_id;
  IF v_ward_id IS NULL OR NOT public.can_edit_ward(v_ward_id) THEN
    RAISE EXCEPTION 'Forbidden: hazard is outside your ward jurisdiction';
  END IF;

  UPDATE public.hazards SET trust_status = 'DISPUTED' WHERE id = p_hazard_id;
  UPDATE public.work_orders SET status = 'rejected', notes = p_reason WHERE hazard_id = p_hazard_id AND status NOT IN ('closed', 'rejected');

  INSERT INTO public.hazard_events (hazard_id, actor_id, actor_role, event, from_status, to_status, details)
  VALUES (p_hazard_id, auth.uid(), 'officer', 'officer_rejected', v_prev, 'DISPUTED', jsonb_build_object('reason', p_reason));
END;
$$;

CREATE OR REPLACE FUNCTION public.gov_merge_hazards(
  p_source_hazard_id UUID,
  p_target_hazard_id UUID,
  p_note TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_src_ward UUID;
  v_tgt_ward UUID;
  v_src_reports INTEGER;
BEGIN
  IF p_source_hazard_id = p_target_hazard_id THEN
    RAISE EXCEPTION 'Cannot merge a hazard into itself';
  END IF;

  SELECT ward_id, reports_count INTO v_src_ward, v_src_reports FROM public.hazards WHERE id = p_source_hazard_id;
  SELECT ward_id INTO v_tgt_ward FROM public.hazards WHERE id = p_target_hazard_id;

  IF NOT public.can_edit_ward(v_src_ward) OR NOT public.can_edit_ward(v_tgt_ward) THEN
    RAISE EXCEPTION 'Forbidden: both hazards must be in your ward jurisdiction';
  END IF;

  UPDATE public.hazard_reports SET hazard_id = p_target_hazard_id WHERE hazard_id = p_source_hazard_id;
  UPDATE public.hazard_confirmations SET hazard_id = p_target_hazard_id WHERE hazard_id = p_source_hazard_id;

  UPDATE public.hazards
  SET reports_count = reports_count + COALESCE(v_src_reports, 1),
      last_confirmed_at = NOW()
  WHERE id = p_target_hazard_id;

  INSERT INTO public.hazard_events (hazard_id, actor_id, actor_role, event, details)
  VALUES (
    p_target_hazard_id, auth.uid(), 'officer', 'hazards_merged',
    jsonb_build_object('merged_from', p_source_hazard_id, 'note', p_note)
  );

  DELETE FROM public.hazards WHERE id = p_source_hazard_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.gov_transition_work_order(
  p_work_order_id UUID,
  p_next_status TEXT,
  p_assigned_to UUID DEFAULT NULL,
  p_note TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_wo public.work_orders%ROWTYPE;
BEGIN
  SELECT * INTO v_wo FROM public.work_orders WHERE id = p_work_order_id;
  IF v_wo.id IS NULL THEN
    RAISE EXCEPTION 'Work order not found';
  END IF;

  IF NOT (public.can_edit_ward(v_wo.ward_id) OR v_wo.assigned_to = auth.uid()) THEN
    RAISE EXCEPTION 'Forbidden: work order outside your scope';
  END IF;

  UPDATE public.work_orders
  SET status = p_next_status,
      assigned_to = COALESCE(p_assigned_to, assigned_to),
      notes = CASE WHEN p_note IS NOT NULL THEN COALESCE(notes || E'\n', '') || p_note ELSE notes END
  WHERE id = p_work_order_id;

  IF p_next_status = 'repair_done' THEN
    UPDATE public.hazards SET trust_status = 'RESOLUTION_SUBMITTED' WHERE id = v_wo.hazard_id;
    INSERT INTO public.hazard_events (hazard_id, actor_id, actor_role, event, to_status, details)
    VALUES (v_wo.hazard_id, auth.uid(), 'officer', 'work_order_repair_done', 'RESOLUTION_SUBMITTED', jsonb_build_object('work_order_id', p_work_order_id, 'note', p_note));
  ELSE
    INSERT INTO public.hazard_events (hazard_id, actor_id, actor_role, event, details)
    VALUES (v_wo.hazard_id, auth.uid(), 'officer', 'work_order_updated', jsonb_build_object('work_order_id', p_work_order_id, 'status', p_next_status, 'note', p_note));
  END IF;
END;
$$;

-- 6. Scheduled sweep functions (Freshness & SLA Escalation)
CREATE OR REPLACE FUNCTION public.run_freshness_sweep()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER := 0;
BEGIN
  WITH stale_candidates AS (
    UPDATE public.hazards
    SET trust_status = 'STALE_NEEDS_RECONFIRMATION',
        stale_at = NOW()
    WHERE trust_status NOT IN ('STALE_NEEDS_RECONFIRMATION', 'RESOLUTION_SUBMITTED', 'CONFIRMED_RESOLVED')
      AND (
        (category = 'waterlogged_road' AND last_confirmed_at < NOW() - INTERVAL '24 hours')
        OR
        (category <> 'waterlogged_road' AND last_confirmed_at < NOW() - INTERVAL '7 days')
      )
    RETURNING id
  )
  SELECT COUNT(*) INTO v_count FROM stale_candidates;

  RETURN v_count;
END;
$$;

CREATE OR REPLACE FUNCTION public.run_sla_escalation_sweep()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER := 0;
BEGIN
  WITH escalated_rows AS (
    UPDATE public.work_orders
    SET escalated = TRUE
    WHERE escalated = FALSE
      AND status IN ('new', 'assigned', 'in_progress', 'reopened')
      AND fix_due_at IS NOT NULL
      AND fix_due_at < NOW()
    RETURNING id, hazard_id, ward_id
  )
  SELECT COUNT(*) INTO v_count FROM escalated_rows;

  RETURN v_count;
END;
$$;

-- 7. Nightly Ward Scorecards Materialized View
CREATE MATERIALIZED VIEW IF NOT EXISTS public.ward_scorecards AS
SELECT
  w.id AS ward_id,
  w.name AS ward_name,
  w.slug AS ward_slug,
  w.ward_number,
  c.id AS corporation_id,
  c.name AS corporation_name,
  c.short_code AS corporation_code,
  COUNT(h.id) FILTER (WHERE h.trust_status <> 'CONFIRMED_RESOLVED') AS open_hazards,
  COUNT(h.id) FILTER (WHERE h.severity = 'critical' AND h.trust_status <> 'CONFIRMED_RESOLVED') AS critical_open,
  COUNT(h.id) FILTER (WHERE h.trust_status = 'CONFIRMED_RESOLVED') AS resolved_hazards,
  COUNT(wo.id) FILTER (WHERE wo.escalated = TRUE AND wo.status NOT IN ('closed', 'rejected')) AS overdue_work_orders,
  w.is_demo
FROM public.wards w
JOIN public.corporations c ON c.id = w.corporation_id
LEFT JOIN public.hazards h ON h.ward_id = w.id
LEFT JOIN public.work_orders wo ON wo.ward_id = w.id
GROUP BY w.id, w.name, w.slug, w.ward_number, c.id, c.name, c.short_code, w.is_demo;

CREATE UNIQUE INDEX IF NOT EXISTS idx_ward_scorecards_ward_id ON public.ward_scorecards (ward_id);
GRANT SELECT ON public.ward_scorecards TO authenticated, service_role;

-- Schedule pg_cron jobs if pg_cron is installed
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.schedule('roadsense-freshness-15m', '*/15 * * * *', 'SELECT public.run_freshness_sweep();');
    PERFORM cron.schedule('roadsense-sla-escalation-15m', '*/15 * * * *', 'SELECT public.run_sla_escalation_sweep();');
    PERFORM cron.schedule('roadsense-ward-scorecards-nightly', '0 2 * * *', 'REFRESH MATERIALIZED VIEW CONCURRENTLY public.ward_scorecards;');
  END IF;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Skipped pg_cron job registration: %', SQLERRM;
END $$;
