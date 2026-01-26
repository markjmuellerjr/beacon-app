import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ActivityIndicator } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types/navigation";
import { fetchIncidents } from "../api/client";
import { semantic, spacing, typography } from "../theme/tokens";

type Props = NativeStackScreenProps<
  RootStackParamList,
  "IncidentPublicDetail"
>;

type PublicIncident = {
  id: string;
  created_at: string;
  category: string;
  summary: string;
  public_lat: number;
  public_lng: number;
  cell_id: string;
};

export default function IncidentPublicDetailScreen({ route }: Props) {
  const { incidentId } = route.params;
  const [incident, setIncident] = useState<PublicIncident | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await fetchIncidents({ id: incidentId, limit: 1 });
        setIncident(data.incidents?.[0] ?? null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load.");
      }
    })();
  }, [incidentId]);

  if (!incident && !error) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator />
      </View>
    );
  }

  if (error || !incident) {
    return (
      <View style={styles.centered}>
        <Text style={styles.text}>{error ?? "Incident not found."}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{incident.category}</Text>
      <Text style={styles.summary}>{incident.summary}</Text>
      <Text style={styles.meta}>
        Reported: {new Date(incident.created_at).toLocaleString()}
      </Text>
      <Text style={styles.meta}>Cell ID: {incident.cell_id}</Text>
      <Text style={styles.notice}>
        Exact location and evidence are encrypted and never shared publicly.
      </Text>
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
    marginBottom: spacing.space2,
  },
  summary: {
    color: semantic.textMuted,
    fontSize: typography.sizeMd,
    lineHeight: typography.lineHeightMd,
    marginBottom: spacing.space4,
  },
  meta: {
    color: semantic.textMuted,
    marginBottom: spacing.space2,
    fontSize: typography.sizeSm,
    lineHeight: typography.lineHeightSm,
  },
  notice: {
    color: semantic.textMuted,
    marginTop: spacing.space4,
    fontSize: typography.sizeSm,
    lineHeight: typography.lineHeightSm,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.space5,
    backgroundColor: semantic.surfacePrimary,
  },
  text: {
    color: semantic.textPrimaryLight,
    fontSize: typography.sizeMd,
    lineHeight: typography.lineHeightMd,
  },
});
