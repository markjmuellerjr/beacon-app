import { Router } from "express";
import { z } from "zod";
import crypto from "crypto";
import { db } from "../db.js";
import {
  requirePressApiKey,
  generatePressApiKey,
  type PressAuthContext,
} from "../lib/requirePressApiKey.js";
import {
  pressRateLimiter,
  pressDownloadRateLimiter,
} from "../lib/pressRateLimit.js";

export const pressRouter = Router();

// =============================================================================
// TYPES
// =============================================================================

interface PressIncident {
  id: string;
  created_at: string;
  category: string;
  summary: string;
  // Normalized location (reduced precision for privacy)
  location: {
    lat: number;
    lng: number;
    region_id: string;
    precision_km: number;
  };
  media: {
    count: number;
    types: string[];
    downloadable: boolean;
  };
}

interface MediaItem {
  id: string;
  name: string;
  type: "photo" | "video";
  mime_type: string;
}

// =============================================================================
// MIDDLEWARE
// =============================================================================

// Apply API key validation to all routes
pressRouter.use(requirePressApiKey());

// Apply tier-based rate limiting
pressRouter.use(pressRateLimiter);

// =============================================================================
// USAGE TRACKING HELPER
// =============================================================================

async function trackUsage(
  auth: PressAuthContext,
  endpoint: string,
  method: string,
  statusCode: number,
  isDownload: boolean,
  incidentId?: string
) {
  try {
    // Log usage
    await db.from("press_api_usage").insert({
      organization_id: auth.organizationId,
      api_key_id: auth.apiKeyId,
      endpoint,
      method,
      status_code: statusCode,
      is_download: isDownload,
      incident_id: incidentId,
      request_metadata: {
        tier: auth.tier,
        timestamp: new Date().toISOString(),
      },
    });

    // Increment counters
    await db.rpc("increment_api_usage", {
      org_id: auth.organizationId,
      is_download: isDownload,
    });
  } catch (err) {
    // Don't fail requests if usage tracking fails
    console.error("Failed to track usage:", err);
  }
}

// =============================================================================
// HELPER: Normalize incident for press consumption
// =============================================================================

function normalizeIncidentForPress(
  incident: {
    id: string;
    created_at: string;
    category: string;
    summary: string;
    public_lat: number;
    public_lng: number;
    cell_id: string;
    grid_size_m: number;
  },
  mediaCount: number,
  mediaTypes: string[],
  canDownload: boolean
): PressIncident {
  // Normalize location to ~1km precision for privacy
  // Round to 2 decimal places (~1.1km at equator)
  const normalizedLat = Math.round(incident.public_lat * 100) / 100;
  const normalizedLng = Math.round(incident.public_lng * 100) / 100;

  // Create region identifier (useful for grouping by area)
  const regionId = `region:${Math.round(normalizedLat * 10) / 10}:${Math.round(normalizedLng * 10) / 10}`;

  return {
    id: incident.id,
    created_at: incident.created_at,
    category: incident.category,
    summary: incident.summary,
    location: {
      lat: normalizedLat,
      lng: normalizedLng,
      region_id: regionId,
      precision_km: 1.1,
    },
    media: {
      count: mediaCount,
      types: mediaTypes,
      downloadable: canDownload && mediaCount > 0,
    },
  };
}

// =============================================================================
// ROUTES
// =============================================================================

/**
 * GET /press/incidents
 * List incidents with normalized data for press consumption.
 * Supports filtering by category, date range, and region.
 */
