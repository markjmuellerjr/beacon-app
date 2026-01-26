import * as SecureStore from "expo-secure-store";
import * as Crypto from "expo-crypto";
import { SubmissionRecord } from "../../types/report";

const DEVICE_ID_KEY = "beacon-device-id";
const SUBMISSIONS_KEY = "beacon-submissions";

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

export async function loadSubmissions(): Promise<SubmissionRecord[]> {
  const raw = await SecureStore.getItemAsync(SUBMISSIONS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SubmissionRecord[]) : [];
  } catch {
    return [];
  }
}

export async function saveSubmissions(submissions: SubmissionRecord[]) {
  await SecureStore.setItemAsync(SUBMISSIONS_KEY, JSON.stringify(submissions));
}

export async function upsertSubmission(record: SubmissionRecord) {
  const submissions = await loadSubmissions();
  const next = submissions.filter((item) => item.id !== record.id);
  next.unshift(record);
  await saveSubmissions(next);
  return next;
}
