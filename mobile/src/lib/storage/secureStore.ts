import * as SecureStore from "expo-secure-store";
import * as Crypto from "expo-crypto";
import { File, Paths } from "expo-file-system/next";
import { SubmissionRecord } from "../../types/report";

const DEVICE_ID_KEY = "beacon-device-id";
const SUBMISSIONS_FILE = new File(Paths.document, "beacon-submissions.json");

// Legacy key for migration from SecureStore
const LEGACY_SUBMISSIONS_KEY = "beacon-submissions";

function bytesToHex(bytes: Uint8Array) {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function getOrCreateDeviceId() {
  const existing = await SecureStore.getItemAsync(DEVICE_ID_KEY);
  if (existing) return existing;
  const random = await Crypto.getRandomBytesAsync(16);
  const deviceId = bytesToHex(random);
  await SecureStore.setItemAsync(DEVICE_ID_KEY, deviceId);
  return deviceId;
}

/**
 * Migrate submissions from SecureStore to file system storage.
 * This runs once and clears the legacy SecureStore key.
 */
async function migrateFromSecureStore(): Promise<SubmissionRecord[]> {
  try {
    const legacy = await SecureStore.getItemAsync(LEGACY_SUBMISSIONS_KEY);
    if (legacy) {
      const parsed = JSON.parse(legacy);
      const records = Array.isArray(parsed) ? (parsed as SubmissionRecord[]) : [];
      // Save to new file-based storage
      SUBMISSIONS_FILE.write(JSON.stringify(records));
      // Clear the legacy SecureStore key
      await SecureStore.deleteItemAsync(LEGACY_SUBMISSIONS_KEY);
      return records;
    }
  } catch {
    // If migration fails, just continue with empty array
  }
  return [];
}

export async function loadSubmissions(): Promise<SubmissionRecord[]> {
  try {
    if (SUBMISSIONS_FILE.exists) {
      const raw = await SUBMISSIONS_FILE.text();
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as SubmissionRecord[]) : [];
    }
    // File doesn't exist - check for legacy SecureStore data to migrate
    return await migrateFromSecureStore();
  } catch {
    return [];
  }
}

export async function saveSubmissions(submissions: SubmissionRecord[]) {
  SUBMISSIONS_FILE.write(JSON.stringify(submissions));
}

export async function upsertSubmission(record: SubmissionRecord) {
  const submissions = await loadSubmissions();
  const next = submissions.filter((item) => item.id !== record.id);
  next.unshift(record);
  await saveSubmissions(next);
  return next;
}

/**
 * Delete all user data from the device.
 * This removes all submissions and the device ID.
 */
export async function clearAllUserData(): Promise<void> {
  // Delete submissions file
  if (SUBMISSIONS_FILE.exists) {
    SUBMISSIONS_FILE.delete();
  }
  // Delete device ID from secure store
  await SecureStore.deleteItemAsync(DEVICE_ID_KEY);
  // Clean up any legacy data that might still exist
  await SecureStore.deleteItemAsync(LEGACY_SUBMISSIONS_KEY);
}
