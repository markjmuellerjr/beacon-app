import type { Request, Response, NextFunction } from "express";
import { verifySessionToken } from "./auth.js";

export function requireSession(req: Request, res: Response, next: NextFunction) {
  const deviceId = req.header("X-Device-Id");
  if (!deviceId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const authHeader = req.header("Authorization") ?? "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice("Bearer ".length)
    : null;
  if (!token) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  try {
    verifySessionToken(token, deviceId);
    next();
  } catch {
    res.status(401).json({ error: "Unauthorized" });
  }
}
