import { Router } from "express";
import { z } from "zod";

export const alertsRouter = Router();

const alertSchema = z.object({
  radiusMiles: z.number().min(1).max(50),
  intersection: z.string().min(1),
  latitude: z.number(),
  longitude: z.number(),
  createdAt: z.string().min(1),
});

alertsRouter.post("/", (req, res, next) => {
  try {
    const payload = alertSchema.parse(req.body);
    // TODO: integrate push notifications to subscribers.
    console.log("Beacon alert queued", payload);
    res.json({ status: "queued" });
  } catch (err) {
    next(err);
  }
});
