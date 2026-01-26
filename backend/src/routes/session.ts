import { Router } from "express";
import { issueSessionToken, getSessionTtlSeconds } from "../lib/auth.js";

export const sessionRouter = Router();

sessionRouter.post("/", (req, res) => {
  const deviceId = req.header("X-Device-Id");
  if (!deviceId) {
    res.status(400).json({ error: "Missing device id" });
    return;
  }
  const token = issueSessionToken(deviceId);
  res.json({ token, expiresInSeconds: getSessionTtlSeconds() });
});
