import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, FlatList, Pressable, Alert } from "react-native";
import * as FileSystem from "expo-file-system";
import { SubmissionRecord } from "../types/report";
import { loadSubmissions } from "../lib/storage/secureStore";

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
            <Text style={styles.cardMeta}>{item.status.toUpperCase()}</Text>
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
    padding: 24,
    backgroundColor: "#0b0f1a",
  },
  title: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 16,
  },
  card: {
    backgroundColor: "#111827",
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
  },
  cardTitle: {
    color: "#fff",
    fontWeight: "600",
  },
  cardSummary: {
    color: "#cbd5f5",
    marginBottom: 6,
  },
  cardMeta: {
    color: "#94a3b8",
    fontSize: 12,
    marginBottom: 6,
  },
  error: {
    color: "#f87171",
    marginBottom: 6,
  },
  exportButton: {
    backgroundColor: "#1f2937",
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: "center",
  },
  exportText: {
    color: "#cbd5f5",
    fontSize: 12,
  },
});
