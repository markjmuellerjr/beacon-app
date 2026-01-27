import React from "react";
import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
  useColorScheme,
} from "react-native";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import { semantic, spacing, typography, radii, colors } from "../theme/tokens";

type Props = {
  visible: boolean;
  intersection: string;
  onConfirm: () => void;
  onCancel: () => void;
  isLoading?: boolean;
};

export function BeaconConfirmModal({
  visible,
  intersection,
  onConfirm,
  onCancel,
  isLoading = false,
}: Props) {
  const scheme = useColorScheme();
  const isDark = scheme === "dark";

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onCancel}
    >
      <BlurView
        style={StyleSheet.absoluteFill}
        tint={isDark ? "dark" : "light"}
        intensity={40}
      />
      <View style={styles.overlay}>
        <View style={[styles.modalContainer, isDark && styles.modalContainerDark]}>
          {/* Header with icon */}
          <View style={styles.iconContainer}>
            <View style={styles.iconCircle}>
              <Ionicons name="radio" size={32} color="#FFFFFF" />
            </View>
          </View>

          <Text style={[styles.title, isDark && styles.titleDark]}>
            Send Beacon Alert?
          </Text>

          <Text style={[styles.description, isDark && styles.descriptionDark]}>
            This will anonymously alert nearby users within a{" "}
            <Text style={styles.highlight}>2-mile radius</Text> of your location.
          </Text>

          <View style={[styles.infoBox, isDark && styles.infoBoxDark]}>
            <Ionicons
              name="location-outline"
              size={18}
              color={colors.beaconGold}
              style={styles.infoIcon}
            />
            <View style={styles.infoTextContainer}>
              <Text style={[styles.infoLabel, isDark && styles.infoLabelDark]}>
                Nearest intersection
              </Text>
              <Text style={[styles.infoValue, isDark && styles.infoValueDark]}>
                {intersection}
              </Text>
            </View>
          </View>

          <View style={[styles.privacyNote, isDark && styles.privacyNoteDark]}>
            <Ionicons
              name="shield-checkmark-outline"
              size={16}
              color={semantic.actionSecondary}
            />
            <Text style={[styles.privacyText, isDark && styles.privacyTextDark]}>
              Your exact location is never shared
            </Text>
          </View>

          <View style={[styles.expiryNote, isDark && styles.expiryNoteDark]}>
            <Ionicons
              name="time-outline"
              size={16}
              color={semantic.textMuted}
            />
            <Text style={styles.expiryText}>
              Beacon expires automatically after 24 hours
            </Text>
          </View>

          {/* Action buttons */}
          <View style={styles.buttonRow}>
            <Pressable
              style={[styles.button, styles.cancelButton, isDark && styles.cancelButtonDark]}
              onPress={onCancel}
              disabled={isLoading}
              accessibilityLabel="Cancel sending beacon"
              accessibilityRole="button"
            >
              <Text style={[styles.cancelButtonText, isDark && styles.cancelButtonTextDark]}>
                Cancel
              </Text>
            </Pressable>

            <Pressable
              style={[styles.button, styles.confirmButton, isLoading && styles.buttonDisabled]}
              onPress={onConfirm}
              disabled={isLoading}
              accessibilityLabel={isLoading ? "Sending beacon alert" : "Confirm and send beacon alert"}
              accessibilityRole="button"
              accessibilityState={{ disabled: isLoading, busy: isLoading }}
            >
              {isLoading ? (
                <Text style={styles.confirmButtonText}>Sending...</Text>
              ) : (
                <>
                  <Ionicons name="radio" size={18} color="#FFFFFF" accessibilityElementsHidden />
                  <Text style={styles.confirmButtonText}>Send Beacon</Text>
                </>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.space5,
  },
  modalContainer: {
    backgroundColor: colors.paperWhite,
    borderRadius: radii.lg,
    padding: spacing.space5,
    width: "100%",
    maxWidth: 340,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 8,
  },
  modalContainerDark: {
    backgroundColor: colors.slateInk,
  },
  iconContainer: {
    alignItems: "center",
    marginBottom: spacing.space4,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#FF9F1C",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: typography.sizeXl,
    fontWeight: "700",
    color: colors.slateInk,
    textAlign: "center",
    marginBottom: spacing.space2,
  },
  titleDark: {
    color: colors.paperWhite,
  },
  description: {
    fontSize: typography.sizeMd,
    lineHeight: typography.lineHeightMd,
    color: colors.textMuted,
    textAlign: "center",
    marginBottom: spacing.space4,
  },
  descriptionDark: {
    color: colors.textMuted,
  },
  highlight: {
    color: "#FF9F1C",
    fontWeight: "600",
  },
  infoBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "rgba(242, 183, 5, 0.1)",
    borderRadius: radii.md,
    padding: spacing.space3,
    marginBottom: spacing.space3,
  },
  infoBoxDark: {
    backgroundColor: "rgba(242, 183, 5, 0.15)",
  },
  infoIcon: {
    marginRight: spacing.space2,
    marginTop: 2,
  },
  infoTextContainer: {
    flex: 1,
  },
  infoLabel: {
    fontSize: typography.sizeXs,
    color: colors.textMuted,
    marginBottom: 2,
  },
  infoLabelDark: {
    color: colors.textMuted,
  },
  infoValue: {
    fontSize: typography.sizeSm,
    fontWeight: "600",
    color: colors.slateInk,
  },
  infoValueDark: {
    color: colors.paperWhite,
  },
  privacyNote: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.space2,
  },
  privacyNoteDark: {},
  privacyText: {
    fontSize: typography.sizeSm,
    color: semantic.actionSecondary,
    marginLeft: spacing.space1,
  },
  privacyTextDark: {
    color: semantic.actionSecondary,
  },
  expiryNote: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.space5,
  },
  expiryNoteDark: {},
  expiryText: {
    fontSize: typography.sizeXs,
    color: semantic.textMuted,
    marginLeft: spacing.space1,
  },
  buttonRow: {
    flexDirection: "row",
    gap: spacing.space3,
  },
  button: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.space3,
    paddingHorizontal: spacing.space4,
    borderRadius: radii.md,
    minHeight: 48,
    gap: spacing.space2,
  },
  cancelButton: {
    backgroundColor: "transparent",
    borderWidth: 1.5,
    borderColor: colors.textMuted,
  },
  cancelButtonDark: {
    borderColor: "rgba(255,255,255,0.3)",
  },
  cancelButtonText: {
    fontSize: typography.sizeMd,
    fontWeight: "600",
    color: colors.textMuted,
  },
  cancelButtonTextDark: {
    color: colors.paperWhite,
  },
  confirmButton: {
    backgroundColor: "#FF9F1C",
  },
  confirmButtonText: {
    fontSize: typography.sizeMd,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});
