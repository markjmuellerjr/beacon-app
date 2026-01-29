import { supabase } from "../lib/supabase";

// Storage bucket for encrypted incident data
const INCIDENTS_BUCKET = "incidents";

type PublicMediaItem = {
  url: string;
  type: "photo" | "video";
  thumbnailUrl?: string;
  mimeType?: string;
};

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
  publicMedia?: PublicMediaItem[];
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
      public_media: payload.publicMedia ?? [],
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
  // Insert private bundle record (using insert instead of upsert because
  // upsert requires SELECT permission which anon doesn't have on this table)
  const { error: bundleError } = await supabase.from("private_bundles").insert({
    incident_id: incidentId,
    manifest_object_key: payload.manifestObjectKey,
    manifest_nonce: payload.manifestNonceB64,
    manifest_sha256: payload.manifestSha256,
    media: payload.media,
  });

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
    .select("id, created_at, category, summary, public_lat, public_lng, cell_id, public_media")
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

export type UploadProgressCallback = (progress: {
  loaded: number;
  total: number;
  percentage: number;
}) => void;

/**
 * Upload encrypted data to Supabase Storage using a signed URL
 * Supports progress tracking via XMLHttpRequest
 */
export async function uploadToSignedUrl(
  uploadUrl: string,
  data: Uint8Array,
  contentType = "application/octet-stream",
  onProgress?: UploadProgressCallback
): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    
    xhr.upload.addEventListener("progress", (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress({
          loaded: event.loaded,
          total: event.total,
          percentage: Math.round((event.loaded / event.total) * 100),
        });
      }
    });

    xhr.addEventListener("load", () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        reject(new Error(`Upload failed: ${xhr.status}`));
      }
    });

    xhr.addEventListener("error", () => {
      reject(new Error("Network error during upload"));
    });

    xhr.addEventListener("abort", () => {
      reject(new Error("Upload aborted"));
    });

    xhr.open("PUT", uploadUrl);
    xhr.setRequestHeader("Content-Type", contentType);
    xhr.send(data.buffer);
  });
}

/**
 * Send a beacon alert - persists to database for 24 hours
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
  const { data, error } = await supabase
    .from("beacon_alerts")
    .insert({
      intersection: payload.intersection,
      public_lat: payload.publicLat,
      public_lng: payload.publicLng,
      cell_id: payload.cellId,
      radius_miles: payload.radiusMiles,
    })
    .select("id, created_at, expires_at")
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return { status: "sent", beaconId: data?.id };
}

/**
 * Fetch active beacon alerts (not expired)
 */
export async function fetchBeaconAlerts(params?: {
  cellIds?: string[];
  limit?: number;
}) {
  const limit = Math.min(params?.limit ?? 50, 100);

  let query = supabase
    .from("beacon_alerts")
    .select("id, created_at, expires_at, intersection, public_lat, public_lng, cell_id, radius_miles")
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(limit);

  if (params?.cellIds?.length) {
    query = query.in("cell_id", params.cellIds);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(error.message);
  }

  return { beacons: data ?? [] };
}

/**
 * Upload public media (unencrypted) to storage and return public URL
 * Uses Supabase SDK uploadToSignedUrl for proper signed upload handling
 */
export async function uploadPublicMedia(
  incidentId: string,
  media: {
    uri: string;
    type: "photo" | "video";
    filename: string;
    mimeType?: string;
  },
  onProgress?: UploadProgressCallback
): Promise<{ url: string; type: "photo" | "video" }> {
  // Normalize video filenames to .mp4 extension - Supabase infers MIME type from extension
  // and doesn't support video/quicktime (.mov)
  const normalizedFilename = media.type === "video" 
    ? media.filename.replace(/\.(mov|MOV|quicktime)$/i, ".mp4")
    : media.filename;
  const path = `public/${incidentId}/${normalizedFilename}`;
  // Normalize MIME types - Supabase doesn't support video/quicktime (.mov), use video/mp4 for all videos
  const contentType = media.type === "video" 
    ? "video/mp4" 
    : (media.mimeType ?? "image/jpeg");
  
  // Fetch the file from the local URI
  const response = await fetch(media.uri);
  const arrayBuffer = await response.arrayBuffer();

  // Get a signed upload URL for the public media
  const { data: signedData, error: signedError } = await supabase.storage
    .from(INCIDENTS_BUCKET)
    .createSignedUploadUrl(path);

  if (signedError || !signedData) {
    throw new Error(signedError?.message ?? "Failed to create upload URL for public media.");
  }

  // Upload using Supabase SDK's uploadToSignedUrl method
  const { error: uploadError } = await supabase.storage
    .from(INCIDENTS_BUCKET)
    .uploadToSignedUrl(path, signedData.token, arrayBuffer, {
      contentType,
      upsert: true,
    });

  if (uploadError) {
    throw new Error(`Public media upload failed: ${uploadError.message}`);
  }

  // Report completion for progress tracking
  if (onProgress) {
    onProgress({ loaded: 1, total: 1, percentage: 100 });
  }

  // Get the public URL
  const { data } = supabase.storage
    .from(INCIDENTS_BUCKET)
    .getPublicUrl(path);

  return { url: data.publicUrl, type: media.type };
}

/**
 * Update incident with public media URLs
 */
export async function updateIncidentPublicMedia(
  incidentId: string,
  publicMedia: Array<{ url: string; type: "photo" | "video"; thumbnailUrl?: string }>
) {
  console.log("[updateIncidentPublicMedia] Updating incident:", incidentId, "with media:", JSON.stringify(publicMedia));
  
  const { data, error, count } = await supabase
    .from("public_incidents")
    .update({ public_media: publicMedia })
    .eq("id", incidentId)
    .select("id, public_media");

  if (error) {
    console.error("[updateIncidentPublicMedia] Error:", error);
    throw new Error(error.message);
  }

  console.log("[updateIncidentPublicMedia] Update result:", JSON.stringify(data), "count:", count);
  
  if (!data || data.length === 0) {
    console.warn("[updateIncidentPublicMedia] No rows updated - incident may not exist or be inactive");
  }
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
