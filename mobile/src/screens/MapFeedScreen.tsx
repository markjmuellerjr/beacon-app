import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, FlatList, Pressable } from "react-native";
import MapView, { Marker } from "react-native-maps";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types/navigation";
import { fetchIncidents } from "../api/client";
import { semantic, spacing, typography, radii } from "../theme/tokens";

type Props = NativeStackScreenProps<RootStackParamList, "MapFeed">;

type PublicIncident = {
  id: string;
  created_at: string;
  category: string;
  summary: string;
  public_lat: number;
  public_lng: number;
  cell_id: string;
};

export default function MapFeedScreen({ navigation }: Props) {
  const [incidents, setIncidents] = useState<PublicIncident[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await fetchIncidents({ limit: 100 });
        setIncidents(data.incidents ?? []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load.");
      }
    })();
  }, []);

  const first = incidents[0];

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        initialRegion={{
          latitude: first?.public_lat ?? 37.7749,
          longitude: first?.public_lng ?? -122.4194,
          latitudeDelta: 0.2,
          longitudeDelta: 0.2,
        }}
      >
        {incidents.map((incident) => (
          <Marker
            key={incident.id}
            coordinate={{
              latitude: incident.public_lat,
              longitude: incident.public_lng,
            }}
            title={incident.category}
            description={incident.summary}
            onPress={() =>
              navigation.navigate("IncidentPublicDetail", {
                incidentId: incident.id,
              })
            }
          />
        ))}
      </MapView>
      <View style={styles.listContainer}>
        <Text style={styles.listTitle}>Recent Reports</Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <FlatList
          data={incidents}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <Pressable
              style={styles.card}
              onPress={() =>
                navigation.navigate("IncidentPublicDetail", {
                  incidentId: item.id,
                })
              }
            >
              <Text style={styles.cardTitle}>{item.category}</Text>
              <Text style={styles.cardSummary}>{item.summary}</Text>
              <Text style={styles.cardMeta}>
                {new Date(item.created_at).toLocaleString()}
              </Text>
            </Pressable>
          )}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: semantic.surfacePrimary,
  },
  map: {
    flex: 1,
  },
  listContainer: {
    flex: 1,
    padding: spacing.space4,
    backgroundColor: semantic.surfacePrimary,
  },
  listTitle: {
    color: semantic.textPrimaryLight,
    fontSize: typography.sizeLg,
    lineHeight: typography.lineHeightLg,
    fontWeight: "600",
    marginBottom: spacing.space2,
  },
  card: {
    backgroundColor: semantic.surfacePrimary,
    padding: spacing.space3,
    borderRadius: radii.md,
    marginBottom: spacing.space3,
    borderWidth: 1,
    borderColor: semantic.textMuted,
    minHeight: 44,
  },
  cardTitle: {
    color: semantic.textPrimaryLight,
    fontWeight: "600",
    marginBottom: spacing.space1,
    fontSize: typography.sizeMd,
    lineHeight: typography.lineHeightMd,
  },
  cardSummary: {
    color: semantic.textMuted,
    marginBottom: spacing.space1,
    fontSize: typography.sizeSm,
    lineHeight: typography.lineHeightSm,
  },
  cardMeta: {
    color: semantic.textMuted,
    fontSize: typography.sizeXs,
    lineHeight: typography.lineHeightSm,
  },
  error: {
    color: semantic.stateError,
    marginBottom: spacing.space2,
    fontSize: typography.sizeSm,
    lineHeight: typography.lineHeightSm,
  },
});
