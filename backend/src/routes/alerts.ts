import { Router } from "express";
import { z } from "zod";
import { requireSession } from "../lib/requireSession.js";

export const alertsRouter = Router();

const alertSchema = z.object({
  radiusMiles: z.number().min(1).max(50),
  intersection: z.string().min(1),
  publicLat: z.number(),
  publicLng: z.number(),
  cellId: z.string().min(1),
  createdAt: z.string().min(1),
});

alertsRouter.post("/", requireSession, (req, res, next) => {
  try {
    alertSchema.parse(req.body);
    // TODO: integrate push notifications to subscribers.
    res.json({ status: "queued" });
  } catch (err) {
    next(err);
  }
});
