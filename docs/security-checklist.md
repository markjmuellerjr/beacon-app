# Security Checklist

Each control includes rationale, implementation evidence, and verification steps.

- [x] HTTPS enforced for API traffic
  - Rationale: prevent on-path interception of reports and tokens.
  - Implemented: [`mobile/src/api/client.ts`](../mobile/src/api/client.ts), [`backend/src/lib/enforceHttps.ts`](../backend/src/lib/enforceHttps.ts), [`mobile/app.json`](../mobile/app.json)
  - Verify: set `NODE_ENV=production` and send an HTTP request to the API; expect `403`. Confirm mobile client throws on non-HTTPS base URL.

- [x] Anonymous session tokens for write endpoints
  - Rationale: prevent unauthenticated abuse while preserving anonymity.
  - Implemented: [`backend/src/lib/auth.ts`](../backend/src/lib/auth.ts), [`backend/src/routes/session.ts`](../backend/src/routes/session.ts), [`backend/src/lib/requireSession.ts`](../backend/src/lib/requireSession.ts), [`mobile/src/api/client.ts`](../mobile/src/api/client.ts)
  - Verify: call `POST /session` with `X-Device-Id`, then `POST /incidents` with `Authorization: Bearer <token>`. Missing/invalid token returns `401`.

- [x] Coarse location enforced before upload
  - Rationale: prevent precise location leakage.
  - Implemented: [`mobile/src/lib/location/coarseLocation.ts`](../mobile/src/lib/location/coarseLocation.ts), [`mobile/src/screens/ReportReviewSubmitScreen.tsx`](../mobile/src/screens/ReportReviewSubmitScreen.tsx)
  - Verify: inspect the `POST /incidents` request body; it should only contain `publicLat/publicLng/cellId` with coarse precision.

- [x] EXIF/GPS stripping for photos
  - Rationale: remove sensitive metadata before encryption/upload.
  - Implemented: [`mobile/src/lib/media/sanitizeMedia.ts`](../mobile/src/lib/media/sanitizeMedia.ts)
  - Verify: capture/select a photo, then check resulting file metadata; EXIF GPS should be absent.

- [ ] Video metadata stripping (server-side transcode)
  - Rationale: videos may contain location/device metadata.
  - Implemented: Documented in [`SECURITY.md`](../SECURITY.md) and required in deployment pipeline.
  - Verify: confirm server-side transcoding removes metadata before serving.

- [x] File upload validation (type/size)
  - Rationale: reduce abuse and unsafe uploads.
  - Implemented: [`backend/src/routes/incidents.ts`](../backend/src/routes/incidents.ts), [`mobile/src/lib/media/sanitizeMedia.ts`](../mobile/src/lib/media/sanitizeMedia.ts)
  - Verify: attempt to submit a file over limits; expect client error and server `400`.

- [x] Rate limiting and abuse scoring
  - Rationale: slow scraping and spam.
  - Implemented: [`backend/src/lib/rateLimit.ts`](../backend/src/lib/rateLimit.ts), [`backend/src/lib/abuseScore.ts`](../backend/src/lib/abuseScore.ts)
  - Verify: hit endpoints >60 requests in 10 minutes; expect `429`.

- [x] Logging sanitization
  - Rationale: prevent PII leakage in logs.
  - Implemented: [`backend/src/app.ts`](../backend/src/app.ts)
  - Verify: ensure logs do not include request bodies or auth headers.

- [x] Secure storage for tokens
  - Rationale: protect session tokens and submission keys.
  - Implemented: [`mobile/src/lib/storage/secureStore.ts`](../mobile/src/lib/storage/secureStore.ts)
  - Verify: confirm tokens are stored in SecureStore and not AsyncStorage.

- [x] Platform security defaults
  - Rationale: block cleartext traffic and limit backups.
  - Implemented: [`mobile/app.json`](../mobile/app.json)
  - Verify: Android manifest shows `usesCleartextTraffic=false` and `allowBackup=false`.

- [x] CI security checks
  - Rationale: detect vulnerabilities and secrets early.
  - Implemented: [`.github/workflows/security.yml`](../.github/workflows/security.yml), [`.github/workflows/codeql.yml`](../.github/workflows/codeql.yml)
  - Verify: run GitHub Actions; builds fail on critical findings.
