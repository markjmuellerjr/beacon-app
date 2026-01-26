import { Router } from "express";
import { z } from "zod";
import { db } from "../db.js";
import { computeAbuseScore } from "../lib/abuseScore.js";

export const incidentsRouter = Router();

const createIncidentSchema = z.object({
  category: z.string().min(1).max(120),
  summary: z.string().min(1).max(160),
  publicLat: z.number(),
  publicLng: z.number(),
  cellId: z.string().min(1),
  gridSizeM: z.number().int().min(100),
  media: z
    .array(
      z.object({
        name: z.string().min(1),
        type: z.enum(["photo", "video"]),
      })
    )
    .default([]),
});

const completeIncidentSchema = z.object({
  manifestObjectKey: z.string().min(1),
  manifestNonceB64: z.string().min(1),
  manifestSha256: z.string().min(1),
  manifest: z.record(z.unknown()),
  media: z.array(
    z.object({
      name: z.string().min(1),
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

incidentsRouter.post("/", async (req, res, next) => {
  try {
    const parsed = createIncidentSchema.parse(req.body);
    const abuseScore = computeAbuseScore({
      summary: parsed.summary,
      mediaCount: parsed.media.length,
    });

    const result = await db.query(
      `INSERT INTO public_incidents
        (category, summary, public_lat, public_lng, cell_id, grid_size_m, status, abuse_score)
       VALUES ($1, $2, $3, $4, $5, $6, 'active', $7)
       RETURNING id`,
      [
        parsed.category,
        parsed.summary,
        parsed.publicLat,
        parsed.publicLng,
        parsed.cellId,
        parsed.gridSizeM,
        abuseScore,
      ]
    );

    const incidentId = result.rows[0]?.id as string;
    const uploadTargets = buildUploadTargets(incidentId, parsed.media);

    res.status(201).json({ incidentId, uploadTargets });
  } catch (err) {
    next(err);
  }
});

incidentsRouter.post("/:id/complete", async (req, res, next) => {
  try {
    const incidentId = req.params.id;
    const parsed = completeIncidentSchema.parse(req.body);

    await db.query(
      `INSERT INTO private_bundles
        (incident_id, manifest_object_key, manifest_nonce, manifest_sha256, media)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (incident_id) DO UPDATE SET
         manifest_object_key = EXCLUDED.manifest_object_key,
         manifest_nonce = EXCLUDED.manifest_nonce,
         manifest_sha256 = EXCLUDED.manifest_sha256,
         media = EXCLUDED.media`,
      [
        incidentId,
        parsed.manifestObjectKey,
        parsed.manifestNonceB64,
        parsed.manifestSha256,
        parsed.media,
      ]
    );

    if (parsed.keyEnvelopes?.length) {
      const values = parsed.keyEnvelopes
        .map(
          (item, index) =>
            `($1, $${index * 2 + 2}, $${index * 2 + 3})`
        )
        .join(",");
      const params = [
        incidentId,
        ...parsed.keyEnvelopes.flatMap((item) => [
          item.partnerId,
          item.wrappedKeyB64,
        ]),
      ];

      await db.query(
        `INSERT INTO key_envelopes (incident_id, partner_id, wrapped_key)
         VALUES ${values}`,
        params
      );
    }

    res.json({ status: "ok" });
  } catch (err) {
    next(err);
  }
});

incidentsRouter.get("/", async (req, res, next) => {
  try {
    const {
      id,
      cellIds,
      category,
      since,
      limit = "100",
    } = req.query as Record<string, string | undefined>;

    const clauses: string[] = ["status = 'active'"];
    const params: Array<string | string[]> = [];
    let idx = 1;

    if (id) {
      clauses.push(`id = $${idx++}`);
      params.push(id);
    }
    if (cellIds) {
      clauses.push(`cell_id = ANY($${idx++})`);
      params.push(cellIds.split(","));
    }
    if (category) {
      clauses.push(`category = $${idx++}`);
      params.push(category);
    }
    if (since) {
      clauses.push(`created_at >= $${idx++}`);
      params.push(since);
    }

    const safeLimit = Math.min(Number(limit) || 100, 200);
    clauses.push(`true`);

    const query = `
      SELECT id, created_at, category, summary, public_lat, public_lng, cell_id, grid_size_m
      FROM public_incidents
      WHERE ${clauses.join(" AND ")}
      ORDER BY created_at DESC
      LIMIT $${idx}
    `;

    const result = await db.query(query, [...params, safeLimit]);
    res.json({ incidents: result.rows });
  } catch (err) {
    next(err);
  }
});
