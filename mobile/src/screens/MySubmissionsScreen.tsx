import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, FlatList, Pressable, Alert } from "react-native";
import * as FileSystem from "expo-file-system";
import { SubmissionRecord } from "../types/report";
import { loadSubmissions } from "../lib/storage/secureStore";
import { semantic, spacing, typography, radii } from "../theme/tokens";

export default function MySubmissionsScreen() {
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);

  useEffect(() => {
    (async () => {
      const list = await loadSubmissions();
      setSubmissions(list);
    })();
  }, []);

  const handleExport = async (item: SubmissionRecord) => {
    if (!item.incidentKeyB64) {
      Alert.alert(
        "Missing key",
        "Encrypted key not stored for this incident."
      );
      return;
    }
    const payload = {
      incidentId: item.id,
      incidentKeyB64: item.incidentKeyB64,
      createdAt: item.createdAt,
    };
    const target = `${FileSystem.documentDirectory}beacon-${item.id}.json`;
    await FileSystem.writeAsStringAsync(target, JSON.stringify(payload), {
      encoding: FileSystem.EncodingType.UTF8,
    });
    Alert.alert("Exported", `Saved to ${target}`);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>My Submissions</Text>
      <FlatList
        data={submissions}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{item.category}</Text>
            <Text style={styles.cardSummary}>{item.summary}</Text>
            <Text style={styles.cardMeta}>Status: {item.status}</Text>
            {item.errorMessage ? (
              <Text style={styles.error}>{item.errorMessage}</Text>
            ) : null}
            <Pressable
              style={styles.exportButton}
              onPress={() => handleExport(item)}
            >
              <Text style={styles.exportText}>Export Encrypted Package</Text>
            </Pressable>
          </View>
        )}
      />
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
});
