import * as SecureStore from "expo-secure-store";

const ONBOARDING_KEY = "beacon_onboarding_complete";

export async function hasCompletedOnboarding(): Promise<boolean> {
  try {
    const value = await SecureStore.getItemAsync(ONBOARDING_KEY);
    return value === "true";
  } catch {
    return false;
  }
}

export async function markOnboardingComplete(): Promise<void> {
  try {
    await SecureStore.setItemAsync(ONBOARDING_KEY, "true");
  } catch (error) {
    console.error("Failed to mark onboarding complete:", error);
  }
}

export async function resetOnboarding(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(ONBOARDING_KEY);
  } catch (error) {
    console.error("Failed to reset onboarding:", error);
  }
}
