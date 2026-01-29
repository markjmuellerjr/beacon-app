import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import Constants from "expo-constants";

// Configure how notifications appear when the app is in the foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export interface PushNotificationStatus {
  granted: boolean;
  token?: string;
}

/**
 * Requests push notification permissions from the user.
 * Should be called early in the app lifecycle (e.g., on first launch).
 */
export async function registerForPushNotificationsAsync(): Promise<PushNotificationStatus> {
  // Check existing permissions first
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  
  let finalStatus = existingStatus;
  
  // Only ask if permissions have not already been determined
  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }
  
  if (finalStatus !== "granted") {
    return { granted: false };
  }

  // Get the push token for this device (requires extra.eas.projectId in app.json)
  const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
  if (!projectId) {
    return { granted: true };
  }

  try {
    const tokenData = await Notifications.getExpoPushTokenAsync({ projectId });
    return {
      granted: true,
      token: tokenData.data,
    };
  } catch (error) {
    console.warn("Failed to get push token:", error);
    return { granted: true };
  }
}

/**
 * Check if push notifications are currently enabled
 */
export async function checkNotificationPermissions(): Promise<boolean> {
  const { status } = await Notifications.getPermissionsAsync();
  return status === "granted";
}

/**
 * Configure Android notification channel (required for Android 8+)
 */
export async function setupNotificationChannel(): Promise<void> {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "Default",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#F2B705",
    });

    // Channel for nearby incident alerts
    await Notifications.setNotificationChannelAsync("alerts", {
      name: "Incident Alerts",
      description: "Alerts about nearby incidents in your area",
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 500, 250, 500],
      lightColor: "#FF6B6B",
    });
  }
}
