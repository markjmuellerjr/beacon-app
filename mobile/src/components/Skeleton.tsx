import React, { useEffect, useRef } from "react";
import { View, StyleSheet, Animated, ViewStyle } from "react-native";
import { semantic, spacing, radii } from "../theme/tokens";

type SkeletonProps = {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  style?: ViewStyle;
};

/**
 * Animated skeleton placeholder with shimmer effect
 */
export function Skeleton({
  width = "100%",
  height = 20,
  borderRadius = radii.sm,
  style,
}: SkeletonProps) {
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [shimmerAnim]);

  const opacity = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.6],
  });

  return (
    <Animated.View
      style={[
        styles.skeleton,
        {
          width,
          height,
          borderRadius,
          opacity,
        },
        style,
      ]}
    />
  );
}

/**
 * Skeleton card for list items
 */
export function SkeletonCard({ style }: { style?: ViewStyle }) {
  return (
    <View style={[styles.card, style]}>
      <Skeleton width="60%" height={18} style={styles.titleSkeleton} />
      <Skeleton width="100%" height={14} style={styles.textSkeleton} />
      <Skeleton width="40%" height={12} />
    </View>
  );
}

/**
 * Full-width skeleton for incident detail screens
 */
export function SkeletonDetailView() {
  return (
    <View style={styles.detailContainer}>
      {/* Category badge */}
      <Skeleton width={100} height={28} borderRadius={radii.pill} style={styles.badgeSkeleton} />
      
      {/* Title */}
      <Skeleton width="90%" height={28} style={styles.titleSkeleton} />
      <Skeleton width="70%" height={28} style={styles.titleSkeleton} />
      
      {/* Media grid skeleton */}
      <View style={styles.mediaGridSkeleton}>
        <Skeleton width={150} height={150} borderRadius={radii.md} />
        <Skeleton width={150} height={150} borderRadius={radii.md} />
      </View>
      
      {/* Info section */}
      <View style={styles.infoSectionSkeleton}>
        <Skeleton width="80%" height={16} style={styles.textSkeleton} />
        <Skeleton width="60%" height={16} />
      </View>
    </View>
  );
}

/**
 * Submissions list skeleton
 */
export function SkeletonSubmissionsList() {
  return (
    <View>
      {[1, 2, 3].map((i) => (
        <View key={i} style={styles.submissionCard}>
          <Skeleton width="50%" height={18} style={styles.titleSkeleton} />
          <Skeleton width="100%" height={14} style={styles.textSkeleton} />
          <Skeleton width="35%" height={12} style={styles.textSkeleton} />
          <Skeleton width="100%" height={40} borderRadius={radii.sm} />
        </View>
      ))}
    </View>
  );
}

/**
 * Map feed incident list skeleton
 */
export function SkeletonIncidentList() {
  return (
    <View>
      {[1, 2, 3, 4].map((i) => (
        <View key={i} style={styles.incidentCard}>
          <View style={styles.incidentHeader}>
            <Skeleton width="45%" height={18} />
            <Skeleton width={60} height={16} />
          </View>
          <Skeleton width="100%" height={14} style={styles.textSkeleton} />
          <Skeleton width="50%" height={12} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  skeleton: {
    backgroundColor: "rgba(107, 114, 128, 0.4)",
  },
  card: {
    backgroundColor: semantic.surfacePrimary,
    padding: spacing.space3,
    borderRadius: radii.md,
    marginBottom: spacing.space3,
    borderWidth: 1,
    borderColor: "rgba(107, 114, 128, 0.3)",
  },
  titleSkeleton: {
    marginBottom: spacing.space2,
  },
  textSkeleton: {
    marginBottom: spacing.space2,
  },
  badgeSkeleton: {
    marginBottom: spacing.space3,
  },
  detailContainer: {
    padding: spacing.space5,
  },
  mediaGridSkeleton: {
    flexDirection: "row",
    gap: spacing.space2,
    marginTop: spacing.space4,
    marginBottom: spacing.space5,
  },
  infoSectionSkeleton: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: radii.md,
    padding: spacing.space4,
  },
  submissionCard: {
    backgroundColor: semantic.surfacePrimary,
    padding: spacing.space3,
    borderRadius: radii.md,
    marginBottom: spacing.space3,
    borderWidth: 1,
    borderColor: "rgba(107, 114, 128, 0.3)",
  },
  incidentCard: {
    backgroundColor: semantic.surfacePrimary,
    padding: spacing.space3,
    borderRadius: radii.md,
    marginBottom: spacing.space3,
    borderWidth: 1,
    borderColor: "rgba(107, 114, 128, 0.3)",
    minHeight: 44,
  },
  incidentHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.space2,
  },
});
