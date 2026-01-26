import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Pressable } from "react-native";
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
    setCategory(category.trim());
    setSummary(summary.trim());
    setNarrative(narrative.trim());
    navigation.navigate("ReportLocation");
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Incident Details</Text>

      <Text style={styles.label}>Category</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. detention, checkpoint, use of force"
        placeholderTextColor={semantic.textMuted}
        value={category}
        onChangeText={setCategoryLocal}
      />

      <Text style={styles.label}>Public Summary (max 160)</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        placeholder="Short public summary"
        placeholderTextColor={semantic.textMuted}
        value={summary}
        onChangeText={setSummaryLocal}
        maxLength={160}
        multiline
      />
      <Text style={styles.counter}>{summary.length}/160</Text>

      <Text style={styles.label}>Private Narrative (encrypted)</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        placeholder="Optional encrypted notes"
        placeholderTextColor={semantic.textMuted}
        value={narrative}
        onChangeText={setNarrativeLocal}
        multiline
      />

      <Pressable
        style={[
          styles.button,
          (!category.trim() || !summary.trim()) && styles.buttonDisabled,
        ]}
        onPress={handleNext}
        disabled={!category.trim() || !summary.trim()}
      >
        <Text style={styles.buttonText}>Next: Location</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.space5,
    backgroundColor: semantic.surfacePrimary,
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
