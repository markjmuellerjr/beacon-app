import { Router } from "express";
import { z } from "zod";
import { db } from "../db.js";
import { computeAbuseScore } from "../lib/abuseScore.js";
import { requireSession } from "../lib/requireSession.js";

export const incidentsRouter = Router();

const MAX_MEDIA_ITEMS = 4;
const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
const MAX_VIDEO_BYTES = 25 * 1024 * 1024;
const SAFE_NAME = /^[a-zA-Z0-9._-]+$/;
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "video/mp4",
  "video/quicktime",
]);

const mediaSchema = z
  .object({
    name: z.string().min(1).regex(SAFE_NAME),
    type: z.enum(["photo", "video"]),
    mimeType: z.string().min(1),
    byteSize: z.number().int().positive(),
  })
  .refine((item) => ALLOWED_MIME_TYPES.has(item.mimeType), {
    message: "Unsupported media type",
  })
  .refine(
    (item) =>
      item.type === "photo"
        ? item.byteSize <= MAX_PHOTO_BYTES
        : item.byteSize <= MAX_VIDEO_BYTES,
    { message: "Media size exceeds limit" }
  );

const createIncidentSchema = z.object({
  category: z.string().min(1).max(120),
  summary: z.string().min(1).max(160),
  publicLat: z.number(),
  publicLng: z.number(),
  cellId: z.string().min(1),
  gridSizeM: z.number().int().min(100),
  honeypot: z.string().optional(),
  media: z.array(mediaSchema).min(1).max(MAX_MEDIA_ITEMS),
});

const completeIncidentSchema = z.object({
  manifestObjectKey: z.string().min(1),
  manifestNonceB64: z.string().min(1),
  manifestSha256: z.string().min(1),
  manifest: z.record(z.unknown()),
  media: z.array(
    z.object({
      name: z.string().min(1).regex(SAFE_NAME),
      type: z.string().min(1),
      objectKey: z.string().min(1),
      nonceB64: z.string().min(1),
      plaintextSha256: z.string().min(1),
      ciphertextSha256: z.string().min(1),
    })
  ),
  keyEnvelopes: z
    .array(
      z.object({
        partnerId: z.string().min(1),
        wrappedKeyB64: z.string().min(1),
      })
    )
    .optional(),
});

function buildUploadTargets(
  incidentId: string,
  media: Array<{ name: string }>
) {
  const storageBase =
    process.env.STORAGE_UPLOAD_BASE ?? "https://storage.example/upload";
  if (process.env.NODE_ENV === "production" && !storageBase.startsWith("https://")) {
    throw new Error("STORAGE_UPLOAD_BASE must be https in production.");
  }

  const manifestKey = `incidents/${incidentId}/incident.json.enc`;

  const targets = [
    {
      name: "incident.json",
      type: "manifest" as const,
      objectKey: manifestKey,
      uploadUrl: `${storageBase}/${manifestKey}`,
    },
    ...media.map((item) => {
      const objectKey = `incidents/${incidentId}/media/${item.name}.enc`;
      return {
        name: item.name,
        type: "media" as const,
        objectKey,
        uploadUrl: `${storageBase}/${objectKey}`,
      };
    }),
  ];

  return targets;
}

incidentsRouter.post("/", requireSession, async (req, res, next) => {
  try {
    const parsed = createIncidentSchema.parse(req.body);
    if (parsed.honeypot) {
      res.status(202).json({ incidentId: "00000000-0000-0000-0000-000000000000", uploadTargets: [] });
      return;
    }
    const abuseScore = computeAbuseScore({
      summary: parsed.summary,
      mediaCount: parsed.media.length,
    });

    const { data: incident, error: insertError } = await db
      .from("public_incidents")
      .insert({
        category: parsed.category,
        summary: parsed.summary,
        public_lat: parsed.publicLat,
        public_lng: parsed.publicLng,
        cell_id: parsed.cellId,
        grid_size_m: parsed.gridSizeM,
        status: "active",
        abuse_score: abuseScore,
      })
      .select("id")
      .single();

    if (insertError || !incident) {
      throw insertError ?? new Error("Failed to create incident.");
    }

    const incidentId = incident.id as string;
    const uploadTargets = buildUploadTargets(incidentId, parsed.media);

    res.status(201).json({ incidentId, uploadTargets });
  } catch (err) {
    next(err);
  }
});

incidentsRouter.post("/:id/complete", requireSession, async (req, res, next) => {
  try {
    const incidentId = req.params.id;
    const parsed = completeIncidentSchema.parse(req.body);

    const { error: bundleError } = await db.from("private_bundles").upsert(
      {
        incident_id: incidentId,
        manifest_object_key: parsed.manifestObjectKey,
        manifest_nonce: parsed.manifestNonceB64,
        manifest_sha256: parsed.manifestSha256,
        media: parsed.media,
      },
      { onConflict: "incident_id" }
    );
    if (bundleError) {
      throw bundleError;
    }

    if (parsed.keyEnvelopes?.length) {
      const rows = parsed.keyEnvelopes.map((item) => ({
        incident_id: incidentId,
        partner_id: item.partnerId,
        wrapped_key: item.wrappedKeyB64,
      }));
      const { error: envelopeError } = await db.from("key_envelopes").insert(rows);
      if (envelopeError) {
        throw envelopeError;
      }
    }

    res.json({ status: "ok" });
  } catch (err) {
    next(err);
  }
});

incidentsRouter.get("/", async (req, res, next) => {
  try {
    const querySchema = z.object({
      id: z.string().optional(),
      cellIds: z.string().optional(),
      category: z.string().optional(),
      since: z.string().optional(),
      limit: z.string().optional(),
    });
    const parsedQuery = querySchema.parse(req.query);
    const { id, cellIds, category, since, limit = "100" } = parsedQuery;

    const safeLimit = Math.min(Number(limit) || 100, 200);

    let query = db
      .from("public_incidents")
      .select(
        "id, created_at, category, summary, public_lat, public_lng, cell_id, grid_size_m"
      )
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(safeLimit);

    if (id) {
      query = query.eq("id", id);
    }
    if (cellIds) {
      query = query.in("cell_id", cellIds.split(","));
    }
    if (category) {
      query = query.eq("category", category);
    }
    if (since) {
      query = query.gte("created_at", since);
    }

    const { data: incidents, error: listError } = await query;
    if (listError) {
      throw listError;
    }
    res.set(
      "Cache-Control",
      "public, max-age=30, stale-while-revalidate=60"
    );
    res.json({ incidents: incidents ?? [] });
  } catch (err) {
    next(err);
  }
});
