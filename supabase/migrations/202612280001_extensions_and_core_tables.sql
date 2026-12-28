-- =============================================================================
-- RoadSense v2 — Migration 0001: Extensions & Core PostGIS Schema
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

DO $$
BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_cron;
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'pg_cron extension not enabled in this environment: %', SQLERRM;
END $$;

-- -----------------------------------------------------------------------------
-- Shared updated_at trigger
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- 1. PROFILES (1:1 with auth.users)
-- -----------------------------------------------------------------------------
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL DEFAULT 'RoadSense Rider',
  home_area TEXT,
  language TEXT NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'kn')),
  theme TEXT NOT NULL DEFAULT 'system' CHECK (theme IN ('light', 'dark', 'system')),
  trust_level INTEGER NOT NULL DEFAULT 1 CHECK (trust_level >= 1 AND trust_level <= 5),
  reports_count INTEGER NOT NULL DEFAULT 0,
  confirmations_count INTEGER NOT NULL DEFAULT 0,
  platform_role TEXT NOT NULL DEFAULT 'rider' CHECK (platform_role IN ('rider', 'platform_admin')),
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  alert_distance_m INTEGER NOT NULL DEFAULT 300 CHECK (alert_distance_m BETWEEN 100 AND 500),
  voice_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  vibration_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  quiet_hours_start TIME,
  quiet_hours_end TIME,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, is_demo)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.raw_user_meta_data->>'full_name', 'RoadSense Rider'),
    COALESCE((NEW.raw_user_meta_data->>'is_demo')::boolean, FALSE)
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- -----------------------------------------------------------------------------
-- 2. CIVIC HIERARCHY: CORPORATIONS -> DIVISIONS -> WARDS
-- -----------------------------------------------------------------------------
CREATE TABLE public.corporations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  short_code TEXT NOT NULL UNIQUE,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_corporations_updated_at
  BEFORE UPDATE ON public.corporations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.divisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  corporation_id UUID NOT NULL REFERENCES public.corporations(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (corporation_id, name)
);

CREATE TRIGGER trg_divisions_updated_at
  BEFORE UPDATE ON public.divisions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.wards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  division_id UUID NOT NULL REFERENCES public.divisions(id) ON DELETE CASCADE,
  corporation_id UUID NOT NULL REFERENCES public.corporations(id) ON DELETE CASCADE,
  ward_number INTEGER NOT NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  boundary GEOGRAPHY(MultiPolygon, 4326) NOT NULL,
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_wards_boundary_gist ON public.wards USING GIST (boundary);
CREATE INDEX idx_wards_division ON public.wards (division_id);
CREATE INDEX idx_wards_corporation ON public.wards (corporation_id);

CREATE TRIGGER trg_wards_updated_at
  BEFORE UPDATE ON public.wards
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 3. OFFICERS, JURISDICTIONS & INVITES
-- -----------------------------------------------------------------------------
CREATE TABLE public.officers (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  designation TEXT NOT NULL,
  office_address TEXT,
  public_contact TEXT,
  show_contact_publicly BOOLEAN NOT NULL DEFAULT FALSE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_officers_updated_at
  BEFORE UPDATE ON public.officers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.officer_jurisdictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  officer_id UUID NOT NULL REFERENCES public.officers(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('ward_engineer', 'division_head', 'corporation_admin', 'field_engineer')),
  ward_id UUID REFERENCES public.wards(id) ON DELETE CASCADE,
  division_id UUID REFERENCES public.divisions(id) ON DELETE CASCADE,
  corporation_id UUID REFERENCES public.corporations(id) ON DELETE CASCADE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (
    (ward_id IS NOT NULL)::int +
    (division_id IS NOT NULL)::int +
    (corporation_id IS NOT NULL)::int >= 1
  )
);

CREATE INDEX idx_officer_jurisdictions_officer ON public.officer_jurisdictions (officer_id) WHERE active = TRUE;

