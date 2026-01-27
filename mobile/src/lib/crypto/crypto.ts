import sodium from "libsodium-wrappers-sumo";
import { File } from "expo-file-system/next";

export type EncryptedPayload = {
  ciphertextB64: string;
  nonceB64: string;
  plaintextSha256: string;
  ciphertextSha256: string;
  plaintextSize: number;
};

export type EncryptedMedia = EncryptedPayload & {
  name: string;
  type: "photo" | "video";
  size: number;
};

export type ManifestEntry = {
  name: string;
  type: "incident" | "photo" | "video";
  size: number;
  plaintextSha256: string;
  ciphertextSha256: string;
  nonceB64: string;
};

export type IncidentBundle = {
  incidentKeyB64: string;
  encryptedIncident: EncryptedPayload;
  encryptedMedia: EncryptedMedia[];
  manifest: {
    createdAt: string;
    files: ManifestEntry[];
  };
  partnerKeyEnvelopes: Array<{
    partnerId: string;
    wrappedKeyB64: string;
  }>;
};

export async function initSodium() {
  await sodium.ready;
}

export function generateIncidentKey() {
  return sodium.randombytes_buf(32);
}

export function sha256Hex(data: Uint8Array) {
  const digest = sodium.crypto_hash_sha256(data);
  return sodium.to_hex(digest);
}

export function encryptBytes(plaintext: Uint8Array, key: Uint8Array): EncryptedPayload {
  const nonce = sodium.randombytes_buf(
    sodium.crypto_aead_xchacha20poly1305_ietf_NPUBBYTES
  );
  const ciphertext = sodium.crypto_aead_xchacha20poly1305_ietf_encrypt(
    plaintext,
    null,
    null,
    nonce,
    key
  );
  return {
    ciphertextB64: sodium.to_base64(ciphertext),
    nonceB64: sodium.to_base64(nonce),
    plaintextSha256: sha256Hex(plaintext),
    ciphertextSha256: sha256Hex(ciphertext),
    plaintextSize: plaintext.length,
  };
}

export async function encryptJson(
  payload: Record<string, unknown>,
  key: Uint8Array
) {
  const json = JSON.stringify(payload);
  const bytes = sodium.from_string(json);
  return encryptBytes(bytes, key);
}

export async function encryptFile(
  uri: string,
  key: Uint8Array,
  name: string,
  type: "photo" | "video"
): Promise<EncryptedMedia> {
  // Note: for large videos, switch to chunked encryption to avoid memory spikes.
  const file = new File(uri);
  const base64 = await file.base64();
  // expo-file-system returns base64 without padding, so we use ORIGINAL_NO_PADDING variant
  const bytes = sodium.from_base64(base64, sodium.base64_variants.ORIGINAL_NO_PADDING);
  const encrypted = encryptBytes(bytes, key);
  return {
    ...encrypted,
    name,
    type,
    size: bytes.length,
  };
}

export function buildManifest(
  incidentPayload: EncryptedPayload,
  media: EncryptedMedia[]
) {
  const files: ManifestEntry[] = [
    {
      name: "incident.json",
      type: "incident",
      size: incidentPayload.plaintextSize,
      plaintextSha256: incidentPayload.plaintextSha256,
      ciphertextSha256: incidentPayload.ciphertextSha256,
      nonceB64: incidentPayload.nonceB64,
    },
    ...media.map((item) => ({
      name: item.name,
      type: item.type,
      size: item.size,
      plaintextSha256: item.plaintextSha256,
      ciphertextSha256: item.ciphertextSha256,
      nonceB64: item.nonceB64,
    })),
  ];

  return {
    createdAt: new Date().toISOString(),
    files,
  };
}

export function wrapIncidentKeyForPartners(
  incidentKey: Uint8Array,
  partners: Array<{ partnerId: string; publicKeyB64: string }>
) {
  return partners.map((partner) => {
    const publicKey = sodium.from_base64(partner.publicKeyB64);
    const wrapped = sodium.crypto_box_seal(incidentKey, publicKey);
    return {
      partnerId: partner.partnerId,
      wrappedKeyB64: sodium.to_base64(wrapped),
    };
  });
}

export async function createIncidentBundle(params: {
  incidentBase: Record<string, unknown>;
  media: Array<{ uri: string; name: string; type: "photo" | "video" }>;
  partnerKeys?: Array<{ partnerId: string; publicKeyB64: string }>;
}): Promise<IncidentBundle> {
  await initSodium();
  const incidentKey = generateIncidentKey();
  const encryptedMedia = await Promise.all(
    params.media.map((item) =>
      encryptFile(item.uri, incidentKey, item.name, item.type)
    )
  );
  const mediaManifest = {
    createdAt: new Date().toISOString(),
    files: encryptedMedia.map((item) => ({
      name: item.name,
      type: item.type,
      size: item.size,
      plaintextSha256: item.plaintextSha256,
      ciphertextSha256: item.ciphertextSha256,
      nonceB64: item.nonceB64,
    })),
  };
  const encryptedIncident = await encryptJson(
    {
      ...params.incidentBase,
      mediaManifest,
    },
    incidentKey
  );
  const manifest = buildManifest(encryptedIncident, encryptedMedia);

  const partnerKeyEnvelopes = params.partnerKeys
    ? wrapIncidentKeyForPartners(incidentKey, params.partnerKeys)
    : [];

  return {
    incidentKeyB64: sodium.to_base64(incidentKey),
    encryptedIncident,
    encryptedMedia,
    manifest,
    partnerKeyEnvelopes,
  };
}
