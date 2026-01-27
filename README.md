# Beacon

Anonymous, public-by-default incident reporting with on-device encryption.

## Project layout

- `mobile/` Expo (managed) app written in TypeScript
- `backend/` Express + Postgres API
- `backend/migrations/` SQL migrations for Beacon tables
- `DESIGN_SYSTEM.md` Engineering design system for Beacon UI
- `SECURITY.md` / `PRIVACY.md` Security and privacy documentation
- `docs/security-checklist.md` Security checklist with evidence
- `docs/security-review/` Security review package (data flow, retention, IR)

## Mobile app

Core screens are implemented in `mobile/src/screens`:

- HomeMapScreen (map-first home)
- ReportCapture
- ReportDetails
- ReportLocation
- ReportReviewSubmit
- MapFeed
- IncidentPublicDetail
- MySubmissions

Privacy defaults are enforced on-device:

- Exact GPS and full narrative are encrypted before upload.
- Public map pins use a coarse 400m grid with jitter.

## Backend

Endpoints:

- `POST /incidents`
- `POST /incidents/:id/complete`
- `GET /incidents`

### Environment

```
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
PORT=4000
STORAGE_UPLOAD_BASE=https://storage.example/upload
SESSION_SECRET=change-me
```

## Development

```
cd mobile
npm install
npm run start
```

```
cd backend
npm install
npm run dev
```