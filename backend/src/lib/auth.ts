import crypto from "crypto";
import jwt from "jsonwebtoken";

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;
const SESSION_AUDIENCE = "beacon-mobile";
const SESSION_ISSUER = "beacon-backend";

function getSessionSecret() {
  const secret = process.env.SESSION_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV !== "production") {
    return "dev-session-secret";
  }
  throw new Error("SESSION_SECRET is required in production.");
}

export function issueSessionToken(deviceId: string) {
  const secret = getSessionSecret();
  const deviceHash = hashDeviceId(deviceId, secret);
  return jwt.sign(
    {
      did: deviceHash,
    },
    secret,
    {
      expiresIn: SESSION_TTL_SECONDS,
      issuer: SESSION_ISSUER,
      audience: SESSION_AUDIENCE,
      subject: deviceHash,
      jwtid: crypto.randomUUID(),
    }
  );
}

export function verifySessionToken(token: string, deviceId: string) {
  const secret = getSessionSecret();
  const deviceHash = hashDeviceId(deviceId, secret);
  const payload = jwt.verify(token, secret, {
    issuer: SESSION_ISSUER,
    audience: SESSION_AUDIENCE,
  }) as jwt.JwtPayload;
  if (payload.did !== deviceHash) {
    throw new Error("Session device mismatch.");
  }
  return payload;
}

export function getSessionTtlSeconds() {
  return SESSION_TTL_SECONDS;
}

function hashDeviceId(deviceId: string, secret: string) {
  return crypto.createHmac("sha256", secret).update(deviceId).digest("hex");
}
