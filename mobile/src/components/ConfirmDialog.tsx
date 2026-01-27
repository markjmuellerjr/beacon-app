import React, { useEffect, useRef } from "react";
import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
  useColorScheme,
  Animated,
} from "react-native";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { semantic, spacing, typography, radii, colors } from "../theme/tokens";

export type DialogVariant = "info" | "success" | "warning" | "error";

export type DialogButton = {
  text: string;
  onPress?: () => void;
  style?: "default" | "cancel" | "destructive";
};

type Props = {
  visible: boolean;
  title: string;
  message?: string;
  variant?: DialogVariant;
  icon?: keyof typeof Ionicons.glyphMap;
  buttons?: DialogButton[];
  onDismiss?: () => void;
};

const VARIANT_CONFIG: Record<
  DialogVariant,
  {
    icon: keyof typeof Ionicons.glyphMap;
    color: string;
    haptic: Haptics.NotificationFeedbackType;
  }
> = {
  info: {
    icon: "information-circle",
    color: colors.civicTeal,
    haptic: Haptics.NotificationFeedbackType.Success,
  },
  success: {
    icon: "checkmark-circle",
    color: colors.civicTeal,
    haptic: Haptics.NotificationFeedbackType.Success,
  },
  warning: {
    icon: "alert-circle",
    color: colors.beaconGold,
    haptic: Haptics.NotificationFeedbackType.Warning,
  },
  error: {
    icon: "close-circle",
    color: colors.stateError,
    haptic: Haptics.NotificationFeedbackType.Error,
  },
};

export function ConfirmDialog({
  visible,
  title,
  message,
  variant = "info",
  icon,
  buttons = [{ text: "OK", style: "default" }],
  onDismiss,
}: Props) {
  const scheme = useColorScheme();
  const isDark = scheme === "dark";
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  const config = VARIANT_CONFIG[variant];
  const displayIcon = icon ?? config.icon;

  useEffect(() => {
    if (visible) {
      // Trigger haptic feedback when dialog appears
      Haptics.notificationAsync(config.haptic);

      // Animate in
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          useNativeDriver: true,
          tension: 100,
          friction: 8,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      // Reset animations
      scaleAnim.setValue(0.9);
      opacityAnim.setValue(0);
    }
  }, [visible, config.haptic, scaleAnim, opacityAnim]);

  const handleButtonPress = (button: DialogButton) => {
    // Light haptic on button press
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    button.onPress?.();
    onDismiss?.();
  };

  const getButtonStyle = (style?: DialogButton["style"]) => {
    switch (style) {
      case "cancel":
        return [styles.button, styles.cancelButton, isDark && styles.cancelButtonDark];
      case "destructive":
        return [styles.button, styles.destructiveButton];
      default:
        return [styles.button, styles.primaryButton, { backgroundColor: config.color }];
    }
  };

  const getButtonTextStyle = (style?: DialogButton["style"]) => {
    switch (style) {
      case "cancel":
        return [styles.cancelButtonText, isDark && styles.cancelButtonTextDark];
      case "destructive":
        return [styles.destructiveButtonText];
      default:
        return [styles.primaryButtonText];
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onDismiss}
    >
      <BlurView
        style={StyleSheet.absoluteFill}
        tint={isDark ? "dark" : "light"}
        intensity={40}
      />
      <View style={styles.overlay}>
        <Animated.View
          style={[
            styles.modalContainer,
            isDark && styles.modalContainerDark,
            {
              transform: [{ scale: scaleAnim }],
              opacity: opacityAnim,
            },
          ]}
        >
          {/* Icon */}
          <View style={styles.iconContainer}>
            <View style={[styles.iconCircle, { backgroundColor: config.color }]}>
              <Ionicons name={displayIcon} size={32} color="#FFFFFF" />
            </View>
          </View>

          {/* Title */}
          <Text style={[styles.title, isDark && styles.titleDark]}>{title}</Text>

          {/* Message */}
          {message && (
            <Text style={[styles.message, isDark && styles.messageDark]}>
              {message}
            </Text>
          )}

          {/* Buttons */}
          <View style={[styles.buttonRow, buttons.length === 1 && styles.buttonRowSingle]}>
            {buttons.map((button, index) => (
              <Pressable
                key={index}
                style={({ pressed }) => [
                  ...getButtonStyle(button.style),
                  pressed && styles.buttonPressed,
                ]}
                onPress={() => handleButtonPress(button)}
                accessibilityLabel={button.text}
                accessibilityRole="button"
              >
                <Text style={getButtonTextStyle(button.style)}>{button.text}</Text>
              </Pressable>
            ))}
          </View>
        </Animated.View>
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
    maxWidth: 320,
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
    width: 56,
    height: 56,
    borderRadius: 28,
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
  message: {
    fontSize: typography.sizeMd,
    lineHeight: typography.lineHeightMd,
    color: colors.textMuted,
    textAlign: "center",
    marginBottom: spacing.space5,
  },
  messageDark: {
    color: colors.textMuted,
  },
  buttonRow: {
    flexDirection: "row",
    gap: spacing.space3,
  },
  buttonRowSingle: {
    justifyContent: "center",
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
  },
  buttonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
  primaryButton: {
    backgroundColor: colors.civicTeal,
  },
  primaryButtonText: {
    fontSize: typography.sizeMd,
    fontWeight: "600",
    color: "#FFFFFF",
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
  destructiveButton: {
    backgroundColor: colors.stateError,
  },
  destructiveButtonText: {
    fontSize: typography.sizeMd,
    fontWeight: "600",
    color: "#FFFFFF",
  },
});
