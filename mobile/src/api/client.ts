import { supabase } from "../lib/supabase";

// Storage bucket for encrypted incident data
const INCIDENTS_BUCKET = "incidents";

type PublicIncidentPayload = {
  category: string;
  summary: string;
  publicLat: number;
  publicLng: number;
  cellId: string;
  gridSizeM: number;
  media: Array<{
    name: string;
    type: "photo" | "video";
    mimeType: string;
    byteSize: number;
  }>;
};

export type CreateIncidentResponse = {
  incidentId: string;
  uploadTargets: Array<{
    objectKey: string;
    uploadUrl: string;
    name: string;
    type: "manifest" | "media";
  }>;
};

/**
 * Create a new incident in the public_incidents table
 * and generate signed upload URLs for encrypted media
 */
export async function createIncident(
  payload: PublicIncidentPayload,
  _deviceId: string // kept for API compatibility, not used with direct Supabase
): Promise<CreateIncidentResponse> {
  // Insert the public incident record
  const { data: incident, error: insertError } = await supabase
    .from("public_incidents")
    .insert({
      category: payload.category,
      summary: payload.summary,
      public_lat: payload.publicLat,
      public_lng: payload.publicLng,
      cell_id: payload.cellId,
      grid_size_m: payload.gridSizeM,
      status: "active",
      abuse_score: 0,
    })
    .select("id")
    .single();

  if (insertError || !incident) {
    throw new Error(insertError?.message ?? "Failed to create incident.");
  }

  const incidentId = incident.id as string;

  // Generate signed upload URLs for manifest and media
  const uploadTargets = await buildUploadTargets(incidentId, payload.media);

  return { incidentId, uploadTargets };
}

/**
 * Complete an incident by storing private bundle metadata
 */
export async function completeIncident(
  incidentId: string,
  payload: {
    manifest: Record<string, unknown>;
    manifestObjectKey: string;
    manifestNonceB64: string;
    manifestSha256: string;
    media: Array<{
      name: string;
      type: string;
      objectKey: string;
      nonceB64: string;
      plaintextSha256: string;
      ciphertextSha256: string;
    }>;
    keyEnvelopes?: Array<{
      partnerId: string;
      wrappedKeyB64: string;
    }>;
  },
  _deviceId: string // kept for API compatibility
) {
  // Upsert private bundle record
  const { error: bundleError } = await supabase.from("private_bundles").upsert(
    {
      incident_id: incidentId,
      manifest_object_key: payload.manifestObjectKey,
      manifest_nonce: payload.manifestNonceB64,
      manifest_sha256: payload.manifestSha256,
      media: payload.media,
    },
    { onConflict: "incident_id" }
  );

  if (bundleError) {
    throw new Error(bundleError.message);
  }

  // Insert key envelopes if provided
  if (payload.keyEnvelopes?.length) {
    const rows = payload.keyEnvelopes.map((item) => ({
      incident_id: incidentId,
      partner_id: item.partnerId,
      wrapped_key: item.wrappedKeyB64,
    }));
    const { error: envelopeError } = await supabase
      .from("key_envelopes")
      .insert(rows);
    if (envelopeError) {
      throw new Error(envelopeError.message);
    }
  }

  return { status: "ok" };
}

/**
 * Fetch public incidents with optional filters
 */
export async function fetchIncidents(params?: {
  id?: string;
  cellIds?: string[];
  category?: string;
  since?: string;
  limit?: number;
}) {
  const limit = Math.min(params?.limit ?? 100, 200);

  let query = supabase
    .from("public_incidents")
    .select("id, created_at, category, summary, public_lat, public_lng, cell_id")
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (params?.id) {
    query = query.eq("id", params.id);
  }

  if (params?.cellIds?.length) {
    query = query.in("cell_id", params.cellIds);
  }

  if (params?.category) {
    query = query.eq("category", params.category);
  }

  if (params?.since) {
    query = query.gte("created_at", params.since);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(error.message);
  }

  return { incidents: data ?? [] };
}

/**
 * Upload encrypted data to Supabase Storage using a signed URL
 */
export async function uploadToSignedUrl(
  uploadUrl: string,
  data: Uint8Array,
  contentType = "application/octet-stream"
) {
  const response = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type": contentType,
    },
    body: data.buffer,
  });

  if (!response.ok) {
    throw new Error(`Upload failed: ${response.status}`);
  }
}

/**
 * Send a beacon alert (placeholder - can be expanded for push notifications)
 */
export async function sendBeaconAlert(
  payload: {
    radiusMiles: number;
    intersection: string;
    publicLat: number;
    publicLng: number;
    cellId: string;
    createdAt: string;
  },
  _deviceId: string
) {
  // For now, alerts are local-only. 
  // This can be expanded to use Supabase Edge Functions for push notifications
  console.log("Beacon alert:", payload);
  return { status: "queued" };
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

async function buildUploadTargets(
  incidentId: string,
  media: Array<{ name: string }>
) {
  const targets: CreateIncidentResponse["uploadTargets"] = [];

  // Manifest upload target
  const manifestKey = `${incidentId}/incident.json.enc`;
  const manifestUrl = await getSignedUploadUrl(manifestKey);
  targets.push({
    name: "incident.json",
    type: "manifest",
    objectKey: manifestKey,
    uploadUrl: manifestUrl,
  });

  // Media upload targets
  for (const item of media) {
    const objectKey = `${incidentId}/media/${item.name}.enc`;
    const uploadUrl = await getSignedUploadUrl(objectKey);
    targets.push({
      name: item.name,
      type: "media",
      objectKey,
      uploadUrl,
    });
  }

  return targets;
}

async function getSignedUploadUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(INCIDENTS_BUCKET)
    .createSignedUploadUrl(path);

  if (error || !data) {
    throw new Error(error?.message ?? "Failed to create upload URL.");
  }

  return data.signedUrl;
}
