import { CoarseLocation } from "../lib/location/coarseLocation";

export type MediaItem = {
  uri: string;
  type: "photo" | "video";
  filename?: string;
  mimeType?: string;
  byteSize?: number;
};

export type ExactLocation = {
  lat: number;
  lng: number;
  accuracyM?: number;
};

export type ReportDraft = {
  category: string;
  summary: string;
  narrative: string;
  media: MediaItem[];
  exactLocation?: ExactLocation;
  coarseLocation?: CoarseLocation;
};

export type SubmissionRecord = {
  id: string;
  createdAt: string;
  status: "pending" | "uploaded" | "failed";
  category: string;
  summary: string;
  publicLat: number;
  publicLng: number;
  cellId: string;
  errorMessage?: string;
  incidentKeyB64?: string;
};
