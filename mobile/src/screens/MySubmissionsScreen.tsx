import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, FlatList, Pressable } from "react-native";
import { File, Paths } from "expo-file-system/next";
import { SubmissionRecord } from "../types/report";
import { loadSubmissions } from "../lib/storage/secureStore";
import { useDialog } from "../context/DialogContext";
import { semantic, spacing, typography, radii } from "../theme/tokens";
import { SkeletonSubmissionsList } from "../components/Skeleton";
import { EmptySubmissions } from "../components/EmptyState";

export default function MySubmissionsScreen() {
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { showWarning, showSuccess } = useDialog();

  useEffect(() => {
    (async () => {
      try {
        const list = await loadSubmissions();
        setSubmissions(list);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const handleExport = async (item: SubmissionRecord) => {
    if (!item.incidentKeyB64) {
      showWarning(
        "Missing Key",
        "Recovery key not saved for this report."
      );
      return;
    }
    const payload = {
      incidentId: item.id,
      incidentKeyB64: item.incidentKeyB64,
      createdAt: item.createdAt,
    };
    const targetFile = new File(Paths.document, `beacon-${item.id}.json`);
    targetFile.write(JSON.stringify(payload));
    showSuccess("Exported", `Saved to ${targetFile.uri}`);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>My Submissions</Text>
      {isLoading ? (
        <SkeletonSubmissionsList />
      ) : (
        <FlatList
          data={submissions}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={<EmptySubmissions />}
          contentContainerStyle={submissions.length === 0 ? styles.emptyList : undefined}
          renderItem={({ item }) => (
            <View style={styles.card} accessibilityRole="article">
              <Text style={styles.cardTitle} accessibilityRole="header">{item.category}</Text>
              <Text style={styles.cardSummary}>{item.summary}</Text>
              <Text style={styles.cardMeta} accessibilityLabel={`Status: ${item.status}`}>Status: {item.status}</Text>
              {item.errorMessage ? (
                <Text style={styles.error} accessibilityRole="alert">{item.errorMessage}</Text>
              ) : null}
              <Pressable
                style={styles.exportButton}
                onPress={() => handleExport(item)}
                accessibilityLabel={`Export evidence for ${item.category} incident`}
                accessibilityRole="button"
                accessibilityHint="Save the evidence file to your device"
              >
                <Text style={styles.exportText}>Export Evidence</Text>
              </Pressable>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.space5,
    backgroundColor: semantic.surfacePrimary,
  },
  title: {
    color: semantic.textPrimaryLight,
    fontSize: typography.sizeLg,
    lineHeight: typography.lineHeightLg,
    fontWeight: "700",
    marginBottom: spacing.space4,
  },
  card: {
    backgroundColor: semantic.surfacePrimary,
    padding: spacing.space3,
    borderRadius: radii.md,
    marginBottom: spacing.space3,
    borderWidth: 1,
    borderColor: semantic.textMuted,
  },
  cardTitle: {
    color: semantic.textPrimaryLight,
    fontWeight: "600",
    fontSize: typography.sizeMd,
    lineHeight: typography.lineHeightMd,
  },
  cardSummary: {
    color: semantic.textMuted,
    marginBottom: spacing.space2,
    fontSize: typography.sizeSm,
    lineHeight: typography.lineHeightSm,
  },
  cardMeta: {
    color: semantic.textMuted,
    fontSize: typography.sizeXs,
    lineHeight: typography.lineHeightSm,
    marginBottom: spacing.space2,
  },
  error: {
    color: semantic.stateError,
    marginBottom: spacing.space2,
    fontSize: typography.sizeSm,
    lineHeight: typography.lineHeightSm,
  },
  exportButton: {
    borderWidth: 1,
    borderColor: semantic.actionSecondary,
    paddingVertical: spacing.space2,
    borderRadius: radii.sm,
    alignItems: "center",
    minHeight: 44,
    justifyContent: "center",
  },
  exportText: {
    color: semantic.actionSecondary,
    fontSize: typography.sizeSm,
    lineHeight: typography.lineHeightSm,
    fontWeight: "600",
  },
  emptyList: {
    flexGrow: 1,
  },
});
