import React, { useRef, useState } from "react";
import { View, Text, StyleSheet, Pressable, ActivityIndicator } from "react-native";
import {
  CameraView,
  useCameraPermissions,
  useMicrophonePermissions,
} from "expo-camera";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types/navigation";
import { useReportDraft } from "../context/ReportDraftContext";
import { semantic, spacing, typography, radii } from "../theme/tokens";

type Props = NativeStackScreenProps<RootStackParamList, "ReportCapture">;

export default function ReportCaptureScreen({ navigation, route }: Props) {
  const cameraRef = useRef<CameraView>(null);
  const { addMedia, clearMedia } = useReportDraft();
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [micPermission, requestMicPermission] = useMicrophonePermissions();
  // Default to video mode as requested
  const [mode, setMode] = useState<"photo" | "video">(
    route.params?.defaultMode ?? "video"
  );
  const [isRecording, setIsRecording] = useState(false);

  // Request permissions on first render if not granted
  React.useEffect(() => {
    if (!cameraPermission?.granted) {
      requestCameraPermission();
    }
    if (!micPermission?.granted) {
      requestMicPermission();
    }
  }, [cameraPermission, micPermission, requestCameraPermission, requestMicPermission]);

  const hasPermission =
    cameraPermission?.granted && micPermission?.granted;

  const handleCapture = async () => {
    if (!cameraRef.current) return;
    if (mode === "photo") {
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.7,
          exif: false,
        });
        if (photo) {
          clearMedia();
          addMedia({
            uri: photo.uri,
            type: "photo",
            filename: `photo-${Date.now()}.jpg`,
          });
          navigation.navigate("ReportDetails");
        }
      } catch (error) {
        console.error("Failed to take photo:", error);
      }
      return;
    }

    // Video mode
    if (isRecording) {
      cameraRef.current.stopRecording();
      return;
    }

    setIsRecording(true);
    try {
      const video = await cameraRef.current.recordAsync({
        maxDuration: 45,
      });
      if (video) {
        clearMedia();
        addMedia({
          uri: video.uri,
          type: "video",
          filename: `video-${Date.now()}.mp4`,
        });
        navigation.navigate("ReportDetails");
      }
    } catch (error) {
      console.error("Failed to record video:", error);
    } finally {
      setIsRecording(false);
    }
  };

  // Still loading permissions
  if (!cameraPermission || !micPermission) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator />
      </View>
    );
  }

  // Permissions not granted
  if (!hasPermission) {
    return (
      <View style={styles.centered}>
        <Text style={styles.text}>
          Camera and microphone permissions are required to capture evidence.
        </Text>
        <Pressable
          style={styles.permissionButton}
          onPress={() => {
            requestCameraPermission();
            requestMicPermission();
          }}
        >
          <Text style={styles.permissionButtonText}>Grant Permissions</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView
        style={styles.camera}
        facing="back"
        mode={mode === "video" ? "video" : "picture"}
        ref={cameraRef}
      />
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
  permissionButton: {
    marginTop: spacing.space4,
    backgroundColor: semantic.actionPrimary,
    paddingVertical: spacing.space3,
    paddingHorizontal: spacing.space5,
    borderRadius: radii.md,
    minHeight: 44,
    justifyContent: "center",
  },
  permissionButtonText: {
    color: semantic.textPrimaryDark,
    fontWeight: "600",
    fontSize: typography.sizeMd,
    lineHeight: typography.lineHeightMd,
    textAlign: "center",
  },
});
