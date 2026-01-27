import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from "react-native";
import MapView from "react-native-maps";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import * as ImagePicker from "expo-image-picker";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types/navigation";
import { useReportDraft } from "../context/ReportDraftContext";
import { darkMapStyle } from "../theme/mapStyles";
import { getOrCreateDeviceId } from "../lib/storage/secureStore";
import { sendBeaconAlert } from "../api/client";
import { coarsenLocation } from "../lib/location/coarseLocation";

type Props = NativeStackScreenProps<RootStackParamList, "Home">;

const COLORS = {
  barLight: "rgba(245,245,245,0.9)",
  barDark: "rgba(20,20,20,0.9)",
  beacon: "#FF9F1C",
  record: "#FF3B30",
  secondaryLight: "#FFFFFF",
  secondaryDark: "#2C2C2E",
  iconDark: "#1C1C1E",
};

export default function HomeMapScreen({ navigation }: Props) {
  const scheme = useColorScheme();
  const isDark = scheme === "dark";
  const { addMedia, clearMedia, resetDraft } = useReportDraft();
  const mapRef = useRef<MapView>(null);
  const [hasLocationPermission, setHasLocationPermission] = useState(false);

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
      // Animate map to user's current location
      mapRef.current?.animateToRegion(
        {
          latitude: current.coords.latitude,
          longitude: current.coords.longitude,
          latitudeDelta: 0.08,
          longitudeDelta: 0.08,
        },
        1000
      );
    })();
  }, []);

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
      Alert.alert(
        "Media access needed",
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
      Alert.alert("Location needed", "Enable location to send a beacon alert.");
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
    const payload = {
      radiusMiles: 5,
      intersection,
      publicLat: coarse.publicLat,
      publicLng: coarse.publicLng,
      cellId: coarse.cellId,
      createdAt: new Date().toISOString(),
    };

    try {
      const deviceId = await getOrCreateDeviceId();
      await sendBeaconAlert(payload, deviceId);
      Alert.alert(
        "Beacon sent",
        `Alert radius: 5 miles\nNearest intersection: ${intersection}`
      );
    } catch (err) {
      Alert.alert(
        "Beacon failed",
        err instanceof Error ? err.message : "Unable to send beacon."
      );
    }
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
          latitudeDelta: 0.08,
          longitudeDelta: 0.08,
        }}
      />
      <View style={[styles.actionBar, { backgroundColor: barBackground }]}>
        <BlurView
          tint={isDark ? "dark" : "light"}
          intensity={Platform.OS === "ios" ? 60 : 40}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.actionRow}>
          <View style={styles.actionItem}>
            <Pressable
              style={[
                styles.secondaryButton,
                { backgroundColor: secondaryButton },
              ]}
              onPress={handleListPress}
            >
              <Ionicons name="list" size={14} color={secondaryIcon} />
            </Pressable>
          </View>

          <View style={[styles.actionItem, styles.primaryOffset]}>
            <Pressable
              style={[styles.primaryButton, { backgroundColor: COLORS.beacon }]}
              onPress={handleBeaconPress}
            >
              <Ionicons name="radio" size={24} color="#FFFFFF" />
            </Pressable>
            <Text style={[styles.primaryLabel, { color: secondaryIcon }]}>
              Beacon
            </Text>
          </View>

          <View style={[styles.actionItem, styles.primaryOffset]}>
            <Pressable
              style={[styles.primaryButton, { backgroundColor: COLORS.record }]}
              onPress={handleRecordPress}
            >
              <Ionicons name="videocam" size={24} color="#FFFFFF" />
            </Pressable>
            <Text style={[styles.primaryLabel, { color: secondaryIcon }]}>
              Record
            </Text>
          </View>

          <View style={styles.actionItem}>
            <Pressable
              style={[
                styles.secondaryButton,
                { backgroundColor: secondaryButton },
              ]}
              onPress={handleUploadPress}
            >
              <Ionicons
                name="cloud-upload-outline"
                size={14}
                color={secondaryIcon}
              />
            </Pressable>
          </View>
        </View>
      </View>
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
    height: 88,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: "hidden",
  },
  actionRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  actionItem: {
    alignItems: "center",
    marginHorizontal: 12,
  },
  primaryOffset: {
    transform: [{ translateY: -6 }],
  },
  primaryButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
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
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 2,
  },
});
