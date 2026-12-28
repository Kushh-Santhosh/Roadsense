-- =============================================================================
-- RoadSense v2 — Demo Seed Data (All records marked is_demo = true)
-- Approximate Bengaluru GBA corporations, divisions, 12 demo wards, SLA policies,
-- ~70 hazards across major corridors, and ~25 work orders.
-- =============================================================================

-- 1. Five Greater Bengaluru Authority City Corporations (demo workspace)
INSERT INTO public.corporations (id, name, short_code, is_demo) VALUES
  ('10000000-0000-4000-8000-000000000001', 'Bengaluru Central City Corporation', 'GBA-CENTRAL', TRUE),
  ('10000000-0000-4000-8000-000000000002', 'Bengaluru North City Corporation',   'GBA-NORTH',   TRUE),
  ('10000000-0000-4000-8000-000000000003', 'Bengaluru South City Corporation',   'GBA-SOUTH',   TRUE),
  ('10000000-0000-4000-8000-000000000004', 'Bengaluru East City Corporation',    'GBA-EAST',    TRUE),
  ('10000000-0000-4000-8000-000000000005', 'Bengaluru West City Corporation',    'GBA-WEST',    TRUE)
ON CONFLICT (short_code) DO NOTHING;

-- 2. Six Divisions
INSERT INTO public.divisions (id, corporation_id, name, is_demo) VALUES
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000004', 'East — Indiranagar & KR Puram Division', TRUE),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000004', 'East — Mahadevapura & Whitefield Division', TRUE),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000003', 'South — Koramangala & Bommanahalli Division', TRUE),
  ('20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000003', 'South — Jayanagar & Basavanagudi Division', TRUE),
  ('20000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000002', 'North — Hebbal & Yelahanka Division', TRUE),
  ('20000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000005', 'West — Malleshwaram & Rajajinagar Division', TRUE)
ON CONFLICT (corporation_id, name) DO NOTHING;

-- 3. Twelve Demo Wards (approximate bounding polygons for Bengaluru demo areas)
INSERT INTO public.wards (id, division_id, corporation_id, ward_number, name, slug, boundary, is_demo) VALUES
  ('30000000-0000-4000-8000-000000000001', '20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000004', 80,  'Indiranagar',      'indiranagar',      ST_GeogFromText('MULTIPOLYGON(((77.625 12.960, 77.660 12.960, 77.660 12.990, 77.625 12.990, 77.625 12.960)))'), TRUE),
  ('30000000-0000-4000-8000-000000000002', '20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000003', 151, 'Koramangala',      'koramangala',      ST_GeogFromText('MULTIPOLYGON(((77.605 12.920, 77.645 12.920, 77.645 12.950, 77.605 12.950, 77.605 12.920)))'), TRUE),
  ('30000000-0000-4000-8000-000000000003', '20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000003', 174, 'HSR Layout',       'hsr-layout',       ST_GeogFromText('MULTIPOLYGON(((77.625 12.895, 77.665 12.895, 77.665 12.920, 77.625 12.920, 77.625 12.895)))'), TRUE),
  ('30000000-0000-4000-8000-000000000004', '20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000004', 84,  'Whitefield',       'whitefield',       ST_GeogFromText('MULTIPOLYGON(((77.715 12.955, 77.765 12.955, 77.765 13.005, 77.715 13.005, 77.715 12.955)))'), TRUE),
  ('30000000-0000-4000-8000-000000000005', '20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000004', 85,  'Marathahalli',     'marathahalli',     ST_GeogFromText('MULTIPOLYGON(((77.675 12.935, 77.715 12.935, 77.715 12.975, 77.675 12.975, 77.675 12.935)))'), TRUE),
  ('30000000-0000-4000-8000-000000000006', '20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000004', 26,  'Ramamurthy Nagar', 'ramamurthy-nagar', ST_GeogFromText('MULTIPOLYGON(((77.655 13.000, 77.695 13.000, 77.695 13.035, 77.655 13.035, 77.655 13.000)))'), TRUE),
  ('30000000-0000-4000-8000-000000000007', '20000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000002', 21,  'Hebbal',           'hebbal',           ST_GeogFromText('MULTIPOLYGON(((77.575 13.020, 77.615 13.020, 77.615 13.055, 77.575 13.055, 77.575 13.020)))'), TRUE),
  ('30000000-0000-4000-8000-000000000008', '20000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000002', 4,   'Yelahanka',        'yelahanka',        ST_GeogFromText('MULTIPOLYGON(((77.575 13.080, 77.620 13.080, 77.620 13.120, 77.575 13.120, 77.575 13.080)))'), TRUE),
  ('30000000-0000-4000-8000-000000000009', '20000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000005', 45,  'Malleshwaram',     'malleshwaram',     ST_GeogFromText('MULTIPOLYGON(((77.555 12.990, 77.585 12.990, 77.585 13.020, 77.555 13.020, 77.555 12.990)))'), TRUE),
  ('30000000-0000-4000-8000-000000000010', '20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000003', 153, 'Jayanagar',        'jayanagar',        ST_GeogFromText('MULTIPOLYGON(((77.570 12.915, 77.600 12.915, 77.600 12.942, 77.570 12.942, 77.570 12.915)))'), TRUE),
  ('30000000-0000-4000-8000-000000000011', '20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000003', 154, 'Basavanagudi',     'basavanagudi',     ST_GeogFromText('MULTIPOLYGON(((77.555 12.930, 77.580 12.930, 77.580 12.955, 77.555 12.955, 77.555 12.930)))'), TRUE),
  ('30000000-0000-4000-8000-000000000012', '20000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000005', 99,  'Rajajinagar',      'rajajinagar',      ST_GeogFromText('MULTIPOLYGON(((77.535 12.975, 77.565 12.975, 77.565 13.005, 77.535 13.005, 77.535 12.975)))'), TRUE)
