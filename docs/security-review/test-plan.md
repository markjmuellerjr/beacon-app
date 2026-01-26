# Security Test Plan (Minimal)

## Mobile

- Verify HTTPS enforcement
  - Set `EXPO_PUBLIC_API_BASE_URL=http://...` in production build and confirm app blocks requests.
- Verify photo metadata stripping
  - Upload a photo with EXIF GPS and ensure sanitized file contains no GPS metadata.
- Verify token storage
  - Confirm session token stored in SecureStore, not AsyncStorage.

## Backend

- HTTPS enforcement
  - Send an HTTP request with `NODE_ENV=production`, expect `403`.
- Auth required for write endpoints
  - `POST /incidents` without `Authorization` returns `401`.
  - `POST /incidents` with valid session returns `201`.
- Rate limiting
  - Exceed 60 requests in 10 minutes, expect `429`.
- Input validation
  - Send oversized media metadata, expect `400`.

## CI

- GitHub Actions runs `npm audit` and CodeQL.
- Gitleaks detects accidental secrets.
