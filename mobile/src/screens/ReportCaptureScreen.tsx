import React, { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from "react-native";
import { Camera, CameraType } from "expo-camera";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types/navigation";
import { useReportDraft } from "../context/ReportDraftContext";

type Props = NativeStackScreenProps<RootStackParamList, "ReportCapture">;

export default function ReportCaptureScreen({ navigation }: Props) {
  const cameraRef = useRef<Camera>(null);
  const { addMedia, clearMedia } = useReportDraft();
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [mode, setMode] = useState<"photo" | "video">("photo");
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
            <Text style={styles.modeText}>Photo</Text>
          </Pressable>
          <Pressable
            style={[styles.modeButton, mode === "video" && styles.modeActive]}
            onPress={() => setMode("video")}
          >
            <Text style={styles.modeText}>Video</Text>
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
    backgroundColor: "#000",
  },
  camera: {
    flex: 1,
  },
  controls: {
    padding: 16,
    backgroundColor: "#0b0f1a",
  },
  modeRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 12,
    marginBottom: 12,
  },
  modeButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: "#1f2937",
  },
  modeActive: {
    backgroundColor: "#4f46e5",
  },
  modeText: {
    color: "#fff",
  },
  captureButton: {
    backgroundColor: "#e11d48",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 8,
  },
  captureText: {
    color: "#fff",
    fontWeight: "600",
  },
  notice: {
    color: "#cbd5f5",
    fontSize: 12,
    textAlign: "center",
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
