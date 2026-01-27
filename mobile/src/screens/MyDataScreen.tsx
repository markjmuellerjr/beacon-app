import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types/navigation";
import { SubmissionRecord } from "../types/report";
import {
  loadSubmissions,
  getOrCreateDeviceId,
  clearAllUserData,
} from "../lib/storage/secureStore";
import { useDialog } from "../context/DialogContext";
import { semantic, spacing, typography, radii, colors } from "../theme/tokens";
import { EmptyState } from "../components/EmptyState";

type Props = NativeStackScreenProps<RootStackParamList, "MyData">;

type DataSummary = {
  submissions: SubmissionRecord[];
  deviceId: string | null;
  totalMediaCount: number;
};

export default function MyDataScreen({ navigation }: Props) {
  const [data, setData] = useState<DataSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const { confirm, showSuccess, showError } = useDialog();

  const loadData = useCallback(async () => {
    try {
      const submissions = await loadSubmissions();
      const deviceId = await getOrCreateDeviceId();

      setData({
        submissions,
        deviceId,
        totalMediaCount: submissions.length, // Each submission typically has media
      });
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleDeleteAllData = async () => {
    const confirmed = await confirm(
      "Delete All Data?",
      "This will permanently delete all your submissions, evidence files, and device identifier. This action cannot be undone.",
      {
        confirmText: "Delete Everything",
        cancelText: "Cancel",
        destructive: true,
      }
    );

    if (!confirmed) return;

    // Double confirmation for destructive action
    const doubleConfirmed = await confirm(
      "Are you absolutely sure?",
      "All your data will be permanently erased from this device. You will not be able to recover it.",
      {
        confirmText: "Yes, Delete All",
        cancelText: "No, Keep My Data",
        destructive: true,
      }
    );

    if (!doubleConfirmed) return;

    setIsDeleting(true);

    try {
      await clearAllUserData();
      await showSuccess(
        "Data Deleted",
        "All your data has been permanently removed from this device."
      );
      // Navigate back to home after deletion
      navigation.navigate("Home");
    } catch (error) {
      console.error("Error deleting data:", error);
      await showError(
        "Delete Failed",
        "Could not delete all data. Please try again."
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateString;
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={semantic.actionPrimary} />
        <Text style={styles.loadingText}>Loading your data...</Text>
      </View>
    );
  }

  const hasData =
    data && (data.submissions.length > 0 || data.deviceId);

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
      >
        <Text style={styles.title}>My Data</Text>
        <Text style={styles.subtitle}>
          All data stored locally on your device. Your privacy is our priority.
        </Text>

        {/* Data Summary Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons
              name="shield-checkmark-outline"
              size={20}
              color={semantic.actionSecondary}
            />
            <Text style={styles.sectionTitle}>Data Summary</Text>
          </View>

          <View style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Device Identifier</Text>
              <Text style={styles.summaryValue} numberOfLines={1}>
                {data?.deviceId ? `${data.deviceId.substring(0, 12)}...` : "None"}
              </Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Total Submissions</Text>
              <Text style={styles.summaryValue}>
                {data?.submissions.length ?? 0}
              </Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Status</Text>
              <View style={styles.statusBadge}>
                <View style={styles.statusDot} />
                <Text style={styles.statusText}>Encrypted Locally</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Submissions List Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons
              name="document-text-outline"
              size={20}
              color={semantic.actionSecondary}
            />
            <Text style={styles.sectionTitle}>Your Submissions</Text>
          </View>

          {data?.submissions.length === 0 ? (
            <EmptyState
              icon="folder-open-outline"
              title="No Submissions"
              message="You haven't submitted any reports yet."
              style={styles.emptyState}
            />
          ) : (
            data?.submissions.map((submission, index) => (
              <View key={submission.id} style={styles.submissionCard}>
                <View style={styles.submissionHeader}>
                  <Text style={styles.submissionCategory}>
                    {submission.category}
                  </Text>
                  <View
                    style={[
                      styles.submissionStatus,
                      submission.status === "uploaded" && styles.statusUploaded,
                      submission.status === "failed" && styles.statusFailed,
                    ]}
                  >
                    <Text
                      style={[
                        styles.submissionStatusText,
                        submission.status === "uploaded" &&
                          styles.statusUploadedText,
                        submission.status === "failed" && styles.statusFailedText,
                      ]}
                    >
                      {submission.status.charAt(0).toUpperCase() +
                        submission.status.slice(1)}
                    </Text>
                  </View>
                </View>
                <Text style={styles.submissionSummary} numberOfLines={2}>
                  {submission.summary}
                </Text>
                <View style={styles.submissionMeta}>
                  <Ionicons
                    name="time-outline"
                    size={14}
                    color={semantic.textMuted}
                  />
                  <Text style={styles.submissionDate}>
                    {formatDate(submission.createdAt)}
                  </Text>
                </View>
                {submission.incidentKeyB64 && (
                  <View style={styles.keyIndicator}>
                    <Ionicons
                      name="key-outline"
                      size={14}
                      color={semantic.actionSecondary}
                    />
                    <Text style={styles.keyText}>Recovery key saved</Text>
                  </View>
                )}
              </View>
            ))
          )}
        </View>

        {/* Privacy Notice */}
        <View style={styles.privacyNotice}>
          <Ionicons
            name="information-circle-outline"
            size={18}
            color={semantic.textMuted}
          />
          <Text style={styles.privacyText}>
            Your evidence files and encryption keys are stored securely on this
            device only. Deleting your data will permanently remove all local
            records.
          </Text>
        </View>
      </ScrollView>

      {/* Delete Button - Fixed at bottom */}
      {hasData && (
        <View style={styles.deleteSection}>
          <Pressable
            style={({ pressed }) => [
              styles.deleteButton,
              pressed && styles.deleteButtonPressed,
              isDeleting && styles.deleteButtonDisabled,
            ]}
            onPress={handleDeleteAllData}
            disabled={isDeleting}
            accessibilityLabel="Delete all my data"
            accessibilityRole="button"
            accessibilityHint="Permanently removes all your data from this device"
          >
            {isDeleting ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="trash-outline" size={20} color="#FFFFFF" />
                <Text style={styles.deleteButtonText}>Delete All My Data</Text>
              </>
            )}
          </Pressable>
          <Text style={styles.deleteWarning}>
            This action is permanent and cannot be undone
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: semantic.surfacePrimary,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: semantic.surfacePrimary,
  },
  loadingText: {
    color: semantic.textMuted,
    marginTop: spacing.space3,
    fontSize: typography.sizeSm,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.space5,
    paddingBottom: spacing.space7,
  },
  title: {
    color: semantic.textPrimaryLight,
    fontSize: typography.sizeXl,
    lineHeight: typography.lineHeightXl,
    fontWeight: "700",
    marginBottom: spacing.space2,
  },
  subtitle: {
    color: semantic.textMuted,
    fontSize: typography.sizeSm,
    lineHeight: typography.lineHeightSm,
    marginBottom: spacing.space5,
  },
  section: {
    marginBottom: spacing.space5,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing.space3,
    gap: spacing.space2,
  },
  sectionTitle: {
    color: semantic.textPrimaryLight,
    fontSize: typography.sizeMd,
    fontWeight: "600",
  },
  summaryCard: {
    backgroundColor: "rgba(31, 111, 120, 0.1)",
    borderRadius: radii.md,
    padding: spacing.space4,
    borderWidth: 1,
    borderColor: "rgba(31, 111, 120, 0.3)",
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: spacing.space2,
  },
  summaryLabel: {
    color: semantic.textMuted,
    fontSize: typography.sizeSm,
  },
  summaryValue: {
    color: semantic.textPrimaryLight,
    fontSize: typography.sizeSm,
    fontWeight: "600",
    maxWidth: 140,
  },
  divider: {
    height: 1,
    backgroundColor: "rgba(107, 114, 128, 0.2)",
    marginVertical: spacing.space1,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.space1,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: semantic.stateSuccess,
  },
  statusText: {
    color: semantic.stateSuccess,
    fontSize: typography.sizeXs,
    fontWeight: "500",
  },
  submissionCard: {
    backgroundColor: "rgba(42, 46, 51, 0.5)",
    borderRadius: radii.md,
    padding: spacing.space4,
    marginBottom: spacing.space3,
    borderWidth: 1,
    borderColor: "rgba(107, 114, 128, 0.3)",
  },
  submissionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.space2,
  },
  submissionCategory: {
    color: semantic.textPrimaryLight,
    fontSize: typography.sizeMd,
    fontWeight: "600",
  },
  submissionStatus: {
    paddingHorizontal: spacing.space2,
    paddingVertical: spacing.space1,
    borderRadius: radii.sm,
    backgroundColor: "rgba(107, 114, 128, 0.3)",
  },
  statusUploaded: {
    backgroundColor: "rgba(31, 111, 120, 0.2)",
  },
  statusFailed: {
    backgroundColor: "rgba(180, 35, 24, 0.2)",
  },
  submissionStatusText: {
    color: semantic.textMuted,
    fontSize: typography.sizeXs,
    fontWeight: "500",
  },
  statusUploadedText: {
    color: semantic.stateSuccess,
  },
  statusFailedText: {
    color: semantic.stateError,
  },
  submissionSummary: {
    color: semantic.textMuted,
    fontSize: typography.sizeSm,
    lineHeight: typography.lineHeightSm,
    marginBottom: spacing.space2,
  },
  submissionMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.space1,
  },
  submissionDate: {
    color: semantic.textMuted,
    fontSize: typography.sizeXs,
  },
  keyIndicator: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.space1,
    marginTop: spacing.space2,
    paddingTop: spacing.space2,
    borderTopWidth: 1,
    borderTopColor: "rgba(107, 114, 128, 0.2)",
  },
  keyText: {
    color: semantic.actionSecondary,
    fontSize: typography.sizeXs,
  },
  emptyState: {
    paddingVertical: spacing.space5,
    backgroundColor: "rgba(42, 46, 51, 0.3)",
    borderRadius: radii.md,
  },
  privacyNotice: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.space2,
    padding: spacing.space3,
    backgroundColor: "rgba(107, 114, 128, 0.1)",
    borderRadius: radii.sm,
    marginBottom: spacing.space5,
  },
  privacyText: {
    flex: 1,
    color: semantic.textMuted,
    fontSize: typography.sizeXs,
    lineHeight: 18,
  },
  deleteSection: {
    padding: spacing.space5,
    paddingTop: spacing.space4,
    borderTopWidth: 1,
    borderTopColor: "rgba(107, 114, 128, 0.2)",
    backgroundColor: semantic.surfacePrimary,
  },
  deleteButton: {
    backgroundColor: semantic.stateError,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.space2,
    paddingVertical: spacing.space3,
    borderRadius: radii.md,
    minHeight: 48,
  },
  deleteButtonPressed: {
    opacity: 0.8,
  },
  deleteButtonDisabled: {
    opacity: 0.6,
  },
  deleteButtonText: {
    color: "#FFFFFF",
    fontSize: typography.sizeMd,
    fontWeight: "600",
  },
  deleteWarning: {
    color: semantic.textMuted,
    fontSize: typography.sizeXs,
    textAlign: "center",
    marginTop: spacing.space2,
  },
});
