import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, Pressable } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types/navigation";
import { useReportDraft } from "../context/ReportDraftContext";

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
        placeholderTextColor="#94a3b8"
        value={category}
        onChangeText={setCategoryLocal}
      />

      <Text style={styles.label}>Public Summary (max 160)</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        placeholder="Short public summary"
        placeholderTextColor="#94a3b8"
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
        placeholderTextColor="#94a3b8"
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
    padding: 24,
    backgroundColor: "#0b0f1a",
  },
  title: {
    fontSize: 22,
    fontWeight: "700",
    color: "#fff",
    marginBottom: 16,
  },
  label: {
    color: "#cbd5f5",
    marginBottom: 8,
  },
  input: {
    backgroundColor: "#111827",
    borderRadius: 10,
    padding: 12,
    color: "#fff",
    marginBottom: 12,
  },
  multiline: {
    minHeight: 80,
    textAlignVertical: "top",
  },
  counter: {
    color: "#64748b",
    textAlign: "right",
    marginBottom: 16,
  },
  button: {
    backgroundColor: "#4f46e5",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
    marginTop: 12,
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "600",
  },
});