ON CONFLICT (slug) DO NOTHING;

-- 4. Demo SLA Policies per Corporation
INSERT INTO public.sla_policies (corporation_id, severity, category, respond_hours, fix_hours, is_demo)
SELECT c.id, p.severity, p.category, p.respond_hours, p.fix_hours, TRUE
FROM public.corporations c
CROSS JOIN (VALUES
  ('critical', NULL,               4,  48),
  ('high',     NULL,               24, 72),
  ('moderate', NULL,               48, 168),
  ('high',     'waterlogged_road', 4,  24)
) AS p(severity, category, respond_hours, fix_hours);

-- 5. Seed ~70 Demo Hazards spread across real Bengaluru roads & corridors
WITH corridor_points(idx, cat, sev, lat, lng, addr, lm, side, st, hours_ago) AS (
  VALUES
    -- Indiranagar / 100ft Rd / Old Airport Rd
    (1,  'pothole',                 'critical', 12.9721, 77.6410, '100 Feet Road, Indiranagar',          'Near CMH Road Signal',          'left',   'COMMUNITY_CORROBORATED', 3),
    (2,  'waterlogged_road',        'high',     12.9665, 77.6485, 'Old Airport Road, HAL 2nd Stage',     'Domlur Flyover Ramp',           'full_width', 'RECENTLY_CONFIRMED', 2),
    (3,  'damaged_manhole',         'critical', 12.9784, 77.6382, '12th Main Road, Indiranagar',         'Near ESI Hospital',             'center', 'UNDER_REVIEW',           5),
    (4,  'uneven_surface',          'moderate', 12.9812, 77.6440, '80 Feet Road, Indiranagar',           'Near Indiranagar Metro',        'left',   'NEWLY_REPORTED',         6),
    (5,  'pothole',                 'high',     12.9682, 77.6345, 'Old Madras Road, Indiranagar',        'Near Swami Vivekananda Metro',  'right',  'RESOLUTION_SUBMITTED',   14),
    (6,  'road_cracks',             'moderate', 12.9740, 77.6512, 'New Thippasandra Main Road',          'Near Beml Gate',                'left',   'CONFIRMED_RESOLVED',     96),
    -- Koramangala / Sony World / Hosur Rd
    (7,  'pothole',                 'critical', 12.9354, 77.6248, '80 Feet Road, Koramangala 4th Block', 'Sony World Junction',           'left',   'COMMUNITY_CORROBORATED', 4),
    (8,  'open_drain',              'critical', 12.9318, 77.6212, 'Inner Ring Road, Koramangala',        'Near Ejipura Signal',           'left',   'UNDER_REVIEW',           2),
    (9,  'waterlogged_road',        'high',     12.9275, 77.6320, 'Sarjapur Road, Koramangala 1st Block','St Johns Hospital Junction',    'full_width', 'STALE_NEEDS_RECONFIRMATION', 30),
    (10, 'loose_gravel_debris',     'high',     12.9389, 77.6195, 'Koramangala 6th Block Main Rd',       'Near Bethany High',             'left',   'NEWLY_REPORTED',         8),
    (11, 'road_construction',       'high',     12.9420, 77.6270, '80 Feet Road, Koramangala',           'Near Indoor Stadium',           'right',  'RECENTLY_CONFIRMED',     5),
    (12, 'pothole',                 'moderate', 12.9245, 77.6165, 'Hosur Road Service Lane',             'Near Forum Mall',               'left',   'RESOLUTION_SUBMITTED',   20),
    (13, 'damaged_edge',            'moderate', 12.9332, 77.6365, '1st Main Road, Jakkasandra',          'Near Koramangala Water Tank',   'left',   'CONFIRMED_RESOLVED',     120),
    -- HSR Layout / ORR / Sarjapur Rd
    (14, 'pothole',                 'critical', 12.9122, 77.6388, '27th Main Road, HSR Layout',          'Sector 1 Bus Stop',             'center', 'COMMUNITY_CORROBORATED', 3),
    (15, 'waterlogged_road',        'high',     12.9178, 77.6510, 'Outer Ring Road, Agara',              'Agara Flyover Service Road',    'full_width', 'RECENTLY_CONFIRMED', 1),
    (16, 'damaged_manhole',         'critical', 12.9085, 77.6442, '19th Main Road, HSR Sector 2',        'Near BDA Complex',              'left',   'UNDER_REVIEW',           7),
    (17, 'uneven_surface',          'moderate', 12.9035, 77.6318, 'Hosur Road, Bommanahalli',            'Silk Board Approach',           'left',   'STALE_NEEDS_RECONFIRMATION', 190),
    (18, 'loose_gravel_debris',     'high',     12.9150, 77.6580, 'Sarjapur Road, Iblur',                'Iblur Junction',                'right',  'NEWLY_REPORTED',         4),
    (19, 'pothole',                 'high',     12.9012, 77.6495, 'Haralur Road, HSR',                   'Near Kudlu Gate',               'left',   'DISPUTED',               18),
    -- Whitefield / ITPL / Varthur
    (20, 'pothole',                 'critical', 12.9854, 77.7285, 'Whitefield Main Road',                'ITPL Main Gate',                'left',   'COMMUNITY_CORROBORATED', 2),
    (21, 'waterlogged_road',        'high',     12.9698, 77.7495, 'Varthur Main Road, Whitefield',       'Hope Farm Junction',            'full_width', 'RECENTLY_CONFIRMED', 4),
    (22, 'road_construction',       'high',     12.9775, 77.7342, 'Graphite India Main Road',            'Near Hoodi Circle',             'center', 'UNDER_REVIEW',           9),
    (23, 'open_drain',              'critical', 12.9620, 77.7220, 'Brookefield Main Road',               'Near AECS Layout',              'left',   'NEWLY_REPORTED',         3),
    (24, 'damaged_edge',            'moderate', 12.9910, 77.7410, 'Kadugodi Main Road',                  'Near Kadugodi Tree Park Metro', 'left',   'RESOLUTION_SUBMITTED',   16),
    (25, 'pothole',                 'high',     12.9820, 77.7520, 'Whitefield-Hoskote Road',             'Near Forum Shantiniketan',      'right',  'CONFIRMED_RESOLVED',     84),
    -- Marathahalli / Outer Ring Road
    (26, 'pothole',                 'critical', 12.9562, 77.7012, 'Outer Ring Road, Marathahalli',       'Marathahalli Bridge Underpass', 'left',   'COMMUNITY_CORROBORATED', 1),
    (27, 'waterlogged_road',        'critical', 12.9488, 77.6980, 'Outer Ring Road, Bellandur',          'Ecospace Service Road',         'full_width', 'RECENTLY_CONFIRMED', 3),
    (28, 'damaged_manhole',         'high',     12.9615, 77.6940, 'HAL Old Airport Road, Marathahalli',  'Near Kalamandir',               'center', 'UNDER_REVIEW',           6),
    (29, 'loose_gravel_debris',     'moderate', 12.9522, 77.6845, 'Kundalahalli Gate Road',              'Near Spice Garden',             'left',   'NEWLY_REPORTED',         11),
    (30, 'road_cracks',             'moderate', 12.9680, 77.7070, 'Doddanekundi ORR Service Lane',       'Near Bagmane Tech Park',        'left',   'STALE_NEEDS_RECONFIRMATION', 200),
    (31, 'uneven_surface',          'high',     12.9430, 77.6895, 'Panathur Railway Underpass',          'Panathur S-Cross',              'center', 'COMMUNITY_CORROBORATED', 5),
    -- Ramamurthy Nagar / Old Madras Rd
    (32, 'pothole',                 'critical', 13.0145, 77.6780, 'Ramamurthy Nagar Main Road',          'Near Signal Junction',          'left',   'COMMUNITY_CORROBORATED', 2),
    (33, 'waterlogged_road',        'high',     13.0082, 77.6695, 'Outer Ring Road, Kasturi Nagar',      'Kasturi Nagar Underpass',       'full_width', 'RECENTLY_CONFIRMED', 5),
    (34, 'open_drain',              'critical', 13.0210, 77.6835, 'TC Palya Main Road',                  'Near Koshy Hospital',           'left',   'UNDER_REVIEW',           7),
    (35, 'pothole',                 'high',     13.0045, 77.6860, 'Old Madras Road, KR Puram',           'KR Puram Hanging Bridge',       'right',  'NEWLY_REPORTED',         4),
    (36, 'uneven_surface',          'moderate', 13.0275, 77.6640, 'Horamavu Main Road',                  'Near Horamavu Agara',           'left',   'RESOLUTION_SUBMITTED',   22),
    (37, 'fallen_tree_obstruction', 'high',     13.0180, 77.6610, 'Banaswadi Main Road',                 'Near Subbayanapalya',           'left',   'CONFIRMED_RESOLVED',     72),
    -- Hebbal / Bellary Rd
    (38, 'pothole',                 'critical', 13.0358, 77.5972, 'Bellary Road, Hebbal',                'Hebbal Flyover Down-Ramp',      'left',   'COMMUNITY_CORROBORATED', 2),
    (39, 'waterlogged_road',        'high',     13.0412, 77.5940, 'Outer Ring Road, Hebbal',             'Near Esteem Mall',              'full_width', 'RECENTLY_CONFIRMED', 4),
    (40, 'damaged_manhole',         'high',     13.0285, 77.5895, 'RT Nagar Main Road',                  'Near CBI Bus Stop',             'center', 'UNDER_REVIEW',           10),
    (41, 'road_construction',       'high',     13.0468, 77.6035, 'Sahakara Nagar Main Road',            'Near Kodigehalli Gate',         'right',  'NEWLY_REPORTED',         3),
    (42, 'damaged_edge',            'moderate', 13.0310, 77.6080, 'Nagavara ORR Service Road',           'Near Manyata Tech Park Gate 1', 'left',   'STALE_NEEDS_RECONFIRMATION', 180),
    (43, 'pothole',                 'moderate', 13.0250, 77.5820, 'Ganganagar Bellary Rd',               'Near Veterinary College',       'left',   'CONFIRMED_RESOLVED',     96),
    -- Yelahanka
    (44, 'pothole',                 'high',     13.1005, 77.5960, 'Yelahanka New Town Main Rd',          'Mother Dairy Circle',           'left',   'COMMUNITY_CORROBORATED', 6),
    (45, 'waterlogged_road',        'high',     13.0920, 77.5995, 'Bellary Road, Yelahanka',             'Allalasandra Lake Road',        'full_width', 'NEWLY_REPORTED',   3),
    (46, 'loose_gravel_debris',     'moderate', 13.1080, 77.5880, 'Major Sandeep Unnikrishnan Rd',       'Near Dairy Circle',             'left',   'UNDER_REVIEW',           12),
    (47, 'open_drain',              'critical', 13.0865, 77.6050, 'Jakkur Aerodrome Road',               'Near Jakkur Cross',             'left',   'RECENTLY_CONFIRMED',     5),
    (48, 'road_cracks',             'moderate', 13.1120, 77.6110, 'Doddaballapur Road, Yelahanka',       'Near Nitte Meenakshi',          'right',  'RESOLUTION_SUBMITTED',   19),
    -- Malleshwaram
    (49, 'pothole',                 'high',     13.0032, 77.5698, 'Margosa Road, Malleshwaram',          '8th Cross Junction',            'left',   'COMMUNITY_CORROBORATED', 4),
    (50, 'fallen_tree_obstruction', 'high',     13.0085, 77.5715, 'Sampige Road, Malleshwaram',          '15th Cross Bus Stop',           'left',   'NEWLY_REPORTED',         2),
    (51, 'damaged_manhole',         'critical', 12.9960, 77.5750, 'Sankey Road, Malleshwaram',           'Near Bhashyam Circle',          'center', 'UNDER_REVIEW',           8),
    (52, 'uneven_surface',          'moderate', 13.0125, 77.5620, 'Yeshwanthpur Tumkur Rd Approach',     'Near IISc Circle',              'left',   'DISPUTED',               26),
    (53, 'pothole',                 'moderate', 12.9990, 77.5640, '18th Cross, Malleshwaram',            'Near MES College',              'right',  'CONFIRMED_RESOLVED',     110),
    -- Jayanagar / Bannerghatta Rd
    (54, 'pothole',                 'critical', 12.9295, 77.5832, '11th Main Road, Jayanagar 4th Block', 'Near Jayanagar Shopping Complex','left',  'COMMUNITY_CORROBORATED', 3),
    (55, 'waterlogged_road',        'high',     12.9210, 77.5945, 'Bannerghatta Road, Jayanagar',        'Near Jayadeva Flyover',         'full_width', 'RECENTLY_CONFIRMED', 2),
    (56, 'road_construction',       'high',     12.9360, 77.5890, '4th Block East End Main Rd',          'Near RV Road Metro',            'center', 'UNDER_REVIEW',           9),
    (57, 'damaged_edge',            'moderate', 12.9250, 77.5765, '30th Cross, Jayanagar 7th Block',     'Near Yediyur Lake',             'left',   'NEWLY_REPORTED',         7),
    (58, 'pothole',                 'high',     12.9385, 77.5785, 'South End Circle',                    'Near South End Metro',          'left',   'RESOLUTION_SUBMITTED',   15),
    -- Basavanagudi
    (59, 'pothole',                 'high',     12.9422, 77.5735, 'DVG Road, Basavanagudi',              'Near Gandhi Bazaar',            'left',   'COMMUNITY_CORROBORATED', 5),
    (60, 'damaged_manhole',         'critical', 12.9465, 77.5680, 'Bull Temple Road',                    'Near BMS College',              'center', 'UNDER_REVIEW',           4),
    (61, 'uneven_surface',          'moderate', 12.9380, 77.5645, 'Hanumanthanagar Main Road',           'Near Ramakrishna Ashram',       'left',   'NEWLY_REPORTED',         10),
    (62, 'road_cracks',             'moderate', 12.9495, 77.5755, 'KR Road, Basavanagudi',               'Near National College Metro',   'right',  'CONFIRMED_RESOLVED',     90),
    -- Rajajinagar / Tumkur Rd
    (63, 'pothole',                 'critical', 12.9912, 77.5525, 'Dr Rajkumar Road, Rajajinagar',       'Near Orion Mall',               'left',   'COMMUNITY_CORROBORATED', 2),
    (64, 'waterlogged_road',        'high',     12.9845, 77.5470, 'West of Chord Road, Rajajinagar',     'Near Navrang Circle',           'full_width', 'RECENTLY_CONFIRMED', 6),
    (65, 'open_drain',              'critical', 12.9975, 77.5425, 'Tumkur Road Service Lane',            'Near Soap Factory Metro',       'left',   'UNDER_REVIEW',           5),
    (66, 'loose_gravel_debris',     'moderate', 12.9810, 77.5585, '10th Cross, Rajajinagar',             'Near Bashyam Circle',           'left',   'NEWLY_REPORTED',         9),
    (67, 'road_construction',       'high',     12.9890, 77.5565, '1st Block, Rajajinagar',              'Near Rajajinagar Metro',        'center', 'STALE_NEEDS_RECONFIRMATION', 210),
    (68, 'pothole',                 'high',     12.9785, 77.5490, 'Magadi Road Approach',                'Near Tollgate Signal',          'left',   'RESOLUTION_SUBMITTED',   24),
    (69, 'pothole',                 'moderate', 12.9605, 77.6435, 'Domlur 2nd Stage',                    'Near Domlur Bus Stand',         'left',   'NEWLY_REPORTED',         12),
    (70, 'waterlogged_road',        'high',     12.9398, 77.6305, 'Koramangala 3rd Block',               'Near Wipro Park Signal',        'full_width', 'COMMUNITY_CORROBORATED', 3)
)
INSERT INTO public.hazards (
  id, category, severity, location, address, landmark, side_of_road,
  ward_id, corporation_id, trust_status,
  first_reported_at, last_confirmed_at, stale_at,
  reports_count, still_there_count, gone_count, is_demo
)
SELECT
  ('40000000-0000-4000-8000-' || LPAD(cp.idx::text, 12, '0'))::uuid,
  cp.cat,
  cp.sev,
  ST_SetSRID(ST_MakePoint(cp.lng, cp.lat), 4326)::geography,
  cp.addr,
  cp.lm,
  cp.side,
  w.id,
  w.corporation_id,
  cp.st,
  NOW() - (cp.hours_ago + 4) * INTERVAL '1 hour',
  NOW() - cp.hours_ago * INTERVAL '1 hour',
  CASE WHEN cp.st = 'STALE_NEEDS_RECONFIRMATION' THEN NOW() - INTERVAL '1 hour' ELSE NULL END,
  CASE WHEN cp.st IN ('COMMUNITY_CORROBORATED', 'RECENTLY_CONFIRMED') THEN 3 ELSE 1 END,
  CASE WHEN cp.st IN ('COMMUNITY_CORROBORATED', 'RECENTLY_CONFIRMED') THEN 4 ELSE 1 END,
  CASE WHEN cp.st = 'CONFIRMED_RESOLVED' THEN 3 WHEN cp.st = 'DISPUTED' THEN 2 ELSE 0 END,
  TRUE
