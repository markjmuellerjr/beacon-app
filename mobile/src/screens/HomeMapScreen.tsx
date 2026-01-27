import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from "react-native";
import MapView, { Circle } from "react-native-maps";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import * as ImagePicker from "expo-image-picker";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types/navigation";
import { useReportDraft } from "../context/ReportDraftContext";
import { darkMapStyle } from "../theme/mapStyles";
import { getOrCreateDeviceId } from "../lib/storage/secureStore";
import { sendBeaconAlert, fetchBeaconAlerts } from "../api/client";
import { coarsenLocation } from "../lib/location/coarseLocation";
import { TooltipButton } from "../components/Tooltip";
import { BeaconConfirmModal } from "../components/BeaconConfirmModal";
import { useDialog } from "../context/DialogContext";

type Props = NativeStackScreenProps<RootStackParamList, "Home">;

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

const COLORS = {
  barLight: "rgba(245,245,245,0.9)",
  barDark: "rgba(20,20,20,0.9)",
  beacon: "#FF9F1C",
  beaconFill: "rgba(255, 159, 28, 0.15)",
  beaconStroke: "rgba(255, 159, 28, 0.6)",
  record: "#FF3B30",
  secondaryLight: "#FFFFFF",
  secondaryDark: "#2C2C2E",
  iconDark: "#1C1C1E",
};

// Display radius for beacon on map (~1 city block)
const BEACON_DISPLAY_RADIUS_METERS = 100;

