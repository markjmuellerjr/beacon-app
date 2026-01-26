import * as FileSystem from "expo-file-system";
import * as ImageManipulator from "expo-image-manipulator";
import { MediaItem } from "../../types/report";

export const MEDIA_LIMITS = {
  maxItems: 4,
  maxPhotoBytes: 10 * 1024 * 1024,
  maxVideoBytes: 25 * 1024 * 1024,
};

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "video/mp4",
  "video/quicktime",
]);

export type SanitizedMediaItem = {
  uri: string;
  name: string;
  type: "photo" | "video";
  mimeType: string;
  byteSize: number;
  cleanup: () => Promise<void>;
};

const SANITIZED_DIR = `${FileSystem.cacheDirectory}beacon-sanitized/`;

export async function sanitizeMediaItems(
  items: MediaItem[]
): Promise<SanitizedMediaItem[]> {
  if (items.length > MEDIA_LIMITS.maxItems) {
    throw new Error("Too many files selected.");
  }

  await ensureSanitizedDir();
  const results: SanitizedMediaItem[] = [];

  for (const item of items) {
    if (item.type === "photo") {
      const sanitized = await ImageManipulator.manipulateAsync(
        item.uri,
        [],
        {
          compress: 0.9,
          format: ImageManipulator.SaveFormat.JPEG,
        }
      );
      const info = await FileSystem.getInfoAsync(sanitized.uri, {
        size: true,
      });
      const byteSize = info.size ?? 0;
      if (!byteSize || byteSize > MEDIA_LIMITS.maxPhotoBytes) {
        throw new Error("Photo size exceeds limit.");
      }
      results.push({
        uri: sanitized.uri,
        name: sanitizeName(item.filename ?? `photo-${Date.now()}.jpg`),
        type: "photo",
        mimeType: "image/jpeg",
        byteSize,
        cleanup: () =>
          FileSystem.deleteAsync(sanitized.uri, { idempotent: true }),
      });
    } else {
      const info = await FileSystem.getInfoAsync(item.uri, { size: true });
      const byteSize = info.size ?? 0;
      if (!byteSize || byteSize > MEDIA_LIMITS.maxVideoBytes) {
        throw new Error("Video size exceeds limit.");
      }
      const mimeType = resolveVideoMimeType(item);
      if (!ALLOWED_MIME_TYPES.has(mimeType)) {
        throw new Error("Unsupported video type.");
      }
      results.push({
        uri: item.uri,
        name: sanitizeName(item.filename ?? `video-${Date.now()}.mp4`),
        type: "video",
        mimeType,
        byteSize,
        cleanup: async () => undefined,
      });
    }
  }

  return results;
}

async function ensureSanitizedDir() {
  const info = await FileSystem.getInfoAsync(SANITIZED_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(SANITIZED_DIR, { intermediates: true });
  }
}

function resolveVideoMimeType(item: MediaItem) {
  if (item.mimeType) return item.mimeType;
  const lower = item.uri.toLowerCase();
  if (lower.endsWith(".mov")) return "video/quicktime";
  return "video/mp4";
}

function sanitizeName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_");
}
