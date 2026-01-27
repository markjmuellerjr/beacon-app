import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Animated,
  Modal,
  Dimensions,
  LayoutChangeEvent,
} from "react-native";
import { semantic, spacing, typography, radii, colors } from "../theme/tokens";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

type TooltipPosition = "top" | "bottom" | "left" | "right";

type TooltipProps = {
  children: React.ReactNode;
  content: string;
  title?: string;
  position?: TooltipPosition;
  visible?: boolean;
  onDismiss?: () => void;
  showOnLongPress?: boolean;
  disabled?: boolean;
};

type TargetLayout = {
  x: number;
  y: number;
  width: number;
  height: number;
  pageX: number;
  pageY: number;
};

export default function Tooltip({
  children,
  content,
  title,
  position = "top",
  visible: controlledVisible,
  onDismiss,
  showOnLongPress = true,
  disabled = false,
}: TooltipProps) {
  const [internalVisible, setInternalVisible] = useState(false);
  const [targetLayout, setTargetLayout] = useState<TargetLayout | null>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const targetRef = useRef<View>(null);

  const isControlled = controlledVisible !== undefined;
  const isVisible = isControlled ? controlledVisible : internalVisible;

  useEffect(() => {
    if (isVisible) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 8,
          tension: 100,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 0.8,
          duration: 150,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [isVisible, fadeAnim, scaleAnim]);

  const measureTarget = () => {
    targetRef.current?.measureInWindow((pageX, pageY, width, height) => {
      setTargetLayout({
        x: 0,
        y: 0,
        width,
        height,
        pageX,
        pageY,
      });
    });
  };

  const handleLongPress = () => {
    if (disabled || !showOnLongPress) return;
    measureTarget();
    if (!isControlled) {
      setInternalVisible(true);
    }
  };

  const handleDismiss = () => {
    if (!isControlled) {
      setInternalVisible(false);
    }
    onDismiss?.();
  };

  const getTooltipStyle = () => {
    if (!targetLayout) return {};

    const tooltipWidth = Math.min(SCREEN_WIDTH - spacing.space6 * 2, 280);
    let tooltipX = targetLayout.pageX + targetLayout.width / 2 - tooltipWidth / 2;
    let tooltipY = targetLayout.pageY;

    // Keep tooltip within screen bounds
    tooltipX = Math.max(spacing.space4, Math.min(tooltipX, SCREEN_WIDTH - tooltipWidth - spacing.space4));

    switch (position) {
      case "top":
        tooltipY = targetLayout.pageY - spacing.space3;
        return {
          bottom: Dimensions.get("window").height - tooltipY,
          left: tooltipX,
          width: tooltipWidth,
        };
      case "bottom":
        tooltipY = targetLayout.pageY + targetLayout.height + spacing.space3;
        return {
          top: tooltipY,
          left: tooltipX,
          width: tooltipWidth,
        };
      case "left":
        return {
          top: targetLayout.pageY + targetLayout.height / 2,
          right: SCREEN_WIDTH - targetLayout.pageX + spacing.space3,
          width: tooltipWidth,
        };
      case "right":
        return {
          top: targetLayout.pageY + targetLayout.height / 2,
          left: targetLayout.pageX + targetLayout.width + spacing.space3,
          width: tooltipWidth,
        };
    }
  };

  const getArrowStyle = () => {
    switch (position) {
      case "top":
        return styles.arrowBottom;
      case "bottom":
        return styles.arrowTop;
      case "left":
        return styles.arrowRight;
      case "right":
        return styles.arrowLeft;
    }
  };

  return (
    <>
      <View ref={targetRef} collapsable={false}>
        <Pressable
          onLongPress={handleLongPress}
          delayLongPress={300}
          accessibilityHint="Long press for more information"
        >
          {children}
        </Pressable>
      </View>

      <Modal
        visible={isVisible}
        transparent
        animationType="none"
        onRequestClose={handleDismiss}
      >
        <Pressable
          style={styles.overlay}
          onPress={handleDismiss}
          accessibilityLabel="Dismiss tooltip"
          accessibilityRole="button"
        >
          <Animated.View
            style={[
              styles.tooltipContainer,
              getTooltipStyle(),
              {
                opacity: fadeAnim,
                transform: [{ scale: scaleAnim }],
              },
            ]}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
          >
            <View style={[styles.arrow, getArrowStyle()]} accessibilityElementsHidden />
            {title && <Text style={styles.tooltipTitle}>{title}</Text>}
            <Text style={styles.tooltipContent}>{content}</Text>
            <Text style={styles.dismissHint}>Tap anywhere to dismiss</Text>
          </Animated.View>
        </Pressable>
      </Modal>
    </>
  );
}

// Simplified wrapper for action buttons with built-in tooltip
type TooltipButtonProps = {
  onPress: () => void;
  tooltip: string;
  tooltipTitle?: string;
  tooltipPosition?: TooltipPosition;
  style?: any;
  children: React.ReactNode;
  accessibilityLabel?: string;
};

export function TooltipButton({
  onPress,
  tooltip,
  tooltipTitle,
  tooltipPosition = "top",
  style,
  children,
  accessibilityLabel,
}: TooltipButtonProps) {
  const [showTooltip, setShowTooltip] = useState(false);
  const targetRef = useRef<View>(null);
  const [targetLayout, setTargetLayout] = useState<TargetLayout | null>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    if (showTooltip) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 8,
          tension: 100,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.8);
    }
  }, [showTooltip, fadeAnim, scaleAnim]);

  const measureAndShow = () => {
    targetRef.current?.measureInWindow((pageX, pageY, width, height) => {
      setTargetLayout({ x: 0, y: 0, width, height, pageX, pageY });
      setShowTooltip(true);
    });
  };

  const getTooltipStyle = () => {
    if (!targetLayout) return {};

    const tooltipWidth = Math.min(SCREEN_WIDTH - spacing.space6 * 2, 260);
    let tooltipX = targetLayout.pageX + targetLayout.width / 2 - tooltipWidth / 2;
    tooltipX = Math.max(spacing.space4, Math.min(tooltipX, SCREEN_WIDTH - tooltipWidth - spacing.space4));

    if (tooltipPosition === "top") {
      return {
        bottom: Dimensions.get("window").height - targetLayout.pageY + spacing.space2,
        left: tooltipX,
        width: tooltipWidth,
      };
    }
    return {
      top: targetLayout.pageY + targetLayout.height + spacing.space2,
      left: tooltipX,
      width: tooltipWidth,
    };
  };

  return (
    <>
      <View ref={targetRef} collapsable={false}>
        <Pressable
          style={style}
          onPress={onPress}
          onLongPress={measureAndShow}
          delayLongPress={400}
          accessibilityLabel={accessibilityLabel}
          accessibilityRole="button"
          accessibilityHint="Long press for more information"
        >
          {children}
        </Pressable>
      </View>

      <Modal
        visible={showTooltip}
        transparent
        animationType="none"
        onRequestClose={() => setShowTooltip(false)}
      >
        <Pressable
          style={styles.overlay}
          onPress={() => setShowTooltip(false)}
          accessibilityLabel="Dismiss tooltip"
          accessibilityRole="button"
        >
          <Animated.View
            style={[
              styles.tooltipContainer,
              getTooltipStyle(),
              {
                opacity: fadeAnim,
                transform: [{ scale: scaleAnim }],
              },
            ]}
            accessibilityRole="alert"
            accessibilityLiveRegion="polite"
          >
            <View
              style={[
                styles.arrow,
                tooltipPosition === "top" ? styles.arrowBottom : styles.arrowTop,
              ]}
              accessibilityElementsHidden
            />
            {tooltipTitle && <Text style={styles.tooltipTitle}>{tooltipTitle}</Text>}
            <Text style={styles.tooltipContent}>{tooltip}</Text>
          </Animated.View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.4)",
  },
  tooltipContainer: {
    position: "absolute",
    backgroundColor: colors.slateInk,
    borderRadius: radii.md,
    padding: spacing.space4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  tooltipTitle: {
    color: colors.beaconGold,
    fontSize: typography.sizeMd,
    fontWeight: "700",
    marginBottom: spacing.space2,
  },
  tooltipContent: {
    color: colors.paperWhite,
    fontSize: typography.sizeSm,
    lineHeight: typography.lineHeightSm,
  },
  dismissHint: {
    color: semantic.textMuted,
    fontSize: typography.sizeXs,
    marginTop: spacing.space3,
    textAlign: "center",
    fontStyle: "italic",
  },
  arrow: {
    position: "absolute",
    width: 0,
    height: 0,
    borderStyle: "solid",
  },
  arrowTop: {
    top: -8,
    alignSelf: "center",
    left: "50%",
    marginLeft: -8,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderBottomWidth: 8,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderBottomColor: colors.slateInk,
  },
  arrowBottom: {
    bottom: -8,
    alignSelf: "center",
    left: "50%",
    marginLeft: -8,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderTopWidth: 8,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderTopColor: colors.slateInk,
  },
  arrowLeft: {
    left: -8,
    top: "50%",
    marginTop: -8,
    borderTopWidth: 8,
    borderBottomWidth: 8,
    borderRightWidth: 8,
    borderTopColor: "transparent",
    borderBottomColor: "transparent",
    borderRightColor: colors.slateInk,
  },
  arrowRight: {
    right: -8,
    top: "50%",
    marginTop: -8,
    borderTopWidth: 8,
    borderBottomWidth: 8,
    borderLeftWidth: 8,
    borderTopColor: "transparent",
    borderBottomColor: "transparent",
    borderLeftColor: colors.slateInk,
  },
});
