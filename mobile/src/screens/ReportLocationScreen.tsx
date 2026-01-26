import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from "react-native";
import * as Location from "expo-location";
import MapView, { Marker } from "react-native-maps";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types/navigation";
import { coarsenLocation } from "../lib/location/coarseLocation";
import { useReportDraft } from "../context/ReportDraftContext";
import { semantic, spacing, typography, radii } from "../theme/tokens";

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
    backgroundColor: semantic.surfacePrimary,
  },
  title: {
    color: semantic.textPrimaryLight,
    fontSize: typography.sizeLg,
    lineHeight: typography.lineHeightLg,
    fontWeight: "700",
    padding: spacing.space4,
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
  meta: {
    padding: spacing.space4,
    backgroundColor: semantic.surfacePrimary,
    borderTopWidth: 1,
    borderTopColor: semantic.textMuted,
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
    borderRadius: radii.md,
    alignItems: "center",
    minHeight: 44,
    justifyContent: "center",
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
  text: {
    color: semantic.textPrimaryLight,
    textAlign: "center",
    fontSize: typography.sizeMd,
    lineHeight: typography.lineHeightMd,
  },
});
