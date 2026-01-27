import React, { useState } from "react";
import {
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  ScrollView,
  Keyboard,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types/navigation";
import { useReportDraft } from "../context/ReportDraftContext";
import { semantic, spacing, typography, radii } from "../theme/tokens";

type Props = NativeStackScreenProps<RootStackParamList, "ReportDetails">;

export default function ReportDetailsScreen({ navigation }: Props) {
  const { draft, setCategory, setSummary, setNarrative } = useReportDraft();
  const [summary, setSummaryLocal] = useState(draft.summary);
  const [category, setCategoryLocal] = useState(draft.category);
  const [narrative, setNarrativeLocal] = useState(draft.narrative);

  const handleNext = () => {
    Keyboard.dismiss();
    setCategory(category.trim());
    setSummary(summary.trim());
    setNarrative(narrative.trim());
    navigation.navigate("ReportLocation");
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={Platform.OS === "ios" ? 100 : 0}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <Text style={styles.title}>Incident Details</Text>

        <Text style={styles.label} nativeID="categoryLabel">Category</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g. detention, checkpoint, use of force"
          placeholderTextColor={semantic.textMuted}
          value={category}
          onChangeText={setCategoryLocal}
          accessibilityLabel="Incident category"
          accessibilityHint="Enter the type of incident, for example detention, checkpoint, or use of force"
          accessibilityLabelledBy="categoryLabel"
          returnKeyType="next"
        />

        <Text style={styles.label} nativeID="summaryLabel">Public Summary (max 160)</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Short public summary"
          placeholderTextColor={semantic.textMuted}
          value={summary}
          onChangeText={setSummaryLocal}
          maxLength={160}
          multiline
          accessibilityLabel="Public summary"
          accessibilityHint="Enter a brief public summary of the incident, maximum 160 characters"
          accessibilityLabelledBy="summaryLabel"
          blurOnSubmit
        />
        <Text style={styles.counter} accessibilityLabel={`${summary.length} of 160 characters used`}>{summary.length}/160</Text>

        <Text style={styles.label} nativeID="narrativeLabel">Private Notes (protected)</Text>
        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Optional private notes"
          placeholderTextColor={semantic.textMuted}
          value={narrative}
          onChangeText={setNarrativeLocal}
          multiline
          accessibilityLabel="Private notes"
          accessibilityHint="Optional private notes that will only be visible to authorized officials"
          accessibilityLabelledBy="narrativeLabel"
          blurOnSubmit
          returnKeyType="done"
          onSubmitEditing={Keyboard.dismiss}
        />

        <Pressable
          style={[
            styles.button,
            (!category.trim() || !summary.trim()) && styles.buttonDisabled,
          ]}
          onPress={handleNext}
          disabled={!category.trim() || !summary.trim()}
          accessibilityLabel="Continue to location step"
          accessibilityRole="button"
          accessibilityState={{ disabled: !category.trim() || !summary.trim() }}
          accessibilityHint={!category.trim() || !summary.trim() ? "Enter category and summary to continue" : undefined}
        >
          <Text style={styles.buttonText}>Next: Location</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: semantic.surfacePrimary,
  },
  scrollContent: {
    flexGrow: 1,
    padding: spacing.space5,
  },
  title: {
    fontSize: typography.sizeLg,
    lineHeight: typography.lineHeightLg,
    fontWeight: "700",
    color: semantic.textPrimaryLight,
    marginBottom: spacing.space4,
  },
  label: {
    color: semantic.textMuted,
    marginBottom: spacing.space2,
    fontSize: typography.sizeSm,
    lineHeight: typography.lineHeightSm,
  },
  input: {
    backgroundColor: semantic.surfacePrimary,
    borderRadius: radii.md,
    padding: spacing.space3,
    color: semantic.textPrimaryLight,
    marginBottom: spacing.space3,
    borderWidth: 1,
    borderColor: semantic.textMuted,
  },
  multiline: {
    minHeight: 96,
    textAlignVertical: "top",
  },
  counter: {
    color: semantic.textMuted,
    fontSize: typography.sizeXs,
    lineHeight: typography.lineHeightSm,
    textAlign: "right",
    marginBottom: spacing.space4,
  },
  button: {
    backgroundColor: semantic.actionPrimary,
    paddingVertical: spacing.space3,
    borderRadius: radii.md,
    alignItems: "center",
    marginTop: spacing.space3,
    minHeight: 44,
    justifyContent: "center",
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  buttonText: {
    color: semantic.textPrimaryDark,
    fontWeight: "600",
    fontSize: typography.sizeMd,
    lineHeight: typography.lineHeightMd,
  },
});
