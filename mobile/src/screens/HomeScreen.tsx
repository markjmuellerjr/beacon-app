import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { RootStackParamList } from "../types/navigation";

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
        <Text style={styles.buttonText}>View Beacon Map</Text>
      </Pressable>
      <Pressable
        style={styles.buttonSecondary}
        onPress={() => navigation.navigate("MySubmissions")}
      >
        <Text style={styles.buttonText}>My Submissions</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    justifyContent: "center",
    backgroundColor: "#0b0f1a",
  },
  title: {
    fontSize: 32,
    fontWeight: "700",
    color: "#fff",
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    color: "#cbd5f5",
    marginBottom: 24,
  },
  button: {
    backgroundColor: "#4f46e5",
    paddingVertical: 14,
    borderRadius: 10,
    marginBottom: 12,
    alignItems: "center",
  },
  buttonSecondary: {
    backgroundColor: "#1f2937",
    paddingVertical: 14,
    borderRadius: 10,
    marginBottom: 12,
    alignItems: "center",
  },
  buttonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});
