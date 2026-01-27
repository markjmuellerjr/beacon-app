import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  Pressable,
  Dimensions,
  Modal,
  useColorScheme,
} from "react-native";
import { Video, ResizeMode } from "expo-av";
import { Ionicons } from "@expo/vector-icons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types/navigation";
import { fetchIncidents } from "../api/client";
import { semantic, spacing, typography, radii, colors } from "../theme/tokens";
import { SkeletonDetailView } from "../components/Skeleton";
import { EmptyState } from "../components/EmptyState";

type Props = NativeStackScreenProps<
  RootStackParamList,
  "IncidentPublicDetail"
>;

type PublicMediaItem = {
  url: string;
  type: "photo" | "video";
  thumbnailUrl?: string;
};

type PublicIncident = {
  id: string;
  created_at: string;
  category: string;
  summary: string;
  public_lat: number;
  public_lng: number;
  cell_id: string;
  public_media?: PublicMediaItem[];
};

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const MEDIA_SIZE = (SCREEN_WIDTH - spacing.space5 * 2 - spacing.space2) / 2;

export default function IncidentPublicDetailScreen({ route }: Props) {
  const { incidentId } = route.params;
  const scheme = useColorScheme();
  const isDark = scheme === "dark";
  const [incident, setIncident] = useState<PublicIncident | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedMedia, setSelectedMedia] = useState<PublicMediaItem | null>(null);
  const videoRef = useRef<Video>(null);

  useEffect(() => {
    (async () => {
      try {
        const data = await fetchIncidents({ id: incidentId, limit: 1 });
        setIncident(data.incidents?.[0] ?? null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load.");
      }
    })();
  }, [incidentId]);

  const hasMedia = incident?.public_media && incident.public_media.length > 0;

  if (!incident && !error) {
    return (
      <ScrollView style={styles.container}>
        <SkeletonDetailView />
      </ScrollView>
    );
  }

  if (error || !incident) {
    return (
      <View style={styles.centered}>
        <EmptyState
          icon="alert-circle-outline"
          iconColor={semantic.stateError}
          title="Unable to Load"
          message={error ?? "This incident could not be found. It may have been removed or never existed."}
        />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {/* Category badge */}
      <View style={styles.categoryBadge}>
        <Ionicons name="alert-circle" size={16} color={colors.beaconGold} />
        <Text style={styles.categoryText}>{incident.category}</Text>
      </View>

      <Text style={styles.title}>{incident.summary}</Text>

      {/* Media Gallery */}
      {hasMedia && (
        <View style={styles.mediaSection}>
          <Text style={styles.sectionTitle}>
            <Ionicons name="images-outline" size={16} color={semantic.textPrimaryLight} />{" "}
            Evidence Media
          </Text>
          <View style={styles.mediaGrid} accessibilityRole="list">
            {incident.public_media!.map((media, index) => (
              <Pressable
                key={`${media.url}-${index}`}
                style={styles.mediaThumbnail}
                onPress={() => setSelectedMedia(media)}
                accessibilityLabel={`${media.type === "video" ? "Video" : "Photo"} evidence ${index + 1} of ${incident.public_media!.length}`}
                accessibilityRole="button"
                accessibilityHint="Double tap to view full screen"
              >
                {media.type === "video" ? (
                  <View style={styles.videoThumbnail}>
                    <Video
                      source={{ uri: media.url }}
                      style={styles.thumbnailImage}
                      resizeMode={ResizeMode.COVER}
                      shouldPlay={false}
                      isMuted={true}
                    />
                    <View style={styles.videoOverlay}>
                      <Ionicons name="play-circle" size={40} color="rgba(255,255,255,0.9)" />
                    </View>
                  </View>
                ) : (
                  <Image
                    source={{ uri: media.thumbnailUrl ?? media.url }}
                    style={styles.thumbnailImage}
                    resizeMode="cover"
                  />
                )}
                <View style={styles.mediaTypeIndicator}>
                  <Ionicons
                    name={media.type === "video" ? "videocam" : "image"}
                    size={12}
                    color="#FFFFFF"
                  />
                </View>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {/* Info section */}
      <View style={styles.infoSection}>
        <View style={styles.infoRow}>
          <Ionicons name="time-outline" size={16} color={semantic.textMuted} />
          <Text style={styles.infoText}>
            Reported {new Date(incident.created_at).toLocaleString()}
          </Text>
        </View>
        <View style={styles.infoRow}>
          <Ionicons name="grid-outline" size={16} color={semantic.textMuted} />
          <Text style={styles.infoText}>Area: {incident.cell_id}</Text>
        </View>
      </View>

      <View style={styles.privacyNote}>
        <Ionicons name="shield-checkmark-outline" size={18} color={semantic.actionSecondary} />
        <Text style={styles.privacyText}>
          Your exact location and private evidence are protected and never shared publicly.
        </Text>
      </View>

      {/* Full screen media viewer modal */}
      <Modal
        visible={selectedMedia !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setSelectedMedia(null)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={styles.closeButton}
            onPress={() => setSelectedMedia(null)}
            accessibilityLabel="Close full screen media viewer"
            accessibilityRole="button"
          >
            <Ionicons name="close" size={28} color="#FFFFFF" accessibilityElementsHidden />
          </Pressable>

          {selectedMedia?.type === "video" ? (
            <Video
              ref={videoRef}
              source={{ uri: selectedMedia.url }}
              style={styles.fullScreenMedia}
              resizeMode={ResizeMode.CONTAIN}
              shouldPlay={true}
              useNativeControls
              isLooping
            />
          ) : selectedMedia ? (
            <Image
              source={{ uri: selectedMedia.url }}
              style={styles.fullScreenMedia}
              resizeMode="contain"
            />
          ) : null}
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: semantic.surfacePrimary,
  },
  contentContainer: {
    padding: spacing.space5,
    paddingBottom: spacing.space7,
  },
  categoryBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: "rgba(242, 183, 5, 0.15)",
    paddingVertical: spacing.space1,
    paddingHorizontal: spacing.space3,
    borderRadius: radii.pill,
    marginBottom: spacing.space3,
    gap: spacing.space1,
  },
  categoryText: {
    color: colors.beaconGold,
    fontSize: typography.sizeSm,
    fontWeight: "600",
  },
  title: {
    color: semantic.textPrimaryLight,
    fontSize: typography.sizeXl,
    lineHeight: typography.lineHeightXl,
    fontWeight: "700",
    marginBottom: spacing.space4,
  },
  sectionTitle: {
    color: semantic.textPrimaryLight,
    fontSize: typography.sizeMd,
    fontWeight: "600",
    marginBottom: spacing.space3,
  },
  mediaSection: {
    marginBottom: spacing.space5,
  },
  mediaGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.space2,
  },
  mediaThumbnail: {
    width: MEDIA_SIZE,
    height: MEDIA_SIZE,
    borderRadius: radii.md,
    overflow: "hidden",
    backgroundColor: colors.slateInk,
  },
  thumbnailImage: {
    width: "100%",
    height: "100%",
  },
  videoThumbnail: {
    width: "100%",
    height: "100%",
    position: "relative",
  },
  videoOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.3)",
    alignItems: "center",
    justifyContent: "center",
  },
  mediaTypeIndicator: {
    position: "absolute",
    top: spacing.space2,
    right: spacing.space2,
    backgroundColor: "rgba(0,0,0,0.6)",
    borderRadius: radii.sm,
    padding: 4,
  },
  infoSection: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: radii.md,
    padding: spacing.space4,
    marginBottom: spacing.space4,
    gap: spacing.space2,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.space2,
  },
  infoText: {
    color: semantic.textMuted,
    fontSize: typography.sizeSm,
    lineHeight: typography.lineHeightSm,
    flex: 1,
  },
  privacyNote: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "rgba(31, 111, 120, 0.15)",
    borderRadius: radii.md,
    padding: spacing.space4,
    gap: spacing.space3,
  },
  privacyText: {
    color: semantic.actionSecondary,
    fontSize: typography.sizeSm,
    lineHeight: typography.lineHeightSm,
    flex: 1,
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
    fontSize: typography.sizeMd,
    lineHeight: typography.lineHeightMd,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.95)",
    justifyContent: "center",
    alignItems: "center",
  },
  closeButton: {
    position: "absolute",
    top: 50,
    right: 20,
    zIndex: 10,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  fullScreenMedia: {
    width: SCREEN_WIDTH,
    height: SCREEN_WIDTH,
    maxHeight: "80%",
  },
});
