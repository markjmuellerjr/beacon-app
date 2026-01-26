import Constants from "expo-constants";

const apiBaseUrl =
  Constants.expoConfig?.extra?.apiBaseUrl ?? "http://localhost:4000";

type PublicIncidentPayload = {
  category: string;
  summary: string;
  publicLat: number;
  publicLng: number;
  cellId: string;
  gridSizeM: number;
  media: Array<{ name: string; type: "photo" | "video" }>;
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

export async function createIncident(
  payload: PublicIncidentPayload,
  deviceId: string
): Promise<CreateIncidentResponse> {
  const response = await fetch(`${apiBaseUrl}/incidents`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Device-Id": deviceId,
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(`Failed to create incident: ${response.status}`);
  }
  return response.json();
}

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
  deviceId: string
) {
  const response = await fetch(`${apiBaseUrl}/incidents/${incidentId}/complete`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Device-Id": deviceId,
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(`Failed to complete incident: ${response.status}`);
  }
  return response.json();
}

export async function fetchIncidents(params?: {
  id?: string;
  cellIds?: string[];
  category?: string;
  since?: string;
  limit?: number;
}) {
  const query = new URLSearchParams();
  if (params?.id) query.set("id", params.id);
  if (params?.cellIds?.length) {
    query.set("cellIds", params.cellIds.join(","));
  }
  if (params?.category) query.set("category", params.category);
  if (params?.since) query.set("since", params.since);
  if (params?.limit) query.set("limit", `${params.limit}`);

  const response = await fetch(`${apiBaseUrl}/incidents?${query.toString()}`);
  if (!response.ok) {
    throw new Error(`Failed to load incidents: ${response.status}`);
  }
  return response.json();
}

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

export async function sendBeaconAlert(
  payload: {
    radiusMiles: number;
    intersection: string;
    latitude: number;
    longitude: number;
    createdAt: string;
  },
  deviceId: string
) {
  const response = await fetch(`${apiBaseUrl}/alerts`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Device-Id": deviceId,
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(`Failed to send beacon: ${response.status}`);
  }
  return response.json();
}
