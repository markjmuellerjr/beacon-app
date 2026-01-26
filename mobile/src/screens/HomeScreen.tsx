import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types/navigation";
import { semantic, spacing, typography, radii } from "../theme/tokens";

type Props = NativeStackScreenProps<RootStackParamList, "Home">;

export default function HomeScreen({ navigation }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Beacon</Text>
      <Text style={styles.subtitle}>
        Public by default. Precise details stay encrypted on your device.
      </Text>
      <Pressable
        style={styles.button}
        onPress={() => navigation.navigate("ReportCapture")}
      >
        <Text style={styles.buttonText}>Report an Incident</Text>
      </Pressable>
      <Pressable
        style={styles.buttonSecondary}
        onPress={() => navigation.navigate("MapFeed")}
      >
        <Text style={styles.buttonTextSecondary}>View Beacon Map</Text>
      </Pressable>
      <Pressable
        style={styles.buttonSecondary}
        onPress={() => navigation.navigate("MySubmissions")}
      >
        <Text style={styles.buttonTextSecondary}>My Submissions</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.space5,
    justifyContent: "center",
    backgroundColor: semantic.surfacePrimary,
  },
  title: {
    fontSize: typography.sizeXxl,
    lineHeight: 48,
    fontWeight: "700",
    color: semantic.textPrimaryLight,
    marginBottom: spacing.space3,
  },
  subtitle: {
    fontSize: typography.sizeMd,
    lineHeight: typography.lineHeightMd,
    color: semantic.textMuted,
    marginBottom: spacing.space5,
  },
  button: {
    backgroundColor: semantic.actionPrimary,
    paddingVertical: spacing.space3,
    borderRadius: radii.md,
    marginBottom: spacing.space3,
    alignItems: "center",
    minHeight: 44,
  },
  buttonSecondary: {
    borderWidth: 1,
    borderColor: semantic.actionSecondary,
    paddingVertical: spacing.space3,
    borderRadius: radii.md,
    marginBottom: spacing.space3,
    alignItems: "center",
    minHeight: 44,
    backgroundColor: "transparent",
  },
  buttonText: {
    color: semantic.textPrimaryDark,
    fontSize: typography.sizeMd,
    lineHeight: typography.lineHeightMd,
    fontWeight: "600",
  },
  buttonTextSecondary: {
    color: semantic.actionSecondary,
    fontSize: typography.sizeMd,
    lineHeight: typography.lineHeightMd,
    fontWeight: "600",
  },
});
