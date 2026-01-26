# Beacon Privacy Notice

Beacon collects the minimum data required to provide public incident reporting
while protecting anonymity.

## Data we collect

### On-device (stored in secure storage)

- Anonymous device ID (random, not identifying)
- Anonymous session token (rotatable)
- Submission list (status, coarse location, summary)
- Encrypted incident key (optional, for user export)

### Sent to Beacon servers

- Public incident record:
  - Category, public summary, timestamp
  - Coarse location (approx. 400m grid + jitter)
  - Cell ID and grid size
- Encrypted bundle metadata:
  - Encrypted manifest object key
  - Hashes and nonces
- Anonymous session token and device ID (for rate limiting)
- Beacon alerts:
  - Coarse location (publicLat/publicLng), cellId
  - Nearest intersection label

### Not collected

- No account or identity data
- No advertising identifiers
- No precise GPS stored publicly
- No device fingerprinting

## Media handling

- Photos are re-encoded on-device to remove EXIF/GPS metadata before encryption.
- Videos must be processed in the server-side transcoding pipeline to strip
  metadata (required before serving or sharing).

## Retention

- Public incident records: retained until removed for abuse or user request.
- Encrypted bundles: retained for evidentiary purposes, subject to policy
  (default 12 months, renewable).
- Session tokens: expire after 30 days.

## Sharing

- Media and exact location are encrypted end-to-end; the server cannot decrypt.
- Third-party services (maps, push) receive only coarse or necessary metadata.

## Contact

For privacy inquiries: privacy@beacon.example (placeholder).
