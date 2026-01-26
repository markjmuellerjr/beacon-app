# Beacon Data Flow

```mermaid
flowchart LR
  User((Reporter)) -->|Capture media + GPS| App[Beacon Mobile App]
  App -->|Coarse location + public summary| API[Beacon API]
  App -->|Encrypt evidence bundle| Crypto[On-device Encryption]
  Crypto -->|Ciphertext media + manifest| Storage[Object Storage]
  API -->|Public incidents| DB[(Postgres)]
  API -->|Manifest metadata| DB
  API -->|Upload URLs| App
  API -->|Public feed| App
  API -->|Beacon alerts| Push[Push Gateway]
```