export default function HomeMapScreen({ navigation }: Props) {
  const scheme = useColorScheme();
  const isDark = scheme === "dark";
  const { addMedia, clearMedia, resetDraft } = useReportDraft();
  const { showWarning, showSuccess, showError } = useDialog();
  const mapRef = useRef<MapView>(null);
  const [hasLocationPermission, setHasLocationPermission] = useState(false);
  const [beacons, setBeacons] = useState<BeaconAlert[]>([]);
  
  // Beacon confirmation modal state
  const [showBeaconModal, setShowBeaconModal] = useState(false);
  const [beaconModalData, setBeaconModalData] = useState<{
    intersection: string;
    publicLat: number;
    publicLng: number;
    cellId: string;
  } | null>(null);
  const [isSendingBeacon, setIsSendingBeacon] = useState(false);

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
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        return;
      }
      setHasLocationPermission(true);
      const current = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      // Animate map to user's current location (zoomed in ~1 mile view)
      mapRef.current?.animateToRegion(
        {
          latitude: current.coords.latitude,
          longitude: current.coords.longitude,
          latitudeDelta: 0.015,
          longitudeDelta: 0.015,
        },
        1000
      );
    })();

    // Load beacons on mount
    loadBeacons();
    
    // Refresh beacons every 60 seconds
    const interval = setInterval(loadBeacons, 60000);
    return () => clearInterval(interval);
  }, [loadBeacons]);

  const barBackground = isDark ? COLORS.barDark : COLORS.barLight;
  const secondaryButton = isDark ? COLORS.secondaryDark : COLORS.secondaryLight;
  const secondaryIcon = isDark ? "#FFFFFF" : COLORS.iconDark;
  const mapStyle = useMemo(() => (isDark ? darkMapStyle : undefined), [isDark]);

  const handleRecordPress = () => {
    resetDraft();
    navigation.navigate("ReportCapture", { defaultMode: "video" });
  };

  const handleListPress = () => {
    navigation.navigate("MapFeed", { sortBy: "distance" });
  };

  const handleUploadPress = async () => {
    resetDraft();
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showWarning(
        "Media Access Needed",
        "Allow access to your camera roll to upload evidence."
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All,
      allowsMultipleSelection: true,
      quality: 0.8,
      selectionLimit: 4,
    });

    if (result.canceled || !result.assets?.length) {
      return;
    }

    clearMedia();
    result.assets.forEach((asset, index) => {
      addMedia({
        uri: asset.uri,
        type: asset.type === "video" ? "video" : "photo",
        filename: asset.fileName ?? `${asset.type}-${index}-${Date.now()}`,
        mimeType: asset.mimeType ?? undefined,
        byteSize: asset.fileSize ?? undefined,
      });
    });

    navigation.navigate("ReportDetails");
  };

  const handleBeaconPress = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") {
      showWarning("Location Needed", "Enable location to send a beacon alert.");
      return;
    }

    const current = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    const [place] = await Location.reverseGeocodeAsync({
      latitude: current.coords.latitude,
      longitude: current.coords.longitude,
    });

    const intersection = buildIntersection(place);
    const coarse = coarsenLocation(
      current.coords.latitude,
      current.coords.longitude
    );
    
    // Show confirmation modal instead of sending immediately
    setBeaconModalData({
      intersection,
      publicLat: coarse.publicLat,
      publicLng: coarse.publicLng,
      cellId: coarse.cellId,
    });
    setShowBeaconModal(true);
  };

  const handleConfirmBeacon = async () => {
    if (!beaconModalData) return;
    
    setIsSendingBeacon(true);
    const payload = {
      radiusMiles: 2,
      intersection: beaconModalData.intersection,
      publicLat: beaconModalData.publicLat,
      publicLng: beaconModalData.publicLng,
      cellId: beaconModalData.cellId,
      createdAt: new Date().toISOString(),
    };

    try {
      const deviceId = await getOrCreateDeviceId();
      await sendBeaconAlert(payload, deviceId);
      setShowBeaconModal(false);
      setBeaconModalData(null);
      
      // Refresh beacons to show the new one
      await loadBeacons();
      
      showSuccess(
        "Beacon Sent",
        `Your beacon is now visible to nearby users.\n\nRadius: 2 miles\nLocation: ${beaconModalData.intersection}\n\nExpires in 24 hours.`
      );
    } catch (err) {
      showError(
        "Beacon Failed",
        err instanceof Error ? err.message : "Unable to send beacon."
      );
    } finally {
      setIsSendingBeacon(false);
    }
  };

  const handleCancelBeacon = () => {
    setShowBeaconModal(false);
    setBeaconModalData(null);
  };

  const handleHelpPress = () => {
    navigation.navigate("Onboarding");
  };

  const handleMyDataPress = () => {
    navigation.navigate("MyData");
  };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        showsUserLocation={hasLocationPermission}
        showsMyLocationButton
        customMapStyle={mapStyle}
        initialRegion={{
          latitude: 37.7749,
          longitude: -122.4194,
          latitudeDelta: 0.015,
          longitudeDelta: 0.015,
        }}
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
            fillColor={COLORS.beaconFill}
            strokeColor={COLORS.beaconStroke}
            strokeWidth={2}
          />
        ))}
      </MapView>
      
      {/* Top action buttons */}
      <View style={styles.topButtonsContainer}>
        <Pressable
          style={[styles.topButton, { backgroundColor: isDark ? COLORS.barDark : COLORS.barLight }]}
          onPress={handleMyDataPress}
          accessibilityLabel="My data and privacy settings"
          accessibilityRole="button"
        >
          <Ionicons name="person-circle-outline" size={24} color={secondaryIcon} accessibilityElementsHidden />
        </Pressable>
        <Pressable
          style={[styles.topButton, { backgroundColor: isDark ? COLORS.barDark : COLORS.barLight }]}
          onPress={handleHelpPress}
          accessibilityLabel="Help and onboarding guide"
          accessibilityRole="button"
        >
          <Ionicons name="help-circle-outline" size={24} color={secondaryIcon} accessibilityElementsHidden />
        </Pressable>
      </View>
      <View style={[styles.actionBar, { backgroundColor: barBackground }]}>
        <BlurView
          tint={isDark ? "dark" : "light"}
          intensity={Platform.OS === "ios" ? 60 : 40}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.actionRow}>
          <View style={styles.actionItem}>
            <TooltipButton
              style={[
                styles.secondaryButton,
                { backgroundColor: secondaryButton },
              ]}
              onPress={handleListPress}
              tooltipTitle="View Reports"
              tooltip="Browse anonymized incident reports from your community, sorted by distance from your location."
              tooltipPosition="top"
              accessibilityLabel="View nearby reports"
            >
              <Ionicons name="list" size={28} color={secondaryIcon} accessibilityElementsHidden />
            </TooltipButton>
          </View>

          <View style={[styles.actionItem, styles.primaryOffset]}>
            <TooltipButton
              style={[styles.primaryButton, { backgroundColor: COLORS.beacon }]}
              onPress={handleBeaconPress}
              tooltipTitle="Send Beacon Alert"
              tooltip="Anonymously alert nearby users within a 2-mile radius. Your exact location is never shared—only a coarsened intersection."
              tooltipPosition="top"
              accessibilityLabel="Send beacon alert to nearby users"
            >
              <Ionicons name="radio" size={36} color="#FFFFFF" accessibilityElementsHidden />
            </TooltipButton>
            <Text style={[styles.primaryLabel, { color: secondaryIcon }]} accessibilityElementsHidden>
              Beacon
            </Text>
          </View>

          <View style={[styles.actionItem, styles.primaryOffset]}>
            <TooltipButton
              style={[styles.primaryButton, { backgroundColor: COLORS.record }]}
              onPress={handleRecordPress}
              tooltipTitle="Record Evidence"
              tooltip="Capture video or photo evidence. Media stays on your phone until you submit. Max 45 seconds for video."
              tooltipPosition="top"
              accessibilityLabel="Record video or photo evidence"
            >
              <Ionicons name="videocam" size={36} color="#FFFFFF" accessibilityElementsHidden />
            </TooltipButton>
            <Text style={[styles.primaryLabel, { color: secondaryIcon }]} accessibilityElementsHidden>
              Record
            </Text>
          </View>

          <View style={styles.actionItem}>
            <TooltipButton
              style={[
                styles.secondaryButton,
                { backgroundColor: secondaryButton },
              ]}
              onPress={handleUploadPress}
              tooltipTitle="Upload from Gallery"
              tooltip="Upload existing photos or videos from your camera roll (up to 4 items). All media is protected before sending."
              tooltipPosition="top"
              accessibilityLabel="Upload media from gallery"
            >
              <Ionicons
                name="cloud-upload-outline"
                size={28}
                color={secondaryIcon}
                accessibilityElementsHidden
              />
            </TooltipButton>
          </View>
        </View>
        <Text style={[styles.hintText, { color: secondaryIcon }]}>
          Long-press any button for help
        </Text>
      </View>

      {/* Beacon Confirmation Modal */}
      <BeaconConfirmModal
        visible={showBeaconModal}
        intersection={beaconModalData?.intersection ?? "Unknown"}
        onConfirm={handleConfirmBeacon}
        onCancel={handleCancelBeacon}
        isLoading={isSendingBeacon}
      />
    </View>
  );
}

function buildIntersection(place?: Location.LocationGeocodedAddress) {
  if (!place) return "Unknown";
  const parts = [place.street, place.name, place.district, place.city].filter(
    (item, index, arr) => item && arr.indexOf(item) === index
  );
  return parts.length ? parts.join(" & ") : "Unknown";
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "black",
  },
  actionBar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 140,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  actionRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
    marginTop: -24,
  },
  actionItem: {
    alignItems: "center",
    marginHorizontal: 6,
  },
  primaryOffset: {
    transform: [{ translateY: -20 }],
  },
  primaryButton: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 4,
  },
  primaryLabel: {
    marginTop: 6,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: "600",
  },
  secondaryButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 2,
  },
  topButtonsContainer: {
    position: "absolute",
    top: 60,
    right: 16,
    flexDirection: "row",
    gap: 10,
  },
  topButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  hintText: {
    position: "absolute",
    bottom: 12,
    left: 0,
    right: 0,
    textAlign: "center",
    fontSize: 11,
    opacity: 0.6,
  },
});