pressRouter.get("/incidents", async (req, res, next) => {
  try {
    const querySchema = z.object({
      category: z.string().optional(),
      since: z.string().datetime().optional(),
      until: z.string().datetime().optional(),
      region_lat: z.string().optional(),
      region_lng: z.string().optional(),
      limit: z.string().optional(),
      offset: z.string().optional(),
    });

    const parsed = querySchema.parse(req.query);
    const limit = Math.min(parseInt(parsed.limit ?? "50", 10) || 50, 100);
    const offset = parseInt(parsed.offset ?? "0", 10) || 0;

    // Build query
    let query = db
      .from("public_incidents")
      .select(
        `
        id,
        created_at,
        category,
        summary,
        public_lat,
        public_lng,
        cell_id,
        grid_size_m,
        private_bundles (
          media
        )
      `
      )
      .eq("status", "active")
      .lt("abuse_score", 50) // Filter potentially abusive content
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    // Apply filters
    if (parsed.category) {
      query = query.eq("category", parsed.category);
    }
    if (parsed.since) {
      query = query.gte("created_at", parsed.since);
    }
    if (parsed.until) {
      query = query.lte("created_at", parsed.until);
    }
    if (parsed.region_lat && parsed.region_lng) {
      // Filter by approximate region (±0.1 degrees ≈ 11km)
      const lat = parseFloat(parsed.region_lat);
      const lng = parseFloat(parsed.region_lng);
      query = query
        .gte("public_lat", lat - 0.1)
        .lte("public_lat", lat + 0.1)
        .gte("public_lng", lng - 0.1)
        .lte("public_lng", lng + 0.1);
    }

    const { data: incidents, error: listError } = await query;

    if (listError) {
      throw listError;
    }

    const canDownload =
      req.pressAuth!.tier !== "trial" &&
      req.pressAuth!.billingStatus === "active";

    // Normalize incidents for press consumption
    const normalizedIncidents = (incidents ?? []).map((incident) => {
      const bundle = (incident as { private_bundles?: { media?: unknown[] }[] })
        .private_bundles?.[0];
      const media = (bundle?.media ?? []) as Array<{ type: string }>;
      const mediaTypes = [...new Set(media.map((m) => m.type))];

      return normalizeIncidentForPress(
        incident as {
          id: string;
          created_at: string;
          category: string;
          summary: string;
          public_lat: number;
          public_lng: number;
          cell_id: string;
          grid_size_m: number;
        },
        media.length,
        mediaTypes,
        canDownload
      );
    });

    // Track usage
    await trackUsage(
      req.pressAuth!,
      "/press/incidents",
      "GET",
      200,
      false
    );

    // Response with pagination metadata
    res.set("Cache-Control", "public, max-age=60, stale-while-revalidate=120");
    res.json({
      incidents: normalizedIncidents,
      pagination: {
        limit,
        offset,
        returned: normalizedIncidents.length,
        has_more: normalizedIncidents.length === limit,
      },
      quotas: {
        api_calls: {
          used: req.pressAuth!.quotas.currentApiCalls + 1,
          limit: req.pressAuth!.quotas.monthlyApiCalls,
        },
        downloads: {
          used: req.pressAuth!.quotas.currentDownloads,
          limit: req.pressAuth!.quotas.monthlyDownloads,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /press/incidents/:id
 * Get a single incident with full details.
 */
pressRouter.get("/incidents/:id", async (req, res, next) => {
  try {
    const incidentId = req.params.id;

    // Validate UUID format
    const uuidSchema = z.string().uuid();
    uuidSchema.parse(incidentId);

    const { data: incident, error: fetchError } = await db
      .from("public_incidents")
      .select(
        `
        id,
        created_at,
        category,
        summary,
        public_lat,
        public_lng,
        cell_id,
        grid_size_m,
        private_bundles (
          media
        )
      `
      )
      .eq("id", incidentId)
      .eq("status", "active")
      .lt("abuse_score", 50)
      .single();

    if (fetchError || !incident) {
      res.status(404).json({
        error: "Not Found",
        message: "Incident not found or not accessible",
      });
      return;
    }

    const canDownload =
      req.pressAuth!.tier !== "trial" &&
      req.pressAuth!.billingStatus === "active";

    const bundle = (incident as { private_bundles?: { media?: unknown[] }[] })
      .private_bundles?.[0];
    const media = (bundle?.media ?? []) as Array<{ type: string }>;
    const mediaTypes = [...new Set(media.map((m) => m.type))];

    const normalizedIncident = normalizeIncidentForPress(
      incident as {
        id: string;
        created_at: string;
        category: string;
        summary: string;
        public_lat: number;
        public_lng: number;
        cell_id: string;
        grid_size_m: number;
      },
      media.length,
      mediaTypes,
      canDownload
    );

    // Track usage
    await trackUsage(
      req.pressAuth!,
      `/press/incidents/${incidentId}`,
      "GET",
      200,
      false,
      incidentId
    );

    res.set("Cache-Control", "public, max-age=60, stale-while-revalidate=120");
    res.json({
      incident: normalizedIncident,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /press/incidents/:id/media
 * List available media for an incident.
 * Returns metadata only; use /download endpoint to get actual files.
 */
pressRouter.get("/incidents/:id/media", async (req, res, next) => {
  try {
    const incidentId = req.params.id;

    // Validate UUID format
    const uuidSchema = z.string().uuid();
    uuidSchema.parse(incidentId);

    // Check incident exists and is accessible
    const { data: incident, error: incidentError } = await db
      .from("public_incidents")
      .select("id, status, abuse_score")
      .eq("id", incidentId)
      .single();

    if (incidentError || !incident) {
      res.status(404).json({
        error: "Not Found",
        message: "Incident not found",
      });
      return;
    }

    if (incident.status !== "active" || incident.abuse_score >= 50) {
      res.status(404).json({
        error: "Not Found",
        message: "Incident not accessible",
      });
      return;
    }

    // Get media bundle
    const { data: bundle, error: bundleError } = await db
      .from("private_bundles")
      .select("media")
      .eq("incident_id", incidentId)
      .single();

    if (bundleError || !bundle) {
      res.json({
        media: [],
        message: "No media available for this incident",
      });
      return;
    }

    const mediaItems = (bundle.media ?? []) as Array<{
      name: string;
      type: string;
      objectKey?: string;
    }>;

    const canDownload =
      req.pressAuth!.tier !== "trial" &&
      req.pressAuth!.billingStatus === "active";

    // Return sanitized media list (no encryption keys or internal paths)
    const sanitizedMedia: MediaItem[] = mediaItems.map((item, index) => ({
      id: crypto
        .createHash("sha256")
        .update(`${incidentId}:${item.name}`)
        .digest("hex")
        .slice(0, 16),
      name: `media_${index + 1}.${getExtension(item.name)}`,
      type: item.type as "photo" | "video",
      mime_type: getMimeType(item.name, item.type),
    }));

    // Track usage
    await trackUsage(
      req.pressAuth!,
      `/press/incidents/${incidentId}/media`,
      "GET",
      200,
      false,
      incidentId
    );

    res.json({
      incident_id: incidentId,
      media: sanitizedMedia,
      downloadable: canDownload,
      download_requires: canDownload
        ? null
        : "Paid subscription required for media downloads",
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /press/incidents/:id/media/:mediaId/download
 * Request a download URL for a specific media item.
 * Payment-gated: requires paid subscription.
 */
pressRouter.post(
  "/incidents/:id/media/:mediaId/download",
  requirePressApiKey({ requireDownloadPermission: true }),
  pressDownloadRateLimiter,
  async (req, res, next) => {
    try {
      const incidentId = req.params.id;
      const mediaId = req.params.mediaId;

      // Validate UUIDs
      const uuidSchema = z.string().uuid();
      uuidSchema.parse(incidentId);

      // Check incident exists and is accessible
      const { data: incident, error: incidentError } = await db
        .from("public_incidents")
        .select("id, status, abuse_score")
        .eq("id", incidentId)
        .single();

      if (incidentError || !incident) {
        res.status(404).json({
          error: "Not Found",
          message: "Incident not found",
        });
        return;
      }

      if (incident.status !== "active" || incident.abuse_score >= 50) {
        res.status(404).json({
          error: "Not Found",
          message: "Incident not accessible",
        });
        return;
      }

      // Get media bundle
      const { data: bundle, error: bundleError } = await db
        .from("private_bundles")
        .select("media")
        .eq("incident_id", incidentId)
        .single();

      if (bundleError || !bundle) {
        res.status(404).json({
          error: "Not Found",
          message: "No media available for this incident",
        });
        return;
      }

      const mediaItems = (bundle.media ?? []) as Array<{
        name: string;
        type: string;
        objectKey: string;
      }>;

      // Find the requested media by ID
      const targetMedia = mediaItems.find((item) => {
        const itemId = crypto
          .createHash("sha256")
          .update(`${incidentId}:${item.name}`)
          .digest("hex")
          .slice(0, 16);
        return itemId === mediaId;
      });

      if (!targetMedia) {
        res.status(404).json({
          error: "Not Found",
          message: "Media item not found",
        });
        return;
      }

      // Generate signed download URL
      // Note: In production, this would call your storage service (S3, GCS, etc.)
      // to generate a time-limited signed URL
      const downloadUrlTtlMinutes = 15;
      const expiresAt = new Date(
        Date.now() + downloadUrlTtlMinutes * 60 * 1000
      );

      // Record access grant
      await db.from("press_media_access").upsert(
        {
          organization_id: req.pressAuth!.organizationId,
          incident_id: incidentId,
          media_name: targetMedia.name,
          access_granted_at: new Date().toISOString(),
          url_expires_at: expiresAt.toISOString(),
        },
        {
          onConflict: "organization_id,incident_id,media_name",
        }
      );

      // Generate signed URL
      // In production, replace with actual storage signed URL generation
      const storageBase =
        process.env.STORAGE_DOWNLOAD_BASE ?? "https://storage.example/download";
      const signature = generateDownloadSignature(
        incidentId,
        targetMedia.name,
        req.pressAuth!.organizationId,
        expiresAt
      );

      const downloadUrl = new URL(
        `${storageBase}/${targetMedia.objectKey}`
      );
      downloadUrl.searchParams.set("sig", signature);
      downloadUrl.searchParams.set("expires", expiresAt.toISOString());
      downloadUrl.searchParams.set("org", req.pressAuth!.organizationId);

      // Track usage as download
      await trackUsage(
        req.pressAuth!,
        `/press/incidents/${incidentId}/media/${mediaId}/download`,
        "POST",
        200,
        true,
        incidentId
      );

      res.json({
        download_url: downloadUrl.toString(),
        expires_at: expiresAt.toISOString(),
        ttl_minutes: downloadUrlTtlMinutes,
        media: {
          id: mediaId,
          type: targetMedia.type,
          mime_type: getMimeType(targetMedia.name, targetMedia.type),
        },
        quotas: {
          downloads: {
            used: req.pressAuth!.quotas.currentDownloads + 1,
            limit: req.pressAuth!.quotas.monthlyDownloads,
          },
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /press/categories
 * List available incident categories for filtering.
 */
pressRouter.get("/categories", async (req, res, next) => {
  try {
    const { data: categories, error } = await db
      .from("public_incidents")
      .select("category")
      .eq("status", "active")
      .lt("abuse_score", 50);

    if (error) {
      throw error;
    }

    // Get unique categories with counts
    const categoryCounts = (categories ?? []).reduce(
      (acc: Record<string, number>, row: { category: string }) => {
        acc[row.category] = (acc[row.category] || 0) + 1;
        return acc;
      },
      {}
    );

    const sortedCategories = Object.entries(categoryCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => (b.count as number) - (a.count as number));

    // Track usage
    await trackUsage(
      req.pressAuth!,
      "/press/categories",
      "GET",
      200,
      false
    );

    res.set("Cache-Control", "public, max-age=300, stale-while-revalidate=600");
    res.json({
      categories: sortedCategories,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /press/account
 * Get current organization account info and usage.
 */
pressRouter.get("/account", async (req, res, next) => {
  try {
    const auth = req.pressAuth!;

    res.json({
      organization: {
        id: auth.organizationId,
        name: auth.organizationName,
        tier: auth.tier,
        billing_status: auth.billingStatus,
      },
      api_key: {
        id: auth.apiKeyId,
        permissions: auth.permissions,
      },
      quotas: {
        api_calls: {
          used: auth.quotas.currentApiCalls,
          limit: auth.quotas.monthlyApiCalls,
          remaining: auth.quotas.monthlyApiCalls - auth.quotas.currentApiCalls,
        },
        downloads: {
          used: auth.quotas.currentDownloads,
          limit: auth.quotas.monthlyDownloads,
          remaining: auth.quotas.monthlyDownloads - auth.quotas.currentDownloads,
        },
      },
      tier_limits: {
        trial: { api_calls: 1000, downloads: 0, rate_limit_per_min: 10 },
        basic: { api_calls: 10000, downloads: 100, rate_limit_per_min: 60 },
        professional: {
          api_calls: 100000,
          downloads: 1000,
          rate_limit_per_min: 200,
        },
        enterprise: {
          api_calls: "unlimited",
          downloads: 10000,
          rate_limit_per_min: 1000,
        },
      },
      upgrade_url:
        auth.tier !== "enterprise"
          ? "https://beacon.app/press/upgrade"
          : undefined,
    });
  } catch (err) {
    next(err);
  }
});

// =============================================================================
// ADMIN ROUTES (for generating API keys - would be protected in production)
// =============================================================================

/**
 * POST /press/admin/organizations
 * Create a new press organization (admin only in production).
 */
pressRouter.post("/admin/organizations", async (req, res, next) => {
  try {
    // In production, this would require admin authentication
    if (process.env.NODE_ENV === "production") {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const bodySchema = z.object({
      name: z.string().min(1).max(200),
      contact_email: z.string().email(),
      website: z.string().url().optional(),
      tier: z.enum(["trial", "basic", "professional", "enterprise"]).optional(),
    });

    const parsed = bodySchema.parse(req.body);

    // Create organization
    const { data: org, error: orgError } = await db
      .from("press_organizations")
      .insert({
        name: parsed.name,
        contact_email: parsed.contact_email,
        website: parsed.website,
        tier: parsed.tier ?? "trial",
        billing_status: parsed.tier === "trial" ? "active" : "active",
        monthly_download_quota: getQuotaForTier(parsed.tier ?? "trial").downloads,
        monthly_api_calls_quota: getQuotaForTier(parsed.tier ?? "trial").apiCalls,
      })
      .select("id, name, tier")
      .single();

    if (orgError || !org) {
      throw orgError ?? new Error("Failed to create organization");
    }

    // Generate API key
    const { key, hash, suffix } = generatePressApiKey(
      process.env.NODE_ENV !== "production"
    );

    const { error: keyError } = await db.from("press_api_keys").insert({
      organization_id: org.id,
      key_hash: hash,
      key_suffix: suffix,
      name: "Default Key",
      permissions: ["read_incidents", "download_media"],
    });

    if (keyError) {
      throw keyError;
    }

    res.status(201).json({
      organization: org,
      api_key: key, // Only returned once on creation!
      warning: "Save this API key securely - it cannot be retrieved again.",
    });
  } catch (err) {
    next(err);
  }
});

// =============================================================================
// HELPERS
// =============================================================================

function getExtension(filename: string): string {
  const parts = filename.split(".");
  if (parts.length > 1) {
    return parts[parts.length - 1].toLowerCase();
  }
  return "bin";
}

function getMimeType(filename: string, type: string): string {
  const ext = getExtension(filename);
  const mimeTypes: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    gif: "image/gif",
    webp: "image/webp",
    mp4: "video/mp4",
    mov: "video/quicktime",
    webm: "video/webm",
  };
  return mimeTypes[ext] ?? (type === "photo" ? "image/jpeg" : "video/mp4");
}

function getQuotaForTier(tier: string): { downloads: number; apiCalls: number } {
  const quotas: Record<string, { downloads: number; apiCalls: number }> = {
    trial: { downloads: 0, apiCalls: 1000 },
    basic: { downloads: 100, apiCalls: 10000 },
    professional: { downloads: 1000, apiCalls: 100000 },
    enterprise: { downloads: 10000, apiCalls: 1000000 },
  };
  return quotas[tier] ?? quotas.trial;
}

function generateDownloadSignature(
  incidentId: string,
  mediaName: string,
  organizationId: string,
  expiresAt: Date
): string {
  const secret = process.env.DOWNLOAD_SIGNING_SECRET ?? "dev-signing-secret";
  const payload = `${incidentId}:${mediaName}:${organizationId}:${expiresAt.getTime()}`;
  return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}
