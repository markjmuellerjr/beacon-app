import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from "react-native";
import * as Location from "expo-location";
import MapView, { Marker } from "react-native-maps";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types/navigation";
import { coarsenLocation } from "../lib/location/coarseLocation";
import { useReportDraft } from "../context/ReportDraftContext";

type Props = NativeStackScreenProps<RootStackParamList, "ReportLocation">;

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

  useEffect(() => {
    (async () => {
      setIsLoading(true);
      setError(null);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setError("Location permission denied.");
        setIsLoading(false);
        return;
      }

      const current = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const coarse = coarsenLocation(
        current.coords.latitude,
        current.coords.longitude
      );

      setExactLocation({
        lat: current.coords.latitude,
        lng: current.coords.longitude,
        accuracyM: current.coords.accuracy ?? undefined,
      });
      setCoarseLocation(coarse);
      setPublicLocation(coarse);
      setIsLoading(false);
    })();
  }, [setCoarseLocation, setExactLocation]);

  const handleNext = () => {
    navigation.navigate("ReportReviewSubmit");
  };

  if (isLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator />
      </View>
    );
  }

  if (error || !publicLocation) {
    return (
      <View style={styles.centered}>
        <Text style={styles.text}>{error ?? "Unable to load location."}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Public Location Preview</Text>
      <Text style={styles.notice}>
        Public location is approximate for safety (about 1/4 mile).
      </Text>
      <MapView
        style={styles.map}
        initialRegion={{
          latitude: publicLocation.publicLat,
          longitude: publicLocation.publicLng,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }}
      >
        <Marker
          coordinate={{
            latitude: publicLocation.publicLat,
            longitude: publicLocation.publicLng,
          }}
          title="Public Pin"
        />
      </MapView>
      <View style={styles.meta}>
        <Text style={styles.metaText}>Cell ID: {publicLocation.cellId}</Text>
      </View>
      <Pressable style={styles.button} onPress={handleNext}>
        <Text style={styles.buttonText}>Next: Review</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0b0f1a",
  },
  title: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "700",
    padding: 16,
  },
  notice: {
    color: "#cbd5f5",
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  map: {
    flex: 1,
  },
  meta: {
    padding: 16,
    backgroundColor: "#111827",
  },
  metaText: {
    color: "#cbd5f5",
  },
  button: {
    backgroundColor: "#4f46e5",
    paddingVertical: 14,
    margin: 16,
    borderRadius: 10,
    alignItems: "center",
  },
  buttonText: {
    color: "#fff",
    fontWeight: "600",
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: "#0b0f1a",
  },
  text: {
    color: "#fff",
    textAlign: "center",
  },
});
