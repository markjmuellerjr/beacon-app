import React, { useEffect, useState, useRef, useCallback } from "react";
import { View, Text, StyleSheet, FlatList, Pressable } from "react-native";
import MapView, { Marker, Circle } from "react-native-maps";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types/navigation";
import { fetchIncidents, fetchBeaconAlerts } from "../api/client";
import { semantic, spacing, typography, radii } from "../theme/tokens";
import { SkeletonIncidentList } from "../components/Skeleton";
import { EmptyNearbyReports } from "../components/EmptyState";
import * as Location from "expo-location";

// Display radius for beacon on map (~1 city block)
const BEACON_DISPLAY_RADIUS_METERS = 100;

const BEACON_COLORS = {
  fill: "rgba(255, 159, 28, 0.12)",
  stroke: "rgba(255, 159, 28, 0.5)",
};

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

type IncidentWithDistance = PublicIncident & {
  distanceMeters?: number;
};

type BeaconAlert = {
  id: string;
  created_at: string;
  expires_at: string;
  intersection: string;
  public_lat: number;
  public_lng: number;
  cell_id: string;
  radius_miles: number;
};

export default function MapFeedScreen({ navigation, route }: Props) {
  const [incidents, setIncidents] = useState<IncidentWithDistance[]>([]);
  const [beacons, setBeacons] = useState<BeaconAlert[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [userLocation, setUserLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const mapRef = useRef<MapView>(null);

  // Fetch active beacons
  const loadBeacons = useCallback(async () => {
    try {
      const data = await fetchBeaconAlerts({ limit: 50 });
      setBeacons(data.beacons);
    } catch (err) {
      console.error("Failed to fetch beacons:", err);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        // Always request location for geo-sorting
        const { status } = await Location.requestForegroundPermissionsAsync();
        let currentCoords: { latitude: number; longitude: number } | null = null;
        
        if (status === "granted") {
          const current = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          currentCoords = {
            latitude: current.coords.latitude,
            longitude: current.coords.longitude,
          };
          if (isMounted) {
            setUserLocation(currentCoords);
          }
        }

        const data = await fetchIncidents({ limit: 100 });
        let list: IncidentWithDistance[] = data.incidents ?? [];

        // Always sort by distance when user location is available
        if (currentCoords) {
          list = [...list].map((incident) => ({
            ...incident,
            distanceMeters: distanceMeters(
              currentCoords!.latitude,
              currentCoords!.longitude,
              incident.public_lat,
              incident.public_lng
            ),
          })).sort((a, b) => (a.distanceMeters ?? Infinity) - (b.distanceMeters ?? Infinity));
        }

        if (isMounted) {
          setIncidents(list);
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : "Failed to load.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    })();

    // Load beacons
    loadBeacons();

    return () => {
      isMounted = false;
    };
  }, [loadBeacons]);

  // Center map on user location when available
  useEffect(() => {
    if (userLocation && mapRef.current) {
      mapRef.current.animateToRegion(
        {
          latitude: userLocation.latitude,
          longitude: userLocation.longitude,
          latitudeDelta: 0.15,
          longitudeDelta: 0.15,
        },
        500
      );
    }
  }, [userLocation]);

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={{
          latitude: userLocation?.latitude ?? 37.7749,
          longitude: userLocation?.longitude ?? -122.4194,
          latitudeDelta: 0.15,
          longitudeDelta: 0.15,
        }}
        showsUserLocation={true}
        showsMyLocationButton={true}
      >
        {/* Render beacon alert circles - small radius showing beacon origin */}
        {beacons.map((beacon) => (
          <Circle
            key={beacon.id}
            center={{
              latitude: beacon.public_lat,
              longitude: beacon.public_lng,
            }}
            radius={BEACON_DISPLAY_RADIUS_METERS}
            fillColor={BEACON_COLORS.fill}
            strokeColor={BEACON_COLORS.stroke}
            strokeWidth={2}
          />
        ))}
        {/* Render incident markers */}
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
        <Text style={styles.listTitle}>Nearby Reports</Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {isLoading ? (
          <SkeletonIncidentList />
        ) : (
          <FlatList
            data={incidents}
            keyExtractor={(item) => item.id}
            ListEmptyComponent={<EmptyNearbyReports />}
            contentContainerStyle={incidents.length === 0 ? styles.emptyList : undefined}
            renderItem={({ item }) => (
              <Pressable
                style={styles.card}
                onPress={() =>
                  navigation.navigate("IncidentPublicDetail", {
                    incidentId: item.id,
                  })
                }
                accessibilityLabel={`${item.category} incident: ${item.summary}${item.distanceMeters != null ? `, ${formatDistance(item.distanceMeters)}` : ""}`}
                accessibilityRole="button"
                accessibilityHint="Double tap to view incident details"
              >
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>{item.category}</Text>
                  {item.distanceMeters != null && (
                    <Text style={styles.cardDistance}>
                      {formatDistance(item.distanceMeters)}
                    </Text>
                  )}
                </View>
                <Text style={styles.cardSummary}>{item.summary}</Text>
                <Text style={styles.cardMeta}>
                  {new Date(item.created_at).toLocaleString()}
                </Text>
              </Pressable>
            )}
          />
        )}
      </View>
    </View>
  );
}

function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)}m away`;
  }
  const km = meters / 1000;
  if (km < 10) {
    return `${km.toFixed(1)}km away`;
  }
  return `${Math.round(km)}km away`;
}

function distanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
) {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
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
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.space1,
  },
  cardTitle: {
    color: semantic.textPrimaryLight,
    fontWeight: "600",
    fontSize: typography.sizeMd,
    lineHeight: typography.lineHeightMd,
    flex: 1,
  },
  cardDistance: {
    color: "#FF9F1C",
    fontWeight: "600",
    fontSize: typography.sizeSm,
    lineHeight: typography.lineHeightSm,
    marginLeft: spacing.space2,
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
  emptyList: {
    flexGrow: 1,
  },
});
