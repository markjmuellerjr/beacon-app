import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Switch,
  Animated,
  Easing,
} from "react-native";
import sodium from "libsodium-wrappers-sumo";
import { Ionicons } from "@expo/vector-icons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types/navigation";
import { useReportDraft } from "../context/ReportDraftContext";
import {
  createIncident,
  completeIncident,
  uploadToSignedUrl,
  uploadPublicMedia,
  updateIncidentPublicMedia,
  UploadProgressCallback,
} from "../api/client";
import { createIncidentBundle, initSodium } from "../lib/crypto/crypto";
import { getOrCreateDeviceId, upsertSubmission } from "../lib/storage/secureStore";
import { semantic, spacing, typography, radii, colors } from "../theme/tokens";
import { coarsenLocation } from "../lib/location/coarseLocation";
import {
  sanitizeMediaItems,
  SanitizedMediaItem,
} from "../lib/media/sanitizeMedia";

type Props = NativeStackScreenProps<RootStackParamList, "ReportReviewSubmit">;

type UploadStep =
  | "idle"
  | "preparing"
  | "encrypting"
  | "uploading_manifest"
  | "uploading_media"
  | "uploading_public"
  | "finalizing"
  | "complete";

type UploadProgress = {
  step: UploadStep;
  currentFile: number;
  totalFiles: number;
  fileProgress: number;
  fileName?: string;
};

const STEP_LABELS: Record<UploadStep, string> = {
  idle: "",
  preparing: "Preparing report...",
  encrypting: "Securing your data...",
  uploading_manifest: "Sending report...",
  uploading_media: "Sending protected media...",
  uploading_public: "Sending public media...",
  finalizing: "Finalizing...",
  complete: "Complete!",
};

function UploadProgressIndicator({
  progress,
  visible,
}: {
  progress: UploadProgress;
  visible: boolean;
}) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (visible) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();
      
      // Start pulsing animation for the icon
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.1,
            duration: 800,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      ).start();
    } else {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, fadeAnim, pulseAnim]);

  useEffect(() => {
    Animated.timing(progressAnim, {
      toValue: progress.fileProgress / 100,
      duration: 150,
      easing: Easing.out(Easing.ease),
      useNativeDriver: false,
    }).start();
  }, [progress.fileProgress, progressAnim]);

  if (!visible) return null;

  const overallProgress =
    progress.step === "uploading_media" || progress.step === "uploading_public"
      ? ((progress.currentFile - 1 + progress.fileProgress / 100) /
          progress.totalFiles) *
        100
      : progress.step === "complete"
      ? 100
      : progress.step === "finalizing"
      ? 90
      : progress.step === "uploading_manifest"
      ? 20
      : progress.step === "encrypting"
      ? 10
      : 5;

  return (
    <Animated.View style={[progressStyles.container, { opacity: fadeAnim }]}>
      <View style={progressStyles.card}>
        {/* Animated beacon icon */}
        <Animated.View
          style={[
            progressStyles.iconContainer,
            { transform: [{ scale: pulseAnim }] },
          ]}
        >
          <Ionicons
            name={progress.step === "complete" ? "checkmark-circle" : "shield"}
            size={32}
            color={
              progress.step === "complete" ? colors.civicTeal : colors.beaconGold
            }
          />
        </Animated.View>

        {/* Step label */}
        <Text style={progressStyles.stepLabel}>
          {STEP_LABELS[progress.step]}
        </Text>

        {/* File info when uploading */}
        {(progress.step === "uploading_media" ||
          progress.step === "uploading_public") &&
          progress.totalFiles > 0 && (
            <Text style={progressStyles.fileInfo}>
              File {progress.currentFile} of {progress.totalFiles}
              {progress.fileName ? ` • ${progress.fileName}` : ""}
            </Text>
          )}

        {/* Progress bar */}
        <View style={progressStyles.progressBarContainer}>
          <View style={progressStyles.progressBarBackground}>
            <Animated.View
              style={[
                progressStyles.progressBarFill,
                {
                  width: progressAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ["0%", "100%"],
                  }),
                },
              ]}
            />
          </View>
          <Text style={progressStyles.percentText}>
            {Math.round(overallProgress)}%
          </Text>
        </View>

        {/* Security notice */}
        <View style={progressStyles.securityNote}>
          <Ionicons name="lock-closed" size={14} color={colors.civicTeal} />
          <Text style={progressStyles.securityText}>
            Fully protected
          </Text>
        </View>
      </View>
    </Animated.View>
  );
}

