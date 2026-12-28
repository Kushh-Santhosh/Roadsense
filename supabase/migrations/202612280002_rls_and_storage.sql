-- =============================================================================
-- RoadSense v2 — Migration 0002: Strict Row Level Security & Storage Buckets
-- =============================================================================

-- Helper: is current user a platform admin?
CREATE OR REPLACE FUNCTION public.is_platform_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND platform_role = 'platform_admin'
  );
$$;

-- Helper: all ward IDs in current officer's active jurisdiction
CREATE OR REPLACE FUNCTION public.my_jurisdiction_ward_ids()
RETURNS UUID[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(ARRAY(
    SELECT DISTINCT w.id
    FROM public.officer_jurisdictions oj
    JOIN public.wards w ON (
      (oj.ward_id IS NOT NULL AND w.id = oj.ward_id) OR
      (oj.division_id IS NOT NULL AND w.division_id = oj.division_id) OR
      (oj.corporation_id IS NOT NULL AND w.corporation_id = oj.corporation_id)
    )
    WHERE oj.officer_id = auth.uid()
      AND oj.active = TRUE
  ), ARRAY[]::UUID[]);
$$;

-- Helper: does current officer hold an editable role in a ward?
CREATE OR REPLACE FUNCTION public.can_edit_ward(p_ward_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_platform_admin() OR EXISTS (
    SELECT 1
    FROM public.officer_jurisdictions oj
    JOIN public.wards w ON (
      (oj.ward_id IS NOT NULL AND w.id = oj.ward_id) OR
      (oj.division_id IS NOT NULL AND w.division_id = oj.division_id)
    )
    WHERE oj.officer_id = auth.uid()
      AND oj.active = TRUE
      AND oj.role IN ('ward_engineer', 'division_head')
      AND w.id = p_ward_id
  );
$$;

-- Enable RLS on EVERY table (zero exceptions)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.corporations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.divisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.officers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.officer_jurisdictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.officer_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hazards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hazard_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hazard_confirmations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hazard_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sla_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_order_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ride_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sensor_candidates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_places ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.paired_devices ENABLE ROW LEVEL SECURITY;

-- Revoke anon direct table privileges so anon can ONLY call public_demo_preview()
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;

-- Grant explicit DML privileges to authenticated (strictly gated by RLS policies below)
-- and full privileges to service_role for server-side admin/seed operations.
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role;

-- -----------------------------------------------------------------------------
-- PROFILES: strictly own profile or platform_admin (riders never see other riders)
-- -----------------------------------------------------------------------------
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_platform_admin());

CREATE POLICY "profiles_update_own_or_admin" ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid() OR public.is_platform_admin())
  WITH CHECK (
    (id = auth.uid() AND platform_role = (SELECT p.platform_role FROM public.profiles p WHERE p.id = auth.uid()))
    OR public.is_platform_admin()
  );

-- -----------------------------------------------------------------------------
-- CIVIC REFERENCE TABLES: readable by signed-in users, writable by platform_admin
-- -----------------------------------------------------------------------------
CREATE POLICY "corporations_select_auth" ON public.corporations
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "corporations_admin_all" ON public.corporations
  FOR ALL TO authenticated USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());

CREATE POLICY "divisions_select_auth" ON public.divisions
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "divisions_admin_all" ON public.divisions
  FOR ALL TO authenticated USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());

CREATE POLICY "wards_select_auth" ON public.wards
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "wards_admin_all" ON public.wards
  FOR ALL TO authenticated USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());

CREATE POLICY "sla_policies_select_auth" ON public.sla_policies
  FOR SELECT TO authenticated USING (true);
CREATE POLICY "sla_policies_admin_all" ON public.sla_policies
  FOR ALL TO authenticated USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());

-- -----------------------------------------------------------------------------
-- OFFICERS & JURISDICTIONS
-- -----------------------------------------------------------------------------
CREATE POLICY "officers_select_auth" ON public.officers
  FOR SELECT TO authenticated
  USING (id = auth.uid() OR show_contact_publicly = TRUE OR public.is_platform_admin());

CREATE POLICY "officers_update_own_or_admin" ON public.officers
  FOR UPDATE TO authenticated
  USING (id = auth.uid() OR public.is_platform_admin())
  WITH CHECK (id = auth.uid() OR public.is_platform_admin());

CREATE POLICY "officers_insert_admin" ON public.officers
  FOR INSERT TO authenticated
  WITH CHECK (public.is_platform_admin());

CREATE POLICY "officer_jurisdictions_select" ON public.officer_jurisdictions
  FOR SELECT TO authenticated
  USING (
    officer_id = auth.uid()
    OR public.is_platform_admin()
    OR ward_id = ANY(public.my_jurisdiction_ward_ids())
  );

CREATE POLICY "officer_jurisdictions_admin_write" ON public.officer_jurisdictions
  FOR ALL TO authenticated
  USING (public.is_platform_admin())
  WITH CHECK (public.is_platform_admin());

CREATE POLICY "officer_invites_admin_all" ON public.officer_invites
  FOR ALL TO authenticated
  USING (public.is_platform_admin())
  WITH CHECK (public.is_platform_admin());

