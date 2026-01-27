import React, { useEffect, useState, useCallback, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Switch,
} from "react-native";
import * as Location from "expo-location";
import MapView, { Marker, Circle } from "react-native-maps";
import { Ionicons } from "@expo/vector-icons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types/navigation";
import { coarsenLocation } from "../lib/location/coarseLocation";
import { useReportDraft } from "../context/ReportDraftContext";
import { sendBeaconAlert, fetchBeaconAlerts } from "../api/client";
import { getOrCreateDeviceId } from "../lib/storage/secureStore";
import { semantic, spacing, typography, radii, colors } from "../theme/tokens";

type Props = NativeStackScreenProps<RootStackParamList, "ReportLocation">;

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

// Display radius for beacon on map (~1/4 mile)
const BEACON_DISPLAY_RADIUS_METERS = 400;

function buildIntersection(place?: Location.LocationGeocodedAddress) {
  if (!place) return "Unknown";
  const parts = [place.street, place.name, place.district, place.city].filter(
    (item, index, arr) => item && arr.indexOf(item) === index
  );
  return parts.length ? parts.join(" & ") : "Unknown";
}

export default function ReportLocationScreen({ navigation }: Props) {
  const { setCoarseLocation, setExactLocation } = useReportDraft();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [publicLocation, setPublicLocation] = useState<{
    publicLat: number;
    publicLng: number;
    cellId: string;
    gridSizeM: number;
  } | null>(null);
  const [intersection, setIntersection] = useState<string>("");

  // Beacon state
  const [existingBeacon, setExistingBeacon] = useState<BeaconAlert | null>(null);
  const [createNewBeacon, setCreateNewBeacon] = useState(true);
  const [isCreatingBeacon, setIsCreatingBeacon] = useState(false);
  const [beaconCreated, setBeaconCreated] = useState(false);

  // Use refs to avoid dependency issues with context functions
  const setCoarseLocationRef = useRef(setCoarseLocation);
  const setExactLocationRef = useRef(setExactLocation);
  setCoarseLocationRef.current = setCoarseLocation;
  setExactLocationRef.current = setExactLocation;

  const loadLocation = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      setError("Location permission denied.");
      setIsLoading(false);
      return;
    }

    try {
      const current = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      // Get human-readable address
      const [place] = await Location.reverseGeocodeAsync({
        latitude: current.coords.latitude,
        longitude: current.coords.longitude,
      });
      setIntersection(buildIntersection(place));

      const coarse = coarsenLocation(
        current.coords.latitude,
        current.coords.longitude
      );

      setExactLocationRef.current({
        lat: current.coords.latitude,
        lng: current.coords.longitude,
        accuracyM: current.coords.accuracy ?? undefined,
      });
      setCoarseLocationRef.current(coarse);
      setPublicLocation(coarse);

      // Check for existing beacons in this cell
      const { beacons } = await fetchBeaconAlerts({ cellIds: [coarse.cellId] });
      if (beacons.length > 0) {
        setExistingBeacon(beacons[0] as BeaconAlert);
        setCreateNewBeacon(false); // Default to joining existing beacon
      }
    } catch (err) {
      console.error("Location error:", err);
      setError("Failed to get your location. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Load location on mount only
  useEffect(() => {
    loadLocation();
  }, [loadLocation]);

  const handleNext = async () => {
    if (!publicLocation) return;

    // Create beacon if user opted in and there's no existing beacon (or they want a new one)
    if (createNewBeacon && !beaconCreated) {
      setIsCreatingBeacon(true);
      try {
        const deviceId = await getOrCreateDeviceId();
        await sendBeaconAlert(
          {
            radiusMiles: 2,
            intersection: intersection || "Unknown",
            publicLat: publicLocation.publicLat,
            publicLng: publicLocation.publicLng,
            cellId: publicLocation.cellId,
            createdAt: new Date().toISOString(),
          },
          deviceId
        );
        setBeaconCreated(true);
      } catch (err) {
        console.error("Failed to create beacon:", err);
        // Continue anyway - the report is more important than the beacon
      } finally {
        setIsCreatingBeacon(false);
      }
    }

    navigation.navigate("ReportReviewSubmit");
  };

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.beaconGold} />
        <Text style={styles.loadingText}>Getting your location...</Text>
      </View>
    );
  }

  if (error || !publicLocation) {
    return (
      <View style={styles.centered}>
        <Ionicons name="location-outline" size={48} color={semantic.stateError} />
        <Text style={styles.errorText}>{error ?? "Unable to load location."}</Text>
        <Pressable
          style={styles.retryButton}
          onPress={loadLocation}
          accessibilityLabel="Retry getting location"
          accessibilityRole="button"
        >
          <Text style={styles.retryButtonText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Location & Beacon</Text>
      <Text style={styles.notice}>
        Your public location is approximate for safety (~1/4 mile).
      </Text>

      <MapView
        style={styles.map}
        initialRegion={{
          latitude: publicLocation.publicLat,
          longitude: publicLocation.publicLng,
          latitudeDelta: 0.015,
          longitudeDelta: 0.015,
        }}
      >
        {/* Show existing beacon area if present */}
        {existingBeacon && (
          <Circle
            center={{
              latitude: existingBeacon.public_lat,
              longitude: existingBeacon.public_lng,
            }}
            radius={BEACON_DISPLAY_RADIUS_METERS}
            fillColor="rgba(255, 159, 28, 0.15)"
            strokeColor="rgba(255, 159, 28, 0.6)"
            strokeWidth={2}
          />
        )}

        {/* User's public location marker */}
        <Marker
          coordinate={{
            latitude: publicLocation.publicLat,
            longitude: publicLocation.publicLng,
          }}
          title="Your Report Location"
        />

        {/* Show beacon marker if one exists */}
        {existingBeacon && (
          <Marker
            coordinate={{
              latitude: existingBeacon.public_lat,
              longitude: existingBeacon.public_lng,
            }}
            title="Active Beacon"
            description={existingBeacon.intersection}
            pinColor={colors.beaconGold}
          />
        )}
      </MapView>

      {/* Beacon section */}
      <View style={styles.beaconSection}>
        {existingBeacon ? (
          <>
            <View style={styles.beaconHeader}>
              <Ionicons name="radio" size={20} color={colors.beaconGold} />
              <Text style={styles.beaconTitle}>Active Beacon Nearby</Text>
            </View>
            <Text style={styles.beaconDescription}>
              There's already an active beacon at {existingBeacon.intersection}.
              Your report will help document this area.
            </Text>
            <View style={styles.beaconToggle}>
              <Text style={styles.toggleLabel}>Create a new beacon anyway</Text>
              <Switch
                value={createNewBeacon}
                onValueChange={setCreateNewBeacon}
                trackColor={{ false: "rgba(255,255,255,0.2)", true: colors.civicTeal }}
                thumbColor={createNewBeacon ? colors.beaconGold : "#f4f3f4"}
              />
            </View>
          </>
        ) : (
          <>
            <View style={styles.beaconHeader}>
              <Ionicons name="radio-outline" size={20} color={colors.beaconGold} />
              <Text style={styles.beaconTitle}>Create Beacon Alert</Text>
            </View>
            <Text style={styles.beaconDescription}>
              No active beacons in this area. Creating one will notify nearby users
              that something is happening at {intersection || "this location"}.
            </Text>
            <View style={styles.beaconToggle}>
              <Text style={styles.toggleLabel}>Send beacon to nearby users</Text>
              <Switch
                value={createNewBeacon}
                onValueChange={setCreateNewBeacon}
                trackColor={{ false: "rgba(255,255,255,0.2)", true: colors.civicTeal }}
                thumbColor={createNewBeacon ? colors.beaconGold : "#f4f3f4"}
              />
            </View>
            {createNewBeacon && (
              <View style={styles.beaconNote}>
                <Ionicons name="notifications-outline" size={14} color={semantic.textMuted} />
                <Text style={styles.beaconNoteText}>
                  Push notification will be sent to users within 2 miles
                </Text>
              </View>
            )}
          </>
        )}
      </View>

      <View style={styles.meta}>
        <Text style={styles.metaText}>Area: {publicLocation.cellId}</Text>
        {intersection && (
          <Text style={styles.metaText}>Near: {intersection}</Text>
        )}
      </View>

      <Pressable
        style={[styles.button, isCreatingBeacon && styles.buttonDisabled]}
        onPress={handleNext}
        disabled={isCreatingBeacon}
        accessibilityLabel={
          isCreatingBeacon
            ? "Creating beacon..."
            : createNewBeacon
            ? "Continue and send beacon alert"
            : "Continue to review"
        }
        accessibilityRole="button"
      >
        {isCreatingBeacon ? (
          <View style={styles.buttonContent}>
            <ActivityIndicator size="small" color={semantic.textPrimaryDark} />
            <Text style={styles.buttonText}>Creating Beacon...</Text>
          </View>
        ) : (
          <View style={styles.buttonContent}>
            {createNewBeacon && !existingBeacon && (
              <Ionicons name="radio" size={18} color={semantic.textPrimaryDark} />
            )}
            <Text style={styles.buttonText}>
              {createNewBeacon && !existingBeacon
                ? "Continue & Send Beacon"
                : "Next: Review"}
            </Text>
          </View>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: semantic.surfacePrimary,
  },
  title: {
    color: semantic.textPrimaryLight,
    fontSize: typography.sizeLg,
    lineHeight: typography.lineHeightLg,
    fontWeight: "700",
    padding: spacing.space4,
    paddingBottom: spacing.space2,
  },
  notice: {
    color: semantic.textMuted,
    paddingHorizontal: spacing.space4,
    paddingBottom: spacing.space2,
    fontSize: typography.sizeSm,
    lineHeight: typography.lineHeightSm,
  },
  map: {
    flex: 1,
  },
  beaconSection: {
    backgroundColor: "rgba(255,255,255,0.05)",
    margin: spacing.space3,
    padding: spacing.space4,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: "rgba(255, 159, 28, 0.3)",
  },
  beaconHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.space2,
    marginBottom: spacing.space2,
  },
  beaconTitle: {
    color: semantic.textPrimaryLight,
    fontSize: typography.sizeMd,
    fontWeight: "600",
  },
  beaconDescription: {
    color: semantic.textMuted,
    fontSize: typography.sizeSm,
    lineHeight: typography.lineHeightSm,
    marginBottom: spacing.space3,
  },
  beaconToggle: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  toggleLabel: {
    color: semantic.textPrimaryLight,
    fontSize: typography.sizeSm,
    flex: 1,
  },
  beaconNote: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.space2,
    marginTop: spacing.space2,
    paddingTop: spacing.space2,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.1)",
  },
  beaconNoteText: {
    color: semantic.textMuted,
    fontSize: typography.sizeXs,
    flex: 1,
  },
  meta: {
    paddingHorizontal: spacing.space4,
    paddingVertical: spacing.space2,
    backgroundColor: semantic.surfacePrimary,
  },
  metaText: {
    color: semantic.textMuted,
    fontSize: typography.sizeSm,
    lineHeight: typography.lineHeightSm,
  },
  button: {
    backgroundColor: semantic.actionPrimary,
    paddingVertical: spacing.space3,
    margin: spacing.space4,
    marginTop: spacing.space2,
    borderRadius: radii.md,
    alignItems: "center",
    minHeight: 44,
    justifyContent: "center",
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.space2,
  },
  buttonText: {
    color: semantic.textPrimaryDark,
    fontWeight: "600",
    fontSize: typography.sizeMd,
    lineHeight: typography.lineHeightMd,
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.space5,
    backgroundColor: semantic.surfacePrimary,
  },
  loadingText: {
    color: semantic.textMuted,
    marginTop: spacing.space3,
    fontSize: typography.sizeMd,
  },
  errorText: {
    color: semantic.textPrimaryLight,
    textAlign: "center",
    fontSize: typography.sizeMd,
    lineHeight: typography.lineHeightMd,
    marginTop: spacing.space3,
  },
  retryButton: {
    marginTop: spacing.space4,
    backgroundColor: semantic.actionPrimary,
    paddingVertical: spacing.space3,
    paddingHorizontal: spacing.space5,
    borderRadius: radii.md,
    minHeight: 44,
    justifyContent: "center",
  },
  retryButtonText: {
    color: semantic.textPrimaryDark,
    fontWeight: "600",
    fontSize: typography.sizeMd,
  },
});
