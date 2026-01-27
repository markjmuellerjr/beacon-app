import React from "react";
import { View, Text, StyleSheet, ViewStyle } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { semantic, spacing, typography, radii } from "../theme/tokens";

type IoniconsName = React.ComponentProps<typeof Ionicons>["name"];

type EmptyStateProps = {
  icon?: IoniconsName;
  title: string;
  message: string;
  style?: ViewStyle;
  iconColor?: string;
  children?: React.ReactNode;
};

/**
 * Empty state component for when lists have no data
 */
export function EmptyState({
  icon = "folder-open-outline",
  title,
  message,
  style,
  iconColor = semantic.textMuted,
  children,
}: EmptyStateProps) {
  return (
    <View style={[styles.container, style]} accessibilityRole="alert">
      <View style={styles.iconContainer}>
        <Ionicons
          name={icon}
          size={48}
          color={iconColor}
          accessibilityElementsHidden
        />
      </View>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      <Text style={styles.message}>{message}</Text>
      {children}
    </View>
  );
}

/**
 * Preset: No submissions yet
 */
export function EmptySubmissions() {
  return (
    <EmptyState
      icon="document-text-outline"
      title="No Submissions Yet"
      message="Your incident reports will appear here after you submit them. All evidence remains encrypted on your device."
    />
  );
}

/**
 * Preset: No nearby reports
 */
export function EmptyNearbyReports() {
  return (
    <EmptyState
      icon="location-outline"
      title="No Reports Nearby"
      message="There are no incident reports in this area yet. Be the first to help your community by reporting an incident."
    />
  );
}

/**
 * Preset: Error loading data
 */
export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <EmptyState
      icon="cloud-offline-outline"
      iconColor={semantic.stateError}
      title="Unable to Load"
      message={message}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.space6,
    paddingVertical: spacing.space7,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(107, 114, 128, 0.15)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.space4,
  },
  title: {
    color: semantic.textPrimaryLight,
    fontSize: typography.sizeLg,
    lineHeight: typography.lineHeightLg,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: spacing.space2,
  },
  message: {
    color: semantic.textMuted,
    fontSize: typography.sizeSm,
    lineHeight: typography.lineHeightSm,
    textAlign: "center",
    maxWidth: 280,
  },
});