CREATE TRIGGER trg_officer_jurisdictions_updated_at
  BEFORE UPDATE ON public.officer_jurisdictions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.officer_invites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(24), 'hex'),
  email TEXT NOT NULL,
  designation TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('ward_engineer', 'division_head', 'corporation_admin', 'field_engineer', 'platform_admin')),
  ward_id UUID REFERENCES public.wards(id) ON DELETE SET NULL,
  division_id UUID REFERENCES public.divisions(id) ON DELETE SET NULL,
  corporation_id UUID REFERENCES public.corporations(id) ON DELETE SET NULL,
  invited_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  accepted_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '7 days'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_officer_invites_updated_at
  BEFORE UPDATE ON public.officer_invites
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. HAZARDS, REPORTS, CONFIRMATIONS, AUDIT EVENTS
-- -----------------------------------------------------------------------------
CREATE TABLE public.hazards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL CHECK (category IN (
    'pothole',
    'waterlogged_road',
    'open_drain',
    'damaged_manhole',
    'road_construction',
    'loose_gravel_debris',
    'uneven_surface',
    'road_cracks',
    'fallen_tree_obstruction',
    'damaged_edge',
    'other'
  )),
  severity TEXT NOT NULL CHECK (severity IN ('critical', 'high', 'moderate')),
  location GEOGRAPHY(Point, 4326) NOT NULL,
  address TEXT NOT NULL DEFAULT 'Bengaluru',
  landmark TEXT,
  side_of_road TEXT CHECK (side_of_road IN ('left', 'center', 'right', 'full_width')),
  ward_id UUID REFERENCES public.wards(id) ON DELETE SET NULL,
  corporation_id UUID REFERENCES public.corporations(id) ON DELETE SET NULL,
  trust_status TEXT NOT NULL DEFAULT 'NEWLY_REPORTED' CHECK (trust_status IN (
    'NEWLY_REPORTED',
    'UNDER_REVIEW',
    'COMMUNITY_CORROBORATED',
    'RECENTLY_CONFIRMED',
    'DISPUTED',
    'STALE_NEEDS_RECONFIRMATION',
    'RESOLUTION_SUBMITTED',
    'CONFIRMED_RESOLVED'
  )),
  primary_photo_path TEXT,
  first_reported_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_confirmed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  stale_at TIMESTAMPTZ,
  reports_count INTEGER NOT NULL DEFAULT 1,
  still_there_count INTEGER NOT NULL DEFAULT 1,
  gone_count INTEGER NOT NULL DEFAULT 0,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_hazards_location_gist ON public.hazards USING GIST (location);
CREATE INDEX idx_hazards_ward_status ON public.hazards (ward_id, trust_status);
CREATE INDEX idx_hazards_severity ON public.hazards (severity);
CREATE INDEX idx_hazards_last_confirmed ON public.hazards (last_confirmed_at);

CREATE TRIGGER trg_hazards_updated_at
  BEFORE UPDATE ON public.hazards
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.hazard_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hazard_id UUID NOT NULL REFERENCES public.hazards(id) ON DELETE CASCADE,
  reporter_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  location GEOGRAPHY(Point, 4326) NOT NULL,
  accuracy_m NUMERIC(6,1),
  category TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('critical', 'high', 'moderate')),
  note TEXT,
  photo_path TEXT,
  source TEXT NOT NULL DEFAULT 'rider' CHECK (source IN ('rider', 'sensor_candidate', 'officer')),
  client_report_id UUID UNIQUE,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_hazard_reports_hazard ON public.hazard_reports (hazard_id);
CREATE INDEX idx_hazard_reports_reporter ON public.hazard_reports (reporter_id, created_at DESC);

