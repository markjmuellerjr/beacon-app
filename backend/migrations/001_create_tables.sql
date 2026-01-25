CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS public_incidents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  category TEXT NOT NULL,
  summary TEXT NOT NULL CHECK (char_length(summary) <= 160),
  public_lat DOUBLE PRECISION NOT NULL,
  public_lng DOUBLE PRECISION NOT NULL,
  cell_id TEXT NOT NULL,
  grid_size_m INT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  abuse_score INT NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS public_incidents_created_at_idx
  ON public_incidents (created_at DESC);
CREATE INDEX IF NOT EXISTS public_incidents_cell_id_idx
  ON public_incidents (cell_id);
CREATE INDEX IF NOT EXISTS public_incidents_category_idx
  ON public_incidents (category);

CREATE TABLE IF NOT EXISTS private_bundles (
  incident_id UUID PRIMARY KEY REFERENCES public_incidents(id) ON DELETE CASCADE,
  manifest_object_key TEXT NOT NULL,
  manifest_nonce TEXT NOT NULL,
  manifest_sha256 TEXT NOT NULL,
  media JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS key_envelopes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  incident_id UUID NOT NULL REFERENCES public_incidents(id) ON DELETE CASCADE,
  partner_id TEXT NOT NULL,
  wrapped_key TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS partners (
  partner_id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  public_key TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS push_subscribers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expo_push_token TEXT NOT NULL,
  home_cell_id TEXT,
  radius_cells INT,
  categories TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS push_subscribers_home_cell_idx
  ON push_subscribers (home_cell_id);
