// Crypto polyfill MUST be first - provides getRandomValues for libsodium
import "./src/lib/crypto/polyfill";
import "react-native-gesture-handler";
import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { ReportDraftProvider } from "./src/context/ReportDraftContext";
import { RootStackParamList } from "./src/types/navigation";
import HomeMapScreen from "./src/screens/HomeMapScreen";
import ReportCaptureScreen from "./src/screens/ReportCaptureScreen";
import ReportDetailsScreen from "./src/screens/ReportDetailsScreen";
import ReportLocationScreen from "./src/screens/ReportLocationScreen";
import ReportReviewSubmitScreen from "./src/screens/ReportReviewSubmitScreen";
import MapFeedScreen from "./src/screens/MapFeedScreen";
import IncidentPublicDetailScreen from "./src/screens/IncidentPublicDetailScreen";
import MySubmissionsScreen from "./src/screens/MySubmissionsScreen";

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  return (
    <ReportDraftProvider>
      <NavigationContainer>
        <Stack.Navigator>
          <Stack.Screen
            name="Home"
            component={HomeMapScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen name="ReportCapture" component={ReportCaptureScreen} />
          <Stack.Screen name="ReportDetails" component={ReportDetailsScreen} />
          <Stack.Screen name="ReportLocation" component={ReportLocationScreen} />
          <Stack.Screen
            name="ReportReviewSubmit"
            component={ReportReviewSubmitScreen}
          />
          <Stack.Screen name="MapFeed" component={MapFeedScreen} />
          <Stack.Screen
            name="IncidentPublicDetail"
            component={IncidentPublicDetailScreen}
            options={{ title: "Public Incident" }}
          />
          <Stack.Screen name="MySubmissions" component={MySubmissionsScreen} />
        </Stack.Navigator>
      </NavigationContainer>
    </ReportDraftProvider>
  );
}