-- -----------------------------------------------------------------------------
-- HAZARDS, REPORTS, CONFIRMATIONS, EVENTS
-- -----------------------------------------------------------------------------
CREATE POLICY "hazards_select_auth" ON public.hazards
  FOR SELECT TO authenticated USING (true);

CREATE POLICY "hazards_update_officer_in_scope" ON public.hazards
  FOR UPDATE TO authenticated
  USING (public.can_edit_ward(ward_id))
  WITH CHECK (public.can_edit_ward(ward_id));

CREATE POLICY "hazard_reports_select_own_or_officer_in_scope" ON public.hazard_reports
  FOR SELECT TO authenticated
  USING (
    reporter_id = auth.uid()
    OR public.is_platform_admin()
    OR EXISTS (
      SELECT 1 FROM public.hazards h
      WHERE h.id = hazard_reports.hazard_id
        AND h.ward_id = ANY(public.my_jurisdiction_ward_ids())
    )
  );

CREATE POLICY "hazard_reports_insert_own" ON public.hazard_reports
  FOR INSERT TO authenticated
  WITH CHECK (reporter_id = auth.uid());

CREATE POLICY "hazard_confirmations_select_own_or_officer" ON public.hazard_confirmations
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_platform_admin()
    OR EXISTS (
      SELECT 1 FROM public.hazards h
      WHERE h.id = hazard_confirmations.hazard_id
        AND h.ward_id = ANY(public.my_jurisdiction_ward_ids())
    )
  );

CREATE POLICY "hazard_confirmations_insert_own" ON public.hazard_confirmations
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "hazard_events_select_auth" ON public.hazard_events
  FOR SELECT TO authenticated USING (true);

-- -----------------------------------------------------------------------------
-- WORK ORDERS & MEDIA (Strictly scoped by ward or field assignment)
-- -----------------------------------------------------------------------------
CREATE POLICY "work_orders_select_scoped" ON public.work_orders
  FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR assigned_to = auth.uid()
    OR (
      ward_id = ANY(public.my_jurisdiction_ward_ids())
      AND EXISTS (
        SELECT 1 FROM public.officer_jurisdictions oj
        WHERE oj.officer_id = auth.uid()
          AND oj.active = TRUE
          AND oj.role IN ('ward_engineer', 'division_head', 'corporation_admin')
      )
    )
  );

CREATE POLICY "work_orders_write_ward_or_div" ON public.work_orders
  FOR ALL TO authenticated
  USING (public.can_edit_ward(ward_id))
  WITH CHECK (public.can_edit_ward(ward_id));

CREATE POLICY "work_orders_field_update" ON public.work_orders
  FOR UPDATE TO authenticated
  USING (assigned_to = auth.uid())
  WITH CHECK (assigned_to = auth.uid());

CREATE POLICY "work_order_media_select_scoped" ON public.work_order_media
  FOR SELECT TO authenticated
  USING (
    public.is_platform_admin()
    OR EXISTS (
      SELECT 1 FROM public.work_orders wo
      WHERE wo.id = work_order_media.work_order_id
        AND (wo.assigned_to = auth.uid() OR wo.ward_id = ANY(public.my_jurisdiction_ward_ids()))
    )
  );

CREATE POLICY "work_order_media_insert_scoped" ON public.work_order_media
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_platform_admin()
    OR EXISTS (
      SELECT 1 FROM public.work_orders wo
      WHERE wo.id = work_order_media.work_order_id
        AND (wo.assigned_to = auth.uid() OR public.can_edit_ward(wo.ward_id))
    )
  );

-- -----------------------------------------------------------------------------
-- RIDER PERSONAL TABLES (Strictly own rows)
-- -----------------------------------------------------------------------------
CREATE POLICY "ride_sessions_own" ON public.ride_sessions
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "sensor_candidates_own" ON public.sensor_candidates
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "saved_places_own" ON public.saved_places
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "saved_routes_own" ON public.saved_routes
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "notifications_own" ON public.notifications
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "push_subscriptions_own" ON public.push_subscriptions
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "paired_devices_own" ON public.paired_devices
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- -----------------------------------------------------------------------------
-- STORAGE BUCKETS
-- -----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('report-photos', 'report-photos', FALSE),
  ('work-order-photos', 'work-order-photos', FALSE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "report_photos_upload_own_folder" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'report-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "report_photos_read_auth" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'report-photos');

CREATE POLICY "work_order_photos_officer_access" ON storage.objects
  FOR ALL TO authenticated
  USING (
    bucket_id = 'work-order-photos'
    AND (
      public.is_platform_admin()
      OR EXISTS (
        SELECT 1 FROM public.officer_jurisdictions oj
        WHERE oj.officer_id = auth.uid() AND oj.active = TRUE
      )
    )
  )
  WITH CHECK (
    bucket_id = 'work-order-photos'
    AND (
      public.is_platform_admin()
      OR EXISTS (
        SELECT 1 FROM public.officer_jurisdictions oj
        WHERE oj.officer_id = auth.uid() AND oj.active = TRUE
      )
    )
  );
