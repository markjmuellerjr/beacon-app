-- ============================================================================
-- PRESS/MEDIA API TABLES
-- ============================================================================
-- Tables for managing press organization API access, billing, and usage tracking.
-- All sensitive data (API keys) are stored hashed for security.
-- ============================================================================

-- ============================================================================
-- PRESS_ORGANIZATIONS
-- ============================================================================
-- Organizations registered to access the Press API
CREATE TABLE IF NOT EXISTS press_organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  website TEXT,
  -- Subscription tier: 'trial', 'basic', 'professional', 'enterprise'
  tier TEXT NOT NULL DEFAULT 'trial',
  -- Billing status: 'active', 'past_due', 'suspended', 'cancelled'
  billing_status TEXT NOT NULL DEFAULT 'active',
  -- Monthly quota based on tier
  monthly_download_quota INT NOT NULL DEFAULT 100,
  monthly_api_calls_quota INT NOT NULL DEFAULT 1000,
  -- Current usage (reset monthly)
  current_month_downloads INT NOT NULL DEFAULT 0,
  current_month_api_calls INT NOT NULL DEFAULT 0,
  usage_reset_at TIMESTAMPTZ NOT NULL DEFAULT date_trunc('month', now()) + interval '1 month',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS press_organizations_billing_status_idx
  ON press_organizations (billing_status);

-- ============================================================================
-- PRESS_API_KEYS
-- ============================================================================
-- API keys for press organizations (stored as SHA-256 hash)
CREATE TABLE IF NOT EXISTS press_api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES press_organizations(id) ON DELETE CASCADE,
  -- Store only the hash of the API key (SHA-256)
  key_hash TEXT NOT NULL UNIQUE,
  -- Last 4 characters for display/identification
  key_suffix TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT 'Default Key',
  -- Permissions: 'read_incidents', 'download_media', 'full'
  permissions TEXT[] NOT NULL DEFAULT ARRAY['read_incidents', 'download_media'],
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS press_api_keys_organization_id_idx
  ON press_api_keys (organization_id);
CREATE INDEX IF NOT EXISTS press_api_keys_key_hash_idx
  ON press_api_keys (key_hash) WHERE is_active = true;

