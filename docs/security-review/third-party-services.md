# Third-Party Services

| Service | Purpose | Data Shared |
| --- | --- | --- |
| Expo SDK | Camera, location, secure store, updates | OS-level permission metadata only |
| Map provider (Apple/Google via react-native-maps) | Map tiles | Coarse location requests for map rendering |
| Object storage (S3/GCS/etc.) | Encrypted media storage | Ciphertext blobs only |
| Push gateway (Expo or APNS/FCM) | Alerts | Push token + coarse area metadata |

All third-party services receive only the minimum required data and never
receive plaintext evidence bundles.