const progressStyles = StyleSheet.create({
  container: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(15, 31, 46, 0.95)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 100,
  },
  card: {
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: radii.lg,
    padding: spacing.space6,
    alignItems: "center",
    marginHorizontal: spacing.space5,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    minWidth: 280,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(242, 183, 5, 0.15)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: spacing.space4,
  },
  stepLabel: {
    fontSize: typography.sizeMd,
    fontWeight: "600",
    color: semantic.textPrimaryLight,
    textAlign: "center",
    marginBottom: spacing.space2,
  },
  fileInfo: {
    fontSize: typography.sizeSm,
    color: semantic.textMuted,
    textAlign: "center",
    marginBottom: spacing.space3,
  },
  progressBarContainer: {
    width: "100%",
    marginTop: spacing.space3,
  },
  progressBarBackground: {
    height: 8,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    borderRadius: 4,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: colors.beaconGold,
    borderRadius: 4,
  },
  percentText: {
    fontSize: typography.sizeSm,
    color: semantic.textMuted,
    textAlign: "center",
    marginTop: spacing.space2,
  },
  securityNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.space1,
    marginTop: spacing.space4,
    paddingTop: spacing.space3,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.08)",
  },
  securityText: {
    fontSize: typography.sizeXs,
    color: colors.civicTeal,
    fontWeight: "500",
  },
});

