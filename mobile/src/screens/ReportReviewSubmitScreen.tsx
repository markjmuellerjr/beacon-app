import React, { useState } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import sodium from "libsodium-wrappers-sumo";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types/navigation";
import { useReportDraft } from "../context/ReportDraftContext";
import { createIncident, completeIncident, uploadToSignedUrl } from "../api/client";
import { createIncidentBundle, initSodium } from "../lib/crypto/crypto";
import { getOrCreateDeviceId, upsertSubmission } from "../lib/storage/secureStore";
import { semantic, spacing, typography, radii } from "../theme/tokens";
import { coarsenLocation } from "../lib/location/coarseLocation";
import {
  sanitizeMediaItems,
  SanitizedMediaItem,
} from "../lib/media/sanitizeMedia";

type Props = NativeStackScreenProps<RootStackParamList, "ReportReviewSubmit">;

export default function ReportReviewSubmitScreen({ navigation }: Props) {
  const { draft, resetDraft } = useReportDraft();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!draft.exactLocation) {
      setError("Missing location data.");
      return;
    }
    if (!draft.media.length) {
      setError("Add a photo or video to continue.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const createdAt = new Date().toISOString();
    const coarseLocation =
      draft.coarseLocation ??
      coarsenLocation(draft.exactLocation.lat, draft.exactLocation.lng);
    let sanitizedMedia: SanitizedMediaItem[] = [];

    let incidentId: string | null = null;
    try {
      sanitizedMedia = await sanitizeMediaItems(draft.media);
      const deviceId = await getOrCreateDeviceId();
      const createResponse = await createIncident(
        {
          category: draft.category,
          summary: draft.summary,
          publicLat: coarseLocation.publicLat,
          publicLng: coarseLocation.publicLng,
          cellId: coarseLocation.cellId,
          gridSizeM: coarseLocation.gridSizeM,
          media: sanitizedMedia.map((item) => ({
            name: item.name,
            type: item.type,
            mimeType: item.mimeType,
            byteSize: item.byteSize,
          })),
        },
        deviceId
      );
      incidentId = createResponse.incidentId;

      await upsertSubmission({
        id: createResponse.incidentId,
        createdAt,
        status: "pending",
        category: draft.category,
        summary: draft.summary,
        publicLat: coarseLocation.publicLat,
        publicLng: coarseLocation.publicLng,
        cellId: coarseLocation.cellId,
      });

      const bundle = await createIncidentBundle({
        incidentBase: {
          category: draft.category,
          summary: draft.summary,
          narrative: draft.narrative,
          exactLocation: draft.exactLocation,
          capturedAt: createdAt,
        },
        media: sanitizedMedia.map((item) => ({
          uri: item.uri,
          name: item.name,
          type: item.type,
        })),
      });

      await initSodium();

      const uploadTargetMap = new Map(
        createResponse.uploadTargets.map((target) => [
          `${target.type}:${target.name}`,
          target,
        ])
      );

      const manifestTarget = uploadTargetMap.get("manifest:incident.json");
      if (!manifestTarget) {
        throw new Error("Missing upload target for manifest.");
      }

      const manifestBytes = sodium.from_base64(bundle.encryptedIncident.ciphertextB64);
      await uploadToSignedUrl(manifestTarget.uploadUrl, manifestBytes);

      for (const media of bundle.encryptedMedia) {
        const target = uploadTargetMap.get(`media:${media.name}`);
        if (!target) {
          throw new Error(`Missing upload target for ${media.name}`);
        }
        const bytes = sodium.from_base64(media.ciphertextB64);
        await uploadToSignedUrl(target.uploadUrl, bytes);
      }

      await completeIncident(
        createResponse.incidentId,
        {
          manifest: bundle.manifest,
          manifestObjectKey: manifestTarget.objectKey,
          manifestNonceB64: bundle.encryptedIncident.nonceB64,
          manifestSha256: bundle.encryptedIncident.ciphertextSha256,
          media: bundle.encryptedMedia.map((item) => {
            const target = uploadTargetMap.get(`media:${item.name}`);
            if (!target) {
              throw new Error(`Missing upload target for ${item.name}`);
            }
            return {
              name: item.name,
              type: item.type,
              objectKey: target.objectKey,
              nonceB64: item.nonceB64,
              plaintextSha256: item.plaintextSha256,
              ciphertextSha256: item.ciphertextSha256,
            };
          }),
          keyEnvelopes: bundle.partnerKeyEnvelopes,
        },
        deviceId
      );

      await upsertSubmission({
        id: createResponse.incidentId,
        createdAt,
        status: "uploaded",
        category: draft.category,
        summary: draft.summary,
        publicLat: coarseLocation.publicLat,
        publicLng: coarseLocation.publicLng,
        cellId: coarseLocation.cellId,
        incidentKeyB64: bundle.incidentKeyB64,
      });

      resetDraft();
      navigation.navigate("Home");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Upload failed. Try again.";
      setError(message);
      await upsertSubmission({
        id: incidentId ?? `local-${Date.now()}`,
        createdAt,
        status: "failed",
        category: draft.category,
        summary: draft.summary,
        publicLat: coarseLocation.publicLat,
        publicLng: coarseLocation.publicLng,
        cellId: coarseLocation.cellId,
        errorMessage: message,
      });
    } finally {
      await Promise.all(sanitizedMedia.map((item) => item.cleanup()));
      setIsSubmitting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Review & Submit</Text>
      <Text style={styles.label}>Category</Text>
      <Text style={styles.value}>{draft.category}</Text>
      <Text style={styles.label}>Public Summary</Text>
      <Text style={styles.value}>{draft.summary}</Text>
      <Text style={styles.label}>Media</Text>
      <Text style={styles.value}>{draft.media.length} file(s)</Text>
      <Text style={styles.notice}>
        Exact GPS, full narrative, and raw media are encrypted on-device before
        upload. The server only receives ciphertext.
      </Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Pressable
        style={[styles.button, isSubmitting && styles.buttonDisabled]}
        onPress={handleSubmit}
        disabled={isSubmitting}
      >
        <Text style={styles.buttonText}>
          {isSubmitting ? "Submitting..." : "Encrypt & Submit"}
        </Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: spacing.space5,
    backgroundColor: semantic.surfacePrimary,
  },
  title: {
    fontSize: typography.sizeLg,
    lineHeight: typography.lineHeightLg,
    fontWeight: "700",
    color: semantic.textPrimaryLight,
    marginBottom: spacing.space4,
  },
  label: {
    color: semantic.textMuted,
    marginTop: spacing.space2,
    fontSize: typography.sizeSm,
    lineHeight: typography.lineHeightSm,
  },
  value: {
    color: semantic.textPrimaryLight,
    fontSize: typography.sizeMd,
    lineHeight: typography.lineHeightMd,
  },
  notice: {
    marginTop: spacing.space4,
    color: semantic.textMuted,
    fontSize: typography.sizeSm,
    lineHeight: typography.lineHeightSm,
  },
  error: {
    color: semantic.stateError,
    marginTop: spacing.space3,
    fontSize: typography.sizeSm,
    lineHeight: typography.lineHeightSm,
  },
  button: {
    backgroundColor: semantic.actionPrimary,
    paddingVertical: spacing.space3,
    borderRadius: radii.md,
    alignItems: "center",
    marginTop: spacing.space5,
    minHeight: 44,
    justifyContent: "center",
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: semantic.textPrimaryDark,
    fontWeight: "600",
    fontSize: typography.sizeMd,
    lineHeight: typography.lineHeightMd,
  },
});
