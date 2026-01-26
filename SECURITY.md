# Beacon Security Overview

Beacon is a public-by-default incident reporting app with client-side encryption
and coarse public location. This document summarizes the threat model, security
controls, and data handling required for security reviews.

## Threat model

### Assets

- User media (photos/videos)
- Location (coarse public location, exact location inside encrypted bundle)
- Push tokens (future)
- Report metadata (category, summary, timestamps)
- Anonymous session tokens
- Backend secrets (DB credentials, signing keys)
- Admin tools (future)

### Adversaries

- Malicious users submitting fake or abusive reports
- On-path network attacker
- Compromised device or stolen phone
- Abusive scrapers harvesting public data
- Rogue insider / stolen API keys
- Automated spam / bot traffic

### Abuse cases

- Location deanonymization
- Mass scraping of public incidents
- Fake reports / spam
- Replay attacks on incident creation
- Metadata leakage (EXIF/GPS, device model)
- Uploading illegal content
- Denial-of-service (rate abuse)

### Mitigations (mapping to threats)

| Threat | Mitigations |
| --- | --- |
| Location deanonymization | Coarse 400m grid with jitter before upload; exact GPS encrypted on-device; no precise GPS stored in public tables. |
| Metadata leakage | Image uploads are re-encoded on-device to strip EXIF/GPS; video metadata must be stripped in server-side transcoding pipeline (documented requirement). |
| On-path attacker | HTTPS enforced on client and server; TLS required in production; HSTS enabled at edge. |
| Replay/spam | Anonymous session tokens bound to device ID; rate limiting by device + IP; honeypot field for bot detection. |
| Scraping | Pagination limits, cache headers, rate limits. |
| Rogue insider / stolen keys | Server stores ciphertext only; private bundle keys never sent to server. |
| DoS | JSON body size limits; rate limiting; abuse score tracking. |

## Data handling

- Public incidents store only coarse location, category, summary, and timestamp.
- Exact location, full narrative, and raw media are encrypted on-device using
  XChaCha20-Poly1305 (libsodium).
- No accounts or personal identifiers are collected.

## Transport security

- Mobile API client refuses HTTP in production.
- Backend enforces HTTPS (rejects cleartext requests).
- Certificate pinning is not available in Expo managed workflow today.
  Mitigation: strict TLS, HSTS at the edge, and short-lived session tokens.

## Authentication and authorization

- Anonymous, device-bound session tokens (JWT) required for write endpoints.
- No client-side trust: backend verifies session token and device ID on each
  privileged endpoint.
- Admin endpoints are not implemented yet; future admin access requires MFA and
  audit logging.

## Logging & telemetry

- Server logs omit request bodies and sensitive headers.
- No location coordinates, media URLs, or tokens are logged.
- Debug logging is disabled in production.

## Reporting vulnerabilities

Please report security concerns to: security@beacon.example (placeholder).