FROM corridor_points cp
LEFT JOIN LATERAL (
  SELECT id, corporation_id
  FROM public.wards
  WHERE ST_Covers(boundary, ST_SetSRID(ST_MakePoint(cp.lng, cp.lat), 4326)::geography)
  LIMIT 1
) w ON TRUE
ON CONFLICT (id) DO NOTHING;

-- 6. Seed ~25 Demo Work Orders across all statuses (including overdue escalations)
WITH wo_seed(idx, hazard_idx, wo_status, priority, due_offset_hours, escalated, notes) AS (
  VALUES
    (1,  1,  'in_progress', 'critical', -6,   TRUE,  'Overdue cold-mix patch crew dispatched to 100 Feet Road.'),
    (2,  2,  'assigned',    'high',      10,  FALSE, 'Drainage clearing team assigned near Domlur ramp.'),
    (3,  3,  'new',         'critical',  24,  FALSE, 'Manhole slab replacement requisition raised.'),
    (4,  5,  'repair_done', 'high',      12,  FALSE, 'Asphalt patch completed; awaiting rider confirmation.'),
    (5,  6,  'closed',      'moderate', -48,  FALSE, 'Confirmed resolved by 3 riders.'),
    (6,  7,  'in_progress', 'critical', -12,  TRUE,  'Escalated to Division Head: Sony World pothole crew delayed by rain.'),
    (7,  8,  'assigned',    'critical',  16,  FALSE, 'Precast slab ordered for Ejipura open drain.'),
    (8,  11, 'in_progress', 'high',      36,  FALSE, 'Barricading and milling underway.'),
    (9,  12, 'repair_done', 'moderate',  8,   FALSE, 'Service lane patched; awaiting rider confirmation.'),
    (10, 14, 'assigned',    'critical', -4,   TRUE,  'Escalated: HSR 27th Main crater requires hot-mix unit.'),
    (11, 15, 'in_progress', 'high',      6,   FALSE, 'Desilting pump deployed at Agara service lane.'),
    (12, 16, 'new',         'critical',  30,  FALSE, 'Manhole cover replacement queued.'),
    (13, 20, 'in_progress', 'critical', -18,  TRUE,  'Overdue: ITPL gate arterial patch escalated.'),
    (14, 21, 'assigned',    'high',      14,  FALSE, 'Stormwater grating clearance scheduled.'),
    (15, 22, 'new',         'high',      48,  FALSE, 'Utility trench restoration pending contractor handover.'),
    (16, 24, 'repair_done', 'moderate',  20,  FALSE, 'Shoulder graded; awaiting rider confirmation.'),
    (17, 26, 'in_progress', 'critical', -8,   TRUE,  'Overdue: Marathahalli underpass pothole escalated to division head.'),
    (18, 27, 'assigned',    'critical',  8,   FALSE, 'Waterlogging pump truck en route to Bellandur ORR.'),
    (19, 32, 'in_progress', 'critical',  18,  FALSE, 'Ramamurthy Nagar junction milling started.'),
    (20, 36, 'repair_done', 'moderate',  12,  FALSE, 'Surface levelled; awaiting rider confirmation.'),
    (21, 38, 'assigned',    'critical', -3,   TRUE,  'Overdue: Hebbal flyover ramp repair escalated.'),
    (22, 48, 'repair_done', 'moderate',  24,  FALSE, 'Crack sealing finished; awaiting rider confirmation.'),
    (23, 54, 'in_progress', 'critical',  22,  FALSE, 'Jayanagar 4th Block repair team on site.'),
    (24, 63, 'assigned',    'critical',  12,  FALSE, 'Rajkumar Road patch team scheduled tonight.'),
    (25, 68, 'repair_done', 'high',      10,  FALSE, 'Magadi Road approach resurfaced; awaiting rider confirmation.')
)
INSERT INTO public.work_orders (
  id, hazard_id, ward_id, status, priority, respond_due_at, fix_due_at, escalated, notes, is_demo
)
SELECT
  ('50000000-0000-4000-8000-' || LPAD(ws.idx::text, 12, '0'))::uuid,
  h.id,
  h.ward_id,
  ws.wo_status,
  ws.priority,
  NOW() + INTERVAL '4 hours',
  NOW() + (ws.due_offset_hours * INTERVAL '1 hour'),
  ws.escalated,
  ws.notes,
  TRUE
FROM wo_seed ws
JOIN public.hazards h ON h.id = ('40000000-0000-4000-8000-' || LPAD(ws.hazard_idx::text, 12, '0'))::uuid
ON CONFLICT (id) DO NOTHING;

-- Refresh materialized view
REFRESH MATERIALIZED VIEW public.ward_scorecards;
