import React, { useState } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import sodium from "libsodium-wrappers-sumo";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types/navigation";
import { useReportDraft } from "../context/ReportDraftContext";
import { createIncident, completeIncident, uploadToSignedUrl } from "../api/client";
import { createIncidentBundle, initSodium } from "../lib/crypto/crypto";
import { getOrCreateDeviceId, upsertSubmission } from "../lib/storage/secureStore";

type Props = NativeStackScreenProps<RootStackParamList, "ReportReviewSubmit">;

export default function ReportReviewSubmitScreen({ navigation }: Props) {
  const { draft, resetDraft } = useReportDraft();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!draft.coarseLocation || !draft.exactLocation) {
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
    const mediaItems = draft.media.map((item, index) => ({
      ...item,
      name: item.filename ?? `${item.type}-${index}-${Date.now()}`,
    }));

    let incidentId: string | null = null;
    try {
      const deviceId = await getOrCreateDeviceId();
      const createResponse = await createIncident(
        {
          category: draft.category,
          summary: draft.summary,
          publicLat: draft.coarseLocation.publicLat,
          publicLng: draft.coarseLocation.publicLng,
          cellId: draft.coarseLocation.cellId,
          gridSizeM: draft.coarseLocation.gridSizeM,
          media: mediaItems.map((item) => ({ name: item.name, type: item.type })),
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
        publicLat: draft.coarseLocation.publicLat,
        publicLng: draft.coarseLocation.publicLng,
        cellId: draft.coarseLocation.cellId,
      });

      const bundle = await createIncidentBundle({
        incidentBase: {
          category: draft.category,
          summary: draft.summary,
          narrative: draft.narrative,
          exactLocation: draft.exactLocation,
          capturedAt: createdAt,
        },
        media: mediaItems.map((item) => ({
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
        publicLat: draft.coarseLocation.publicLat,
        publicLng: draft.coarseLocation.publicLng,
        cellId: draft.coarseLocation.cellId,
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
        publicLat: draft.coarseLocation.publicLat,
        publicLng: draft.coarseLocation.publicLng,
        cellId: draft.coarseLocation.cellId,
        errorMessage: message,
      });
    } finally {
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
    padding: 24,
    backgroundColor: "#0b0f1a",
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#fff",
    marginBottom: 16,
  },
  label: {
    color: "#94a3b8",
    marginTop: 8,
  },
  value: {
    color: "#fff",
    fontSize: 16,
  },
  notice: {
    marginTop: 16,
    color: "#cbd5f5",
    fontSize: 13,
  },
  error: {
    color: "#f87171",
    marginTop: 12,
  },
  button: {
    backgroundColor: "#4f46e5",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 20,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "600",
  },
});