CREATE TRIGGER trg_hazard_reports_updated_at
  BEFORE UPDATE ON public.hazard_reports
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.hazard_confirmations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hazard_id UUID NOT NULL REFERENCES public.hazards(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  vote TEXT NOT NULL CHECK (vote IN ('still_there', 'gone', 'duplicate', 'wrong')),
  photo_path TEXT,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_hazard_confirmations_lookup ON public.hazard_confirmations (hazard_id, user_id, created_at DESC);

CREATE TRIGGER trg_hazard_confirmations_updated_at
  BEFORE UPDATE ON public.hazard_confirmations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.hazard_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hazard_id UUID NOT NULL REFERENCES public.hazards(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_role TEXT NOT NULL DEFAULT 'system',
  event TEXT NOT NULL,
  from_status TEXT,
  to_status TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_hazard_events_hazard ON public.hazard_events (hazard_id, created_at DESC);

-- -----------------------------------------------------------------------------
-- 5. WORK ORDERS, MEDIA & SLA POLICIES
-- -----------------------------------------------------------------------------
CREATE TABLE public.sla_policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  corporation_id UUID NOT NULL REFERENCES public.corporations(id) ON DELETE CASCADE,
  severity TEXT NOT NULL CHECK (severity IN ('critical', 'high', 'moderate')),
  category TEXT,
  respond_hours INTEGER NOT NULL CHECK (respond_hours > 0),
  fix_hours INTEGER NOT NULL CHECK (fix_hours > 0),
  is_demo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_sla_policies_updated_at
  BEFORE UPDATE ON public.sla_policies
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.work_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hazard_id UUID NOT NULL REFERENCES public.hazards(id) ON DELETE CASCADE,
  ward_id UUID REFERENCES public.wards(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN (
    'new', 'assigned', 'in_progress', 'repair_done', 'closed', 'reopened', 'rejected'
  )),
  assigned_to UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  priority TEXT NOT NULL DEFAULT 'high' CHECK (priority IN ('critical', 'high', 'moderate')),
  respond_due_at TIMESTAMPTZ,
  fix_due_at TIMESTAMPTZ,
  escalated BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_work_orders_ward_status ON public.work_orders (ward_id, status);
CREATE INDEX idx_work_orders_assigned ON public.work_orders (assigned_to, status);
CREATE INDEX idx_work_orders_due ON public.work_orders (fix_due_at) WHERE status IN ('new', 'assigned', 'in_progress', 'reopened');

CREATE TRIGGER trg_work_orders_updated_at
  BEFORE UPDATE ON public.work_orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.work_order_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  work_order_id UUID NOT NULL REFERENCES public.work_orders(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('before', 'after')),
  photo_path TEXT NOT NULL,
  location GEOGRAPHY(Point, 4326),
  taken_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  within_50m BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_work_order_media_wo ON public.work_order_media (work_order_id);

-- -----------------------------------------------------------------------------
-- 6. RIDER SESSIONS, SENSOR CANDIDATES, PLACES, ROUTES, NOTIFICATIONS, DEVICES
-- -----------------------------------------------------------------------------
CREATE TABLE public.ride_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  distance_m INTEGER NOT NULL DEFAULT 0,
  warnings_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_ride_sessions_updated_at
  BEFORE UPDATE ON public.ride_sessions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.sensor_candidates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  ride_id UUID REFERENCES public.ride_sessions(id) ON DELETE SET NULL,
  location GEOGRAPHY(Point, 4326) NOT NULL,
  peak_g NUMERIC(6,2) NOT NULL,
  speed_kmh NUMERIC(5,1) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reported', 'dismissed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_sensor_candidates_updated_at
  BEFORE UPDATE ON public.sensor_candidates
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.saved_places (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  address TEXT,
  location GEOGRAPHY(Point, 4326) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_saved_places_updated_at
  BEFORE UPDATE ON public.saved_places
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.saved_routes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  origin_name TEXT,
  destination_name TEXT,
  geometry GEOGRAPHY(LineString, 4326) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_saved_routes_updated_at
  BEFORE UPDATE ON public.saved_routes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'system',
  hazard_id UUID REFERENCES public.hazards(id) ON DELETE SET NULL,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user ON public.notifications (user_id, created_at DESC);

CREATE TRIGGER trg_notifications_updated_at
  BEFORE UPDATE ON public.notifications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.push_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE public.paired_devices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  device_name TEXT NOT NULL,
  firmware TEXT,
  battery_pct INTEGER,
  last_seen TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER trg_paired_devices_updated_at
  BEFORE UPDATE ON public.paired_devices
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
