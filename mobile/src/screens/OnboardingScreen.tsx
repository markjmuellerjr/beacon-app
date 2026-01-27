import React, { useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Dimensions,
  Animated,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types/navigation";
import { semantic, spacing, typography, radii, colors } from "../theme/tokens";
import { markOnboardingComplete } from "../lib/storage/onboardingStore";

type Props = NativeStackScreenProps<RootStackParamList, "Onboarding">;

const { width } = Dimensions.get("window");

type OnboardingStep = {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  title: string;
  description: string;
  features: string[];
};

const STEPS: OnboardingStep[] = [
  {
    icon: "shield-checkmark",
    iconColor: colors.civicTeal,
    title: "Complete Anonymity",
    description:
      "Beacon protects your identity from the moment you open the app.",
    features: [
      "No account or sign-up required",
      "No email, phone, or personal info collected",
      "Only a random device ID is used—never linked to you",
      "Your identity stays hidden, always",
    ],
  },
  {
    icon: "lock-closed",
    iconColor: colors.beaconGold,
    title: "Your Data Stays Private",
    description:
      "Your evidence is protected on your phone before it ever leaves.",
    features: [
      "Industry-standard protection",
      "Media secured before sending",
      "Only authorized officials can view",
      "We never see your raw footage",
    ],
  },
  {
    icon: "location",
    iconColor: "#FF6B6B",
    title: "Location Privacy",
    description:
      "We protect your exact location while still enabling nearby alerts.",
    features: [
      "Your exact spot is hidden (~500m blur)",
      "Intersections shown instead of addresses",
      "Grouped by area to hide your position",
      "You control when location is shared",
    ],
  },
  {
    icon: "radio",
    iconColor: colors.beaconGold,
    title: "How Beacon Works",
    description: "A powerful toolkit for community safety.",
    features: [
      "🔴 Record — Capture video or photo evidence",
      "📡 Beacon — Alert nearby users anonymously",
      "📤 Upload — Submit protected reports",
      "📋 Feed — View anonymized community reports",
    ],
  },
];

export default function OnboardingScreen({ navigation }: Props) {
  const [currentStep, setCurrentStep] = useState(0);
  const scrollViewRef = useRef<ScrollView>(null);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const goToStep = (step: number) => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 150,
      useNativeDriver: true,
    }).start(() => {
      setCurrentStep(step);
      scrollViewRef.current?.scrollTo({ x: step * width, animated: true });
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();
    });
  };

  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      goToStep(currentStep + 1);
    } else {
      completeOnboarding();
    }
  };

  const handleSkip = () => {
    completeOnboarding();
  };

  const completeOnboarding = async () => {
    await markOnboardingComplete();
    navigation.replace("Home");
  };

  const step = STEPS[currentStep];
  const isLastStep = currentStep === STEPS.length - 1;

  return (
    <View style={styles.container}>
      {/* Background gradient effect */}
      <View style={styles.gradientOverlay} />

      {/* Skip button */}
      {!isLastStep && (
        <Pressable
          style={styles.skipButton}
          onPress={handleSkip}
          accessibilityLabel="Skip onboarding"
          accessibilityRole="button"
        >
          <Text style={styles.skipText}>Skip</Text>
        </Pressable>
      )}

      {/* Content */}
      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        {/* Icon */}
        <View style={[styles.iconContainer, { borderColor: step.iconColor }]}>
          <Ionicons name={step.icon} size={64} color={step.iconColor} />
        </View>

        {/* Title & Description */}
        <Text style={styles.title}>{step.title}</Text>
        <Text style={styles.description}>{step.description}</Text>

        {/* Feature list */}
        <View style={styles.featureList}>
          {step.features.map((feature, index) => (
            <View key={index} style={styles.featureItem}>
              <View style={styles.featureBullet} />
              <Text style={styles.featureText}>{feature}</Text>
            </View>
          ))}
        </View>
      </Animated.View>

      {/* Progress dots */}
      <View style={styles.progressContainer} accessibilityRole="tablist">
        {STEPS.map((stepItem, index) => (
          <Pressable
            key={index}
            onPress={() => goToStep(index)}
            style={styles.dotTouchable}
            accessibilityLabel={`Go to step ${index + 1}: ${stepItem.title}`}
            accessibilityRole="tab"
            accessibilityState={{
              selected: index === currentStep,
            }}
          >
            <View
              style={[
                styles.dot,
                index === currentStep && styles.dotActive,
                index < currentStep && styles.dotCompleted,
              ]}
            />
          </Pressable>
        ))}
      </View>

      {/* Action button */}
      <Pressable
        style={styles.primaryButton}
        onPress={handleNext}
        accessibilityLabel={isLastStep ? "Get started with Beacon" : "Continue to next step"}
        accessibilityRole="button"
      >
        <Text style={styles.primaryButtonText}>
          {isLastStep ? "Get Started" : "Continue"}
        </Text>
        {!isLastStep && (
          <Ionicons
            name="arrow-forward"
            size={20}
            color={colors.slateInk}
            style={styles.buttonIcon}
            accessibilityElementsHidden
          />
        )}
      </Pressable>

      {/* Legal footer */}
      <Text style={styles.legalText}>
        By continuing, you acknowledge that all data is processed according to
        our privacy-first principles. No personal data is ever collected.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: semantic.surfacePrimary,
    paddingHorizontal: spacing.space5,
    paddingTop: spacing.space7 + spacing.space5,
    paddingBottom: spacing.space6,
  },
  gradientOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 300,
    backgroundColor: "rgba(31, 111, 120, 0.08)",
    borderBottomLeftRadius: 200,
    borderBottomRightRadius: 200,
  },
  skipButton: {
    position: "absolute",
    top: spacing.space7,
    right: spacing.space5,
    zIndex: 10,
    paddingVertical: spacing.space2,
    paddingHorizontal: spacing.space3,
    minHeight: 44,
    minWidth: 44,
    justifyContent: "center",
    alignItems: "center",
  },
  skipText: {
    color: semantic.textMuted,
    fontSize: typography.sizeMd,
    fontWeight: "500",
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  iconContainer: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 3,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    marginBottom: spacing.space6,
  },
  title: {
    color: semantic.textPrimaryLight,
    fontSize: typography.sizeXxl,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: spacing.space3,
    letterSpacing: -0.5,
  },
  description: {
    color: semantic.textMuted,
    fontSize: typography.sizeMd,
    lineHeight: typography.lineHeightMd,
    textAlign: "center",
    marginBottom: spacing.space5,
    paddingHorizontal: spacing.space4,
  },
  featureList: {
    alignSelf: "stretch",
    paddingHorizontal: spacing.space4,
  },
  featureItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing.space3,
  },
  featureBullet: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.civicTeal,
    marginRight: spacing.space3,
  },
  featureText: {
    color: semantic.textPrimaryLight,
    fontSize: typography.sizeSm,
    lineHeight: typography.lineHeightSm,
    flex: 1,
  },
  progressContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: spacing.space5,
    gap: spacing.space2,
  },
  dotTouchable: {
    padding: spacing.space2,
    minWidth: 44,
    minHeight: 44,
    justifyContent: "center",
    alignItems: "center",
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
  },
  dotActive: {
    width: 24,
    backgroundColor: colors.beaconGold,
  },
  dotCompleted: {
    backgroundColor: colors.civicTeal,
  },
  primaryButton: {
    backgroundColor: colors.beaconGold,
    paddingVertical: spacing.space4,
    paddingHorizontal: spacing.space6,
    borderRadius: radii.pill,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.space4,
    minHeight: 56,
    shadowColor: colors.beaconGold,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  primaryButtonText: {
    color: colors.slateInk,
    fontSize: typography.sizeLg,
    fontWeight: "700",
  },
  buttonIcon: {
    marginLeft: spacing.space2,
  },
  legalText: {
    color: semantic.textMuted,
    fontSize: typography.sizeXs,
    lineHeight: typography.lineHeightSm,
    textAlign: "center",
    paddingHorizontal: spacing.space4,
  },
});
