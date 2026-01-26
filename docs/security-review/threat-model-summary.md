# Threat Model Summary

## Assets

- Media evidence (photos/videos)
- Coarse public location + cell IDs
- Encrypted incident bundle (exact GPS, narrative)
- Session tokens + device IDs
- Backend secrets and storage credentials

## Adversaries

- Malicious reporters, spammers
- Network attackers
- Scrapers of public content
- Compromised devices
- Rogue insiders or stolen keys

## Primary risks

- Location deanonymization
- Metadata leakage (EXIF/GPS)
- Mass scraping
- Fake reports and spam
- Replay or automated abuse

## Key controls

- Coarse location enforced before upload
- On-device encryption for exact data
- Session tokens + rate limiting for write endpoints
- Input validation + size/type limits
- HTTPS enforcement and secure defaults