export default function ReportReviewSubmitScreen({ navigation }: Props) {
  const { draft, resetDraft } = useReportDraft();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shareMediaPublicly, setShareMediaPublicly] = useState(true);
  const [uploadProgress, setUploadProgress] = useState<UploadProgress>({
    step: "idle",
    currentFile: 0,
    totalFiles: 0,
    fileProgress: 0,
  });

  const updateProgress = (
    step: UploadStep,
    updates?: Partial<Omit<UploadProgress, "step">>
  ) => {
    setUploadProgress((prev) => ({
      ...prev,
      step,
      ...updates,
    }));
  };

  const createFileProgressCallback = (
    currentFile: number,
    totalFiles: number,
    fileName: string
  ): UploadProgressCallback => {
    return ({ percentage }) => {
      setUploadProgress((prev) => ({
        ...prev,
        currentFile,
        totalFiles,
        fileProgress: percentage,
        fileName,
      }));
    };
  };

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
    updateProgress("preparing", { currentFile: 0, totalFiles: 0, fileProgress: 0 });

    const createdAt = new Date().toISOString();
    const coarseLocation =
      draft.coarseLocation ??
      coarsenLocation(draft.exactLocation.lat, draft.exactLocation.lng);
    let sanitizedMedia: SanitizedMediaItem[] = [];

    let incidentId: string | null = null;
    try {
      sanitizedMedia = await sanitizeMediaItems(draft.media);
      const deviceId = await getOrCreateDeviceId();
      
      updateProgress("encrypting");
      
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

      updateProgress("uploading_manifest", { fileProgress: 0 });
      const manifestBytes = sodium.from_base64(bundle.encryptedIncident.ciphertextB64);
      await uploadToSignedUrl(
        manifestTarget.uploadUrl,
        manifestBytes,
        "application/octet-stream",
        ({ percentage }) => updateProgress("uploading_manifest", { fileProgress: percentage })
      );

      const totalMediaFiles = bundle.encryptedMedia.length;
      for (let i = 0; i < bundle.encryptedMedia.length; i++) {
        const media = bundle.encryptedMedia[i];
        const target = uploadTargetMap.get(`media:${media.name}`);
        if (!target) {
          throw new Error(`Missing upload target for ${media.name}`);
        }
        
        updateProgress("uploading_media", {
          currentFile: i + 1,
          totalFiles: totalMediaFiles,
          fileProgress: 0,
          fileName: media.name,
        });
        
        const bytes = sodium.from_base64(media.ciphertextB64);
        await uploadToSignedUrl(
          target.uploadUrl,
          bytes,
          "application/octet-stream",
          createFileProgressCallback(i + 1, totalMediaFiles, media.name)
        );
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

      // Upload public media if user opted in
      if (shareMediaPublicly && sanitizedMedia.length > 0) {
        const publicMediaItems: Array<{ url: string; type: "photo" | "video" }> = [];
        const totalPublicFiles = sanitizedMedia.length;
        
        for (let i = 0; i < sanitizedMedia.length; i++) {
          const media = sanitizedMedia[i];
          try {
            updateProgress("uploading_public", {
              currentFile: i + 1,
              totalFiles: totalPublicFiles,
              fileProgress: 0,
              fileName: media.name,
            });
            
            const result = await uploadPublicMedia(
              createResponse.incidentId,
              {
                uri: media.uri,
                type: media.type,
                filename: media.name,
                mimeType: media.mimeType,
              },
              createFileProgressCallback(i + 1, totalPublicFiles, media.name)
            );
            publicMediaItems.push(result);
          } catch (uploadErr) {
            console.error("Failed to upload public media:", uploadErr);
            // Continue with other media items
          }
        }

        if (publicMediaItems.length > 0) {
          try {
            await updateIncidentPublicMedia(createResponse.incidentId, publicMediaItems);
            console.log("Successfully updated public_media for incident:", createResponse.incidentId);
          } catch (updateErr) {
            console.error("Failed to update incident with public media URLs:", updateErr);
            // Don't fail the entire submission - private bundle is already saved
          }
        }
      }

      updateProgress("finalizing", { fileProgress: 100 });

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

      updateProgress("complete", { fileProgress: 100 });
      
      // Brief delay to show completion state before navigating
      await new Promise((resolve) => setTimeout(resolve, 600));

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
      updateProgress("idle", {
        currentFile: 0,
        totalFiles: 0,
        fileProgress: 0,
        fileName: undefined,
      });
    }
  };

  return (
    <View style={styles.screenWrapper}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>Review & Submit</Text>
      <Text style={styles.label}>Category</Text>
      <Text style={styles.value}>{draft.category}</Text>
      <Text style={styles.label}>Public Summary</Text>
      <Text style={styles.value}>{draft.summary}</Text>
      <Text style={styles.label}>Media</Text>
      <Text style={styles.value}>{draft.media.length} file(s)</Text>

      {/* Public media sharing toggle */}
      <View style={styles.shareMediaSection}>
        <View style={styles.shareMediaHeader}>
          <View style={styles.shareMediaInfo}>
            <View style={styles.shareMediaTitleRow}>
              <Ionicons name="eye-outline" size={20} color={colors.beaconGold} />
              <Text style={styles.shareMediaTitle}>Share Media Publicly</Text>
            </View>
            <Text style={styles.shareMediaDescription}>
              Your photos and videos will be visible to other users. Turn this off to keep media private while still filing your report.
            </Text>
          </View>
          <Switch
            value={shareMediaPublicly}
            onValueChange={setShareMediaPublicly}
            trackColor={{ false: "rgba(255,255,255,0.2)", true: colors.civicTeal }}
            thumbColor={shareMediaPublicly ? colors.beaconGold : "#f4f3f4"}
            accessibilityLabel="Share media publicly"
            accessibilityHint={shareMediaPublicly ? "Currently enabled. Double tap to keep your media private" : "Currently disabled. Double tap to share your media publicly"}
            accessibilityRole="switch"
          />
        </View>
        <View style={styles.shareMediaWarning}>
          <Ionicons 
            name={shareMediaPublicly ? "information-circle" : "lock-closed"} 
            size={16} 
            color={shareMediaPublicly ? semantic.textMuted : colors.civicTeal} 
          />
          <Text style={[
            styles.shareMediaWarningText,
            !shareMediaPublicly && { color: colors.civicTeal }
          ]}>
            {shareMediaPublicly 
              ? "Public media can be viewed by anyone. Your private evidence is still stored separately and protected."
              : "Your media will remain private. Only your encrypted evidence will be submitted."
            }
          </Text>
        </View>
      </View>

      <Text style={styles.notice}>
        Your exact location, description, and media are protected on your phone
        before sending. We can't read your private data.
      </Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
        <Pressable
          style={[styles.button, isSubmitting && styles.buttonDisabled]}
          onPress={handleSubmit}
          disabled={isSubmitting}
          accessibilityLabel={isSubmitting ? "Submitting your report" : "Secure and submit report"}
          accessibilityRole="button"
          accessibilityState={{ disabled: isSubmitting, busy: isSubmitting }}
        >
          <Text style={styles.buttonText}>
            {isSubmitting ? "Submitting..." : "Secure & Submit"}
          </Text>
        </Pressable>
      </ScrollView>
      
      <UploadProgressIndicator
        progress={uploadProgress}
        visible={isSubmitting}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screenWrapper: {
    flex: 1,
    backgroundColor: semantic.surfacePrimary,
  },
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
  shareMediaSection: {
    marginTop: spacing.space5,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: radii.md,
    padding: spacing.space4,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  shareMediaHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  shareMediaInfo: {
    flex: 1,
    marginRight: spacing.space3,
  },
  shareMediaTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.space2,
    marginBottom: spacing.space1,
  },
  shareMediaTitle: {
    color: semantic.textPrimaryLight,
    fontSize: typography.sizeMd,
    fontWeight: "600",
  },
  shareMediaDescription: {
    color: semantic.textMuted,
    fontSize: typography.sizeSm,
    lineHeight: typography.lineHeightSm,
  },
  shareMediaWarning: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.space2,
    marginTop: spacing.space3,
    paddingTop: spacing.space3,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.1)",
  },
  shareMediaWarningText: {
    flex: 1,
    color: semantic.textMuted,
    fontSize: typography.sizeXs,
    lineHeight: typography.lineHeightSm,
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
