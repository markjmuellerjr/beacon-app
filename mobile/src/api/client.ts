import Constants from "expo-constants";
import {
  clearSessionToken,
  getOrCreateDeviceId,
  getSessionIssuedAt,
  getSessionToken,
  isSessionStale,
  setSessionToken,
} from "../lib/storage/secureStore";

const DEFAULT_BASE_URL = "https://api.beacon.example";
const apiBaseUrl =
  process.env.EXPO_PUBLIC_API_BASE_URL ??
  Constants.expoConfig?.extra?.apiBaseUrl ??
  DEFAULT_BASE_URL;

function assertHttps(url: string) {
  if (url.startsWith("https://")) return;
  if (__DEV__ && url.startsWith("http://")) return;
  throw new Error("Insecure transport blocked: HTTPS is required.");
}

assertHttps(apiBaseUrl);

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

export async function createIncident(
  payload: PublicIncidentPayload,
  deviceId: string
): Promise<CreateIncidentResponse> {
  const headers = await getAuthHeaders(deviceId);
  const response = await fetchJson(`${apiBaseUrl}/incidents`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: JSON.stringify(payload),
  });
  return response as CreateIncidentResponse;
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
  const headers = await getAuthHeaders(deviceId);
  const response = await fetchJson(
    `${apiBaseUrl}/incidents/${incidentId}/complete`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...headers,
      },
      body: JSON.stringify(payload),
    }
  );
  return response;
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

  const response = await fetchJson(
    `${apiBaseUrl}/incidents?${query.toString()}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    },
    { idempotent: true }
  );
  return response;
}

export async function uploadToSignedUrl(
  uploadUrl: string,
  data: Uint8Array,
  contentType = "application/octet-stream"
) {
  assertHttps(uploadUrl);
  const response = await fetchWithRetry(
    uploadUrl,
    {
      method: "PUT",
      headers: {
        "Content-Type": contentType,
      },
      body: data.buffer,
    },
    { timeoutMs: 20000, retries: 1, idempotent: true }
  );
  if (!response.ok) {
    throw new Error(`Upload failed: ${response.status}`);
  }
}

export async function sendBeaconAlert(
  payload: {
    radiusMiles: number;
    intersection: string;
    publicLat: number;
    publicLng: number;
    cellId: string;
    createdAt: string;
  },
  deviceId: string
) {
  const headers = await getAuthHeaders(deviceId);
  const response = await fetchJson(`${apiBaseUrl}/alerts`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: JSON.stringify(payload),
  });
  return response;
}

type FetchOptions = {
  timeoutMs?: number;
  retries?: number;
  idempotent?: boolean;
};

const DEFAULT_TIMEOUT_MS = 15000;
const RETRY_STATUS = new Set([502, 503, 504]);

async function fetchWithRetry(
  url: string,
  options: RequestInit,
  config: FetchOptions = {}
) {
  const retries = config.retries ?? 0;
  const timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const idempotent = config.idempotent ?? false;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const response = await fetchWithTimeout(url, options, timeoutMs);
      if (
        attempt < retries &&
        idempotent &&
        RETRY_STATUS.has(response.status)
      ) {
        await backoff(attempt);
        continue;
      }
      return response;
    } catch (err) {
      if (attempt >= retries || !idempotent) {
        throw err;
      }
      await backoff(attempt);
    }
  }

  throw new Error("Request failed after retries.");
}

async function fetchJson(
  url: string,
  options: RequestInit,
  config: FetchOptions = {}
) {
  const response = await fetchWithRetry(url, options, config);
  if (!response.ok) {
    if (response.status === 401) {
      await clearSessionToken();
    }
    throw new Error(`Request failed: ${response.status}`);
  }
  return response.json();
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs: number
) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeoutId);
  }
}

async function backoff(attempt: number) {
  const base = 400;
  const jitter = Math.random() * 200;
  const delay = base * Math.pow(2, attempt) + jitter;
  return new Promise((resolve) => setTimeout(resolve, delay));
}

async function getAuthHeaders(deviceId?: string) {
  const resolvedDeviceId = deviceId ?? (await getOrCreateDeviceId());
  const token = await ensureSessionToken(resolvedDeviceId);
  return {
    "X-Device-Id": resolvedDeviceId,
    Authorization: `Bearer ${token}`,
  };
}

async function ensureSessionToken(deviceId: string) {
  const existing = await getSessionToken();
  const issuedAt = await getSessionIssuedAt();
  if (existing && !isSessionStale(issuedAt)) {
    return existing;
  }
  const response = await fetchJson(
    `${apiBaseUrl}/session`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Device-Id": deviceId,
      },
    },
    { idempotent: false, retries: 0 }
  );
  const token = response?.token as string | undefined;
  if (!token) {
    throw new Error("Session initialization failed.");
  }
  await setSessionToken(token);
  return token;
}
