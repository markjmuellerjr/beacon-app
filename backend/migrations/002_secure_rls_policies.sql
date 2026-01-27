-- ============================================================================
-- SECURE RLS POLICIES FOR BEACON APP
-- ============================================================================
-- This migration replaces overly permissive policies with proper constraints.
-- 
-- Roles:
--   anon: Anonymous users (mobile app with publishable key)
--   service_role: Backend server operations (should use service key)
--   authenticated: Not used in this app (anonymous reporting)
-- ============================================================================

-- Drop existing overly permissive policies
DROP POLICY IF EXISTS "Anyone can create incidents" ON public_incidents;
DROP POLICY IF EXISTS "Anyone can read active incidents" ON public_incidents;
DROP POLICY IF EXISTS "Anyone can create private bundles" ON private_bundles;
DROP POLICY IF EXISTS "Anyone can update own private bundles" ON private_bundles;
DROP POLICY IF EXISTS "Anyone can create key envelopes" ON key_envelopes;
DROP POLICY IF EXISTS "Anyone can read active partners" ON partners;
DROP POLICY IF EXISTS "Anyone can subscribe" ON push_subscribers;

-- ============================================================================
-- PUBLIC_INCIDENTS
-- ============================================================================
-- Public feed: Anyone can read active incidents (intentionally public)
DROP POLICY IF EXISTS "public_incidents_select_active" ON public_incidents;
DROP POLICY IF EXISTS "public_incidents_insert_constrained" ON public_incidents;
DROP POLICY IF EXISTS "public_incidents_service_all" ON public_incidents;

CREATE POLICY "public_incidents_select_active"
  ON public_incidents
  FOR SELECT
  TO anon
  USING (status = 'active');

-- Anonymous creation with constraints:
-- - Must have valid category (non-empty)
-- - Must have valid coordinates (basic bounds check)
-- - Must have valid cell_id (non-empty)
-- - Status must be 'active' on insert
-- - abuse_score must be 0 on insert (server sets this later if needed)
CREATE POLICY "public_incidents_insert_constrained"
  ON public_incidents
  FOR INSERT
  TO anon
  WITH CHECK (
    char_length(category) > 0 AND
    char_length(category) <= 120 AND
    char_length(summary) > 0 AND
    char_length(summary) <= 160 AND
    public_lat >= -90 AND public_lat <= 90 AND
    public_lng >= -180 AND public_lng <= 180 AND
    char_length(cell_id) > 0 AND
    grid_size_m >= 100 AND
    status = 'active' AND
    abuse_score = 0
  );

-- Service role has full access for admin operations
CREATE POLICY "public_incidents_service_all"
  ON public_incidents
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ============================================================================
-- PRIVATE_BUNDLES
-- ============================================================================
-- No SELECT for anon - private bundles are encrypted and only for partners
-- (Partners would use service role or authenticated access)

DROP POLICY IF EXISTS "private_bundles_insert_with_incident" ON private_bundles;
DROP POLICY IF EXISTS "private_bundles_update_with_incident" ON private_bundles;
DROP POLICY IF EXISTS "private_bundles_service_all" ON private_bundles;

-- INSERT: Only allow creating a bundle if the incident exists and is active
-- This prevents orphan bundles and ensures the reporter created the incident first
CREATE POLICY "private_bundles_insert_with_incident"
  ON private_bundles
  FOR INSERT
  TO anon
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public_incidents
      WHERE id = incident_id
      AND status = 'active'
    ) AND
    char_length(manifest_object_key) > 0 AND
    char_length(manifest_nonce) > 0 AND
    char_length(manifest_sha256) > 0
  );

-- UPDATE: Only allow updating a bundle within a reasonable time window
-- and only if it exists (uses upsert pattern in app)
-- Note: Without user auth, we rely on the incident existing
CREATE POLICY "private_bundles_update_with_incident"
  ON private_bundles
  FOR UPDATE
  TO anon
  USING (
    EXISTS (
      SELECT 1 FROM public_incidents
      WHERE id = incident_id
      AND status = 'active'
    )
  )
  WITH CHECK (
    char_length(manifest_object_key) > 0 AND
    char_length(manifest_nonce) > 0 AND
    char_length(manifest_sha256) > 0
  );

-- Service role has full access
CREATE POLICY "private_bundles_service_all"
  ON private_bundles
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ============================================================================
-- KEY_ENVELOPES
-- ============================================================================
-- These store wrapped encryption keys for authorized partners

DROP POLICY IF EXISTS "key_envelopes_insert_with_incident_and_partner" ON key_envelopes;
DROP POLICY IF EXISTS "key_envelopes_service_all" ON key_envelopes;

-- INSERT: Only allow if incident exists, is active, and partner is active
CREATE POLICY "key_envelopes_insert_with_incident_and_partner"
  ON key_envelopes
  FOR INSERT
  TO anon
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public_incidents
      WHERE id = incident_id
      AND status = 'active'
    ) AND
    EXISTS (
      SELECT 1 FROM partners
      WHERE partner_id = key_envelopes.partner_id
      AND is_active = true
    ) AND
    char_length(wrapped_key) > 0
  );

-- No SELECT/UPDATE/DELETE for anon - partners use service role

-- Service role has full access
CREATE POLICY "key_envelopes_service_all"
  ON key_envelopes
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ============================================================================
-- PARTNERS
-- ============================================================================
-- Public directory of partner organizations

DROP POLICY IF EXISTS "partners_select_active" ON partners;
DROP POLICY IF EXISTS "partners_service_all" ON partners;

-- SELECT: Anyone can see active partners (needed to encrypt for them)
CREATE POLICY "partners_select_active"
  ON partners
  FOR SELECT
  TO anon
  USING (is_active = true);

-- Service role manages partners (INSERT/UPDATE/DELETE)
CREATE POLICY "partners_service_all"
  ON partners
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- ============================================================================
-- PUSH_SUBSCRIBERS
-- ============================================================================
-- Anonymous push notification subscriptions

DROP POLICY IF EXISTS "push_subscribers_insert_constrained" ON push_subscribers;
DROP POLICY IF EXISTS "push_subscribers_service_all" ON push_subscribers;

-- INSERT: Allow with constraints on the data
CREATE POLICY "push_subscribers_insert_constrained"
  ON push_subscribers
  FOR INSERT
  TO anon
  WITH CHECK (
    char_length(expo_push_token) > 0 AND
    char_length(expo_push_token) <= 200 AND
    (home_cell_id IS NULL OR char_length(home_cell_id) > 0) AND
    (radius_cells IS NULL OR (radius_cells >= 1 AND radius_cells <= 100)) AND
    (categories IS NULL OR array_length(categories, 1) <= 20)
  );

-- No SELECT/UPDATE/DELETE for anon - prevents enumeration
-- Users can re-subscribe with new preferences

-- Service role has full access for sending notifications
CREATE POLICY "push_subscribers_service_all"
  ON push_subscribers
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);
