/**
 * Google Analytics 4 Service
 * 
 * Uses the Google Analytics 4 Measurement Protocol API to track events
 * and screen views in the mobile app.
 * 
 * To get your Measurement ID:
 * 1. Go to https://analytics.google.com/
 * 2. Select your property (or create one)
 * 3. Go to Admin > Data Streams
 * 4. Select your app stream (or create one)
 * 5. Copy the Measurement ID (format: G-XXXXXXXXXX)
 * 
 * To get your API Secret:
 * 1. In the same Data Stream settings
 * 2. Click "Measurement Protocol API secrets"
 * 3. Create a new secret
 * 4. Copy the secret value
 */

import Constants from "expo-constants";
import * as Crypto from "expo-crypto";
import * as SecureStore from "expo-secure-store";

const MEASUREMENT_ID = process.env.EXPO_PUBLIC_GA_MEASUREMENT_ID;
const API_SECRET = process.env.EXPO_PUBLIC_GA_API_SECRET;

// Client ID storage key
const CLIENT_ID_STORAGE_KEY = "@beacon_ga_client_id";

// Cache for client ID
let cachedClientId: string | null = null;

/**
 * Get or create a persistent client ID for this device
 */
async function getClientId(): Promise<string> {
  if (cachedClientId) {
    return cachedClientId;
  }

  try {
    let clientId = await SecureStore.getItemAsync(CLIENT_ID_STORAGE_KEY);
    
    if (!clientId) {
      // Generate a new client ID (UUID format)
      clientId = await Crypto.randomUUID();
      await SecureStore.setItemAsync(CLIENT_ID_STORAGE_KEY, clientId);
    }
    
    cachedClientId = clientId;
    return clientId;
  } catch (error) {
    // Fallback to a generated ID if secure store fails
    console.warn("Failed to get client ID from secure store:", error);
    return await Crypto.randomUUID();
  }
}

/**
 * Get user properties (device info, app version, etc.)
 */
function getUserProperties() {
  return {
    app_version: Constants.expoConfig?.version || "0.1.0",
    app_name: Constants.expoConfig?.name || "Beacon",
    platform: Constants.platform?.ios ? "iOS" : "Android",
    os_version: Constants.systemVersion || "unknown",
  };
}

/**
 * Send an event to Google Analytics
 */
async function sendEvent(
  eventName: string,
  eventParams?: Record<string, any>
): Promise<void> {
  // Skip if not configured
  if (!MEASUREMENT_ID || !API_SECRET) {
    if (__DEV__) {
      console.log("[Analytics] Skipping event - GA not configured:", eventName);
    }
    return;
  }

  try {
    const clientId = await getClientId();
    const userProperties = getUserProperties();

    const payload = {
      client_id: clientId,
      events: [
        {
          name: eventName,
          params: {
            ...eventParams,
            ...userProperties,
            engagement_time_msec: 100, // Default engagement time
          },
        },
      ],
    };

    const url = `https://www.google-analytics.com/mp/collect?measurement_id=${MEASUREMENT_ID}&api_secret=${API_SECRET}`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok && __DEV__) {
      console.warn("[Analytics] Failed to send event:", response.status, response.statusText);
    }
  } catch (error) {
    // Silently fail in production, log in development
    if (__DEV__) {
      console.warn("[Analytics] Error sending event:", error);
    }
  }
}

/**
 * Track a screen view
 */
export async function trackScreenView(screenName: string, screenClass?: string): Promise<void> {
  await sendEvent("screen_view", {
    screen_name: screenName,
    screen_class: screenClass || screenName,
  });
}

/**
 * Track a custom event
 */
export async function trackEvent(
  eventName: string,
  parameters?: Record<string, any>
): Promise<void> {
  await sendEvent(eventName, parameters);
}

/**
 * Track when a user starts a report
 */
export async function trackReportStart(): Promise<void> {
  await trackEvent("report_start");
}

/**
 * Track when a user completes a report
 */
export async function trackReportComplete(reportId?: string): Promise<void> {
  await trackEvent("report_complete", reportId ? { report_id: reportId } : undefined);
}

/**
 * Track when a user views an incident
 */
export async function trackIncidentView(incidentId: string): Promise<void> {
  await trackEvent("incident_view", { incident_id: incidentId });
}

/**
 * Track when a user shares an incident
 */
export async function trackIncidentShare(incidentId: string): Promise<void> {
  await trackEvent("incident_share", { incident_id: incidentId });
}

/**
 * Track when a user enables/disables notifications
 */
export async function trackNotificationToggle(enabled: boolean): Promise<void> {
  await trackEvent("notification_toggle", { enabled });
}

/**
 * Initialize Google Analytics
 * Call this once when the app starts
 */
export async function initializeAnalytics(): Promise<void> {
  if (!MEASUREMENT_ID || !API_SECRET) {
    if (__DEV__) {
      console.warn(
        "[Analytics] Google Analytics not configured. Set EXPO_PUBLIC_GA_MEASUREMENT_ID and EXPO_PUBLIC_GA_API_SECRET in your .env file"
      );
    }
    return;
  }

  // Pre-fetch client ID to ensure it's ready
  await getClientId();

  // Track app open
  await trackEvent("app_open");

  if (__DEV__) {
    console.log("[Analytics] Initialized with Measurement ID:", MEASUREMENT_ID);
  }
}
