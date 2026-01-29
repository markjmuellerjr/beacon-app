// Crypto polyfill MUST be first - provides getRandomValues for libsodium
import "./src/lib/crypto/polyfill";
import "react-native-gesture-handler";
import React, { useEffect, useState, useRef } from "react";
import { ActivityIndicator, View } from "react-native";
import { NavigationContainer, NavigationContainerRef } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { ReportDraftProvider } from "./src/context/ReportDraftContext";
import { DialogProvider } from "./src/context/DialogContext";
import { RootStackParamList } from "./src/types/navigation";
import { hasCompletedOnboarding } from "./src/lib/storage/onboardingStore";
import {
  registerForPushNotificationsAsync,
  setupNotificationChannel,
} from "./src/lib/notifications/pushNotifications";
import { initializeAnalytics, trackScreenView } from "./src/lib/analytics";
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
  const navigationRef = useRef<NavigationContainerRef<RootStackParamList>>(null);
  const routeNameRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    (async () => {
      // Initialize Google Analytics
      await initializeAnalytics();

      // Set up notification channels for Android
      await setupNotificationChannel();
      
      // Request push notification permissions on first launch
      const { granted, token } = await registerForPushNotificationsAsync();
      if (granted && token) {
        console.log("Push token:", token);
        // TODO: Send token to backend for storing/targeting notifications
      }
      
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
        <NavigationContainer
          ref={navigationRef}
          onReady={() => {
            // Track initial screen
            const currentRoute = navigationRef.current?.getCurrentRoute();
            if (currentRoute) {
              routeNameRef.current = currentRoute.name;
              trackScreenView(currentRoute.name);
            }
          }}
          onStateChange={async () => {
            // Track screen changes
            const previousRouteName = routeNameRef.current;
            const currentRoute = navigationRef.current?.getCurrentRoute();
            const currentRouteName = currentRoute?.name;

            if (previousRouteName !== currentRouteName && currentRouteName) {
              routeNameRef.current = currentRouteName;
              await trackScreenView(currentRouteName);
            }
          }}
        >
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
