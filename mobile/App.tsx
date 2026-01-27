// Crypto polyfill MUST be first - provides getRandomValues for libsodium
import "./src/lib/crypto/polyfill";
import "react-native-gesture-handler";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { ReportDraftProvider } from "./src/context/ReportDraftContext";
import { DialogProvider } from "./src/context/DialogContext";
import { RootStackParamList } from "./src/types/navigation";
import { hasCompletedOnboarding } from "./src/lib/storage/onboardingStore";
import OnboardingScreen from "./src/screens/OnboardingScreen";
import HomeMapScreen from "./src/screens/HomeMapScreen";
import ReportCaptureScreen from "./src/screens/ReportCaptureScreen";
import ReportDetailsScreen from "./src/screens/ReportDetailsScreen";
import ReportLocationScreen from "./src/screens/ReportLocationScreen";
import ReportReviewSubmitScreen from "./src/screens/ReportReviewSubmitScreen";
import MapFeedScreen from "./src/screens/MapFeedScreen";
import IncidentPublicDetailScreen from "./src/screens/IncidentPublicDetailScreen";
import MySubmissionsScreen from "./src/screens/MySubmissionsScreen";
import MyDataScreen from "./src/screens/MyDataScreen";

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);

  useEffect(() => {
    (async () => {
      const completed = await hasCompletedOnboarding();
      setShowOnboarding(!completed);
      setIsLoading(false);
    })();
  }, []);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#0F1F2E" }}>
        <ActivityIndicator size="large" color="#F2B705" />
      </View>
    );
  }

  return (
    <DialogProvider>
      <ReportDraftProvider>
        <NavigationContainer>
          <Stack.Navigator initialRouteName={showOnboarding ? "Onboarding" : "Home"}>
            <Stack.Screen
              name="Onboarding"
              component={OnboardingScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="Home"
              component={HomeMapScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="ReportCapture"
              component={ReportCaptureScreen}
              options={{ title: "Capture Evidence" }}
            />
            <Stack.Screen
              name="ReportDetails"
              component={ReportDetailsScreen}
              options={{ title: "Add Details" }}
            />
            <Stack.Screen
              name="ReportLocation"
              component={ReportLocationScreen}
              options={{ title: "Set Location" }}
            />
            <Stack.Screen
              name="ReportReviewSubmit"
              component={ReportReviewSubmitScreen}
              options={{ title: "Review & Submit" }}
            />
            <Stack.Screen
              name="MapFeed"
              component={MapFeedScreen}
              options={{ title: "Nearby Incidents" }}
            />
            <Stack.Screen
              name="IncidentPublicDetail"
              component={IncidentPublicDetailScreen}
              options={{ title: "Incident Details" }}
            />
            <Stack.Screen
              name="MySubmissions"
              component={MySubmissionsScreen}
              options={{ title: "My Reports" }}
            />
            <Stack.Screen
              name="MyData"
              component={MyDataScreen}
              options={{ title: "My Data" }}
            />
          </Stack.Navigator>
        </NavigationContainer>
      </ReportDraftProvider>
    </DialogProvider>
  );
}
