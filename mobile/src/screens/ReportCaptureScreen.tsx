import React, { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from "react-native";
import { Camera, CameraType } from "expo-camera";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types/navigation";
import { useReportDraft } from "../context/ReportDraftContext";
import { semantic, spacing, typography, radii } from "../theme/tokens";

type Props = NativeStackScreenProps<RootStackParamList, "ReportCapture">;

export default function ReportCaptureScreen({ navigation, route }: Props) {
  const cameraRef = useRef<Camera>(null);
  const { addMedia, clearMedia } = useReportDraft();
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [mode, setMode] = useState<"photo" | "video">(
    route.params?.defaultMode ?? "photo"
  );
  const [isRecording, setIsRecording] = useState(false);

  useEffect(() => {
    (async () => {
      const { status } = await Camera.requestCameraPermissionsAsync();
      const mic = await Camera.requestMicrophonePermissionsAsync();
      setHasPermission(status === "granted" && mic.status === "granted");
    })();
  }, []);

  const handleCapture = async () => {
    if (!cameraRef.current) return;
    if (mode === "photo") {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.7,
        exif: false,
      });
      clearMedia();
      addMedia({
        uri: photo.uri,
        type: "photo",
        filename: `photo-${Date.now()}.jpg`,
      });
      navigation.navigate("ReportDetails");
      return;
    }

    if (isRecording) {
      cameraRef.current.stopRecording();
      return;
    }

    setIsRecording(true);
    try {
      const video = await cameraRef.current.recordAsync({
        maxDuration: 45,
        quality: Camera.Constants.VideoQuality["480p"],
      });
      clearMedia();
      addMedia({
        uri: video.uri,
        type: "video",
        filename: `video-${Date.now()}.mp4`,
      });
      navigation.navigate("ReportDetails");
    } finally {
      setIsRecording(false);
    }
  };

  if (hasPermission === null) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!hasPermission) {
    return (
      <View style={styles.centered}>
        <Text style={styles.text}>
          Camera permission is required to capture evidence.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Camera style={styles.camera} type={CameraType.back} ref={cameraRef} />
      <View style={styles.controls}>
        <View style={styles.modeRow}>
          <Pressable
            style={[styles.modeButton, mode === "photo" && styles.modeActive]}
            onPress={() => setMode("photo")}
          >
            <Text
              style={[styles.modeText, mode === "photo" && styles.modeTextActive]}
            >
              Photo
            </Text>
          </Pressable>
          <Pressable
            style={[styles.modeButton, mode === "video" && styles.modeActive]}
            onPress={() => setMode("video")}
          >
            <Text
              style={[styles.modeText, mode === "video" && styles.modeTextActive]}
            >
              Video
            </Text>
          </Pressable>
        </View>
        <Pressable style={styles.captureButton} onPress={handleCapture}>
          <Text style={styles.captureText}>
            {mode === "photo"
              ? "Capture Photo"
              : isRecording
              ? "Stop Recording"
              : "Record Video"}
          </Text>
        </Pressable>
        <Text style={styles.notice}>
          Media stays on your device until it is encrypted.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: semantic.surfacePrimary,
  },
  camera: {
    flex: 1,
  },
  controls: {
    padding: spacing.space4,
    backgroundColor: semantic.surfacePrimary,
  },
  modeRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: spacing.space3,
    marginBottom: spacing.space3,
  },
  modeButton: {
    paddingVertical: spacing.space2,
    paddingHorizontal: spacing.space4,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: semantic.textMuted,
    minHeight: 44,
    justifyContent: "center",
  },
  modeActive: {
    backgroundColor: semantic.actionSecondary,
    borderColor: semantic.actionSecondary,
  },
  modeText: {
    color: semantic.textMuted,
    fontSize: typography.sizeSm,
    lineHeight: typography.lineHeightSm,
  },
  modeTextActive: {
    color: semantic.textPrimaryLight,
  },
  captureButton: {
    backgroundColor: semantic.actionPrimary,
    paddingVertical: spacing.space3,
    borderRadius: radii.md,
    alignItems: "center",
    marginBottom: spacing.space2,
    minHeight: 44,
    justifyContent: "center",
  },
  captureText: {
    color: semantic.textPrimaryDark,
    fontWeight: "600",
    fontSize: typography.sizeMd,
    lineHeight: typography.lineHeightMd,
  },
  notice: {
    color: semantic.textMuted,
    fontSize: typography.sizeSm,
    lineHeight: typography.lineHeightSm,
    textAlign: "center",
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