-- ============================================================================
-- PRESS_API_USAGE
-- ============================================================================
-- Detailed usage tracking for billing and analytics
CREATE TABLE IF NOT EXISTS press_api_usage (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES press_organizations(id) ON DELETE CASCADE,
  api_key_id UUID NOT NULL REFERENCES press_api_keys(id) ON DELETE CASCADE,
  -- Endpoint accessed
  endpoint TEXT NOT NULL,
  -- HTTP method
  method TEXT NOT NULL,
  -- Response status code
  status_code INT NOT NULL,
  -- Whether this was a media download
  is_download BOOLEAN NOT NULL DEFAULT false,
  -- Incident ID if applicable
  incident_id UUID REFERENCES public_incidents(id) ON DELETE SET NULL,
  -- Request metadata (sanitized - no PII)
  request_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS press_api_usage_organization_id_idx
  ON press_api_usage (organization_id, created_at DESC);
CREATE INDEX IF NOT EXISTS press_api_usage_created_at_idx
  ON press_api_usage (created_at DESC);

-- ============================================================================
-- PRESS_MEDIA_ACCESS
-- ============================================================================
-- Track which media files have been downloaded by which organization
-- Used for billing and audit trail
CREATE TABLE IF NOT EXISTS press_media_access (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES press_organizations(id) ON DELETE CASCADE,
  incident_id UUID NOT NULL REFERENCES public_incidents(id) ON DELETE CASCADE,
  media_name TEXT NOT NULL,
  -- Signed URL expiration tracking
  access_granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  url_expires_at TIMESTAMPTZ NOT NULL,
  -- Download confirmation (when they actually fetched the file)
  downloaded_at TIMESTAMPTZ,
  UNIQUE(organization_id, incident_id, media_name)
);

CREATE INDEX IF NOT EXISTS press_media_access_organization_incident_idx
  ON press_media_access (organization_id, incident_id);

-- ============================================================================
-- PRESS_INCIDENTS_VIEW
-- ============================================================================
-- Materialized view for press-safe incident data
-- Normalizes locations to larger grid cells for privacy
CREATE OR REPLACE VIEW press_incidents_view AS
SELECT
  pi.id,
  pi.created_at,
  pi.category,
  pi.summary,
  -- Normalize to ~1km grid for press (more privacy than public app)
  -- Round coordinates to 2 decimal places (~1.1km precision)
  ROUND(pi.public_lat::numeric, 2) AS press_lat,
  ROUND(pi.public_lng::numeric, 2) AS press_lng,
  -- Provide city-level region identifier
  CONCAT('region:', ROUND(pi.public_lat::numeric, 1), ':', ROUND(pi.public_lng::numeric, 1)) AS region_id,
  -- Count of media items (without exposing keys/hashes)
  COALESCE(jsonb_array_length(pb.media), 0) AS media_count,
  -- Media types available
  COALESCE(
    (SELECT jsonb_agg(DISTINCT m->>'type')
     FROM jsonb_array_elements(pb.media) AS m),
    '[]'::jsonb
  ) AS media_types
FROM public_incidents pi
LEFT JOIN private_bundles pb ON pb.incident_id = pi.id
WHERE pi.status = 'active'
  AND pi.abuse_score < 50;  -- Filter out potentially abusive content

-- ============================================================================
-- RLS POLICIES FOR PRESS TABLES
-- ============================================================================
-- All press tables are service_role only - API access is through backend

ALTER TABLE press_organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE press_api_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE press_api_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE press_media_access ENABLE ROW LEVEL SECURITY;

-- Service role has full access to all press tables
CREATE POLICY "press_organizations_service_all"
  ON press_organizations FOR ALL TO service_role
  USING (true) WITH CHECK (true);

CREATE POLICY "press_api_keys_service_all"
  ON press_api_keys FOR ALL TO service_role
  USING (true) WITH CHECK (true);

CREATE POLICY "press_api_usage_service_all"
  ON press_api_usage FOR ALL TO service_role
  USING (true) WITH CHECK (true);

CREATE POLICY "press_media_access_service_all"
  ON press_media_access FOR ALL TO service_role
  USING (true) WITH CHECK (true);

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

-- Function to check if an organization can make API calls
CREATE OR REPLACE FUNCTION can_make_api_call(org_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  org press_organizations%ROWTYPE;
BEGIN
  SELECT * INTO org FROM press_organizations WHERE id = org_id;
  
  IF NOT FOUND THEN
    RETURN false;
  END IF;
  
  -- Check billing status
  IF org.billing_status NOT IN ('active', 'trial') THEN
    RETURN false;
  END IF;
  
  -- Reset usage if new month
  IF now() >= org.usage_reset_at THEN
    UPDATE press_organizations
    SET current_month_downloads = 0,
        current_month_api_calls = 0,
        usage_reset_at = date_trunc('month', now()) + interval '1 month'
    WHERE id = org_id;
  END IF;
  
  -- Check API call quota
  IF org.current_month_api_calls >= org.monthly_api_calls_quota THEN
    RETURN false;
  END IF;
  
  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if an organization can download media
CREATE OR REPLACE FUNCTION can_download_media(org_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  org press_organizations%ROWTYPE;
BEGIN
  SELECT * INTO org FROM press_organizations WHERE id = org_id;
  
  IF NOT FOUND THEN
    RETURN false;
  END IF;
  
  -- Check billing status
  IF org.billing_status NOT IN ('active') THEN
    RETURN false;
  END IF;
  
  -- Trial accounts cannot download media
  IF org.tier = 'trial' THEN
    RETURN false;
  END IF;
  
  -- Check download quota
  IF org.current_month_downloads >= org.monthly_download_quota THEN
    RETURN false;
  END IF;
  
  RETURN true;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to increment API usage
CREATE OR REPLACE FUNCTION increment_api_usage(org_id UUID, is_download BOOLEAN DEFAULT false)
RETURNS VOID AS $$
BEGIN
  UPDATE press_organizations
  SET current_month_api_calls = current_month_api_calls + 1,
      current_month_downloads = CASE WHEN is_download THEN current_month_downloads + 1 ELSE current_month_downloads END,
      updated_at = now()
  WHERE id = org_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
