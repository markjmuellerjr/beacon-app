# Google Analytics Setup

This app uses Google Analytics 4 (GA4) for the mobile app (Measurement Protocol API) and the website (gtag.js).

## Website (Beacon marketing site)

The Beacon website (`website/`) uses GA4 with measurement ID **G-HZBENTZBDJ**.

- **Component**: `website/src/components/GoogleAnalytics.tsx` – loads gtag.js and sends page views on load and on client-side route changes.
- **Layout**: The component is included in `website/src/app/layout.tsx` so every page is tracked.
- **Override**: Set `NEXT_PUBLIC_GA_MEASUREMENT_ID` in the website’s environment to use a different measurement ID (e.g. per environment).

To verify: open the site, then check **Google Analytics → Reports → Realtime** for active users and page views.

---

## Mobile app (iOS)

The mobile app uses GA4 via the Measurement Protocol API to track user events and screen views.

## GoogleService-Info.plist (iOS)

The app includes `GoogleService-Info.plist` from your Firebase/Google project and Expo is configured to use it for iOS builds.

- **Location**: `mobile/GoogleService-Info.plist`
- **Config**: `app.json` → `expo.ios.googleServicesFile` → `"./GoogleService-Info.plist"`

The plist links the app to your Firebase project (`beacon-7dec1`). The **Measurement ID** (G-XXXXXXXXXX) is **not** stored in the plist; you get it from Firebase or GA4 (see below). If you replace the plist (e.g. from a new Firebase app), update this file and ensure the path in `app.json` stays correct.

If your plist has `IS_ANALYTICS_ENABLED` set to `false`, enable **Google Analytics** for the app in [Firebase Console](https://console.firebase.google.com/) → Project settings → Your apps → your iOS app, so that a GA4 data stream and Measurement ID exist.

## Setup Instructions

### 1. Create a Google Analytics Property (or use Firebase)

If you use **Firebase** (e.g. you have `GoogleService-Info.plist`):

1. Open [Firebase Console](https://console.firebase.google.com/) → your project (**beacon-7dec1**).
2. Go to **Project settings** (gear) → **Your apps** → select your iOS app.
3. Under **Google Analytics**, you’ll see **Measurement ID** (format: `G-XXXXXXXXXX`). Use that.
4. If Analytics isn’t linked yet, use **Link to Google Analytics** and create or select a GA4 property, then add an **iOS** data stream. The Measurement ID appears in the stream settings.

If you use **GA4 only** (no Firebase):

1. Go to [Google Analytics](https://analytics.google.com/) → **Admin** → **Data Streams**.
2. Add an **iOS app** stream (or use an existing one).
3. The **Measurement ID** is shown in the stream details.

### 2. Get Your Measurement ID

- **From Firebase**: Project settings → Your app → Google Analytics → Measurement ID.
- **From GA4**: Admin → Data Streams → your iOS app stream → Measurement ID (`G-XXXXXXXXXX`).

Copy this value; you’ll add it to `mobile/.env` below.

### 3. Create an API Secret

1. In the same Data Stream settings, scroll down to **Measurement Protocol API secrets**
2. Click **Create** to generate a new secret
3. Give it a name (e.g., "Beacon Mobile App")
4. Copy the **Secret value** (you won't be able to see it again)

### 4. Configure Environment Variables

Add the following to your `mobile/.env` file:

```env
EXPO_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX
EXPO_PUBLIC_GA_API_SECRET=V4p6_mhPSHCs4pi2L7vj0g
```

You can also run the setup script which will create a template:

```bash
./setup-env.sh
```

Then edit `mobile/.env` and uncomment/add the Google Analytics variables.

### 5. Restart Your App

After adding the environment variables, restart your Expo development server:

```bash
cd mobile
npm run start:clean
```

## What Gets Tracked

### Automatic Tracking

- **Screen views**: Automatically tracked when users navigate between screens
- **App opens**: Tracked when the app starts

### Custom Events

The analytics service provides helper functions for common events:

- `trackReportStart()` - When a user starts creating a report
- `trackReportComplete(reportId)` - When a user submits a report
- `trackIncidentView(incidentId)` - When a user views an incident
- `trackIncidentShare(incidentId)` - When a user shares an incident
- `trackNotificationToggle(enabled)` - When notifications are enabled/disabled

### Usage Example

```typescript
import { trackReportStart, trackReportComplete } from "./src/lib/analytics";

// Track when user starts a report
await trackReportStart();

// Track when user completes a report
await trackReportComplete(reportId);
```

## Privacy Considerations

- Client IDs are stored securely on-device using Expo SecureStore
- No personally identifiable information (PII) is sent to Google Analytics
- All tracking is opt-in via environment variables (if not configured, tracking is disabled)
- Events are sent asynchronously and failures are silent in production

## Testing

In development mode, the analytics service will log events to the console. Check your console for messages like:

```
[Analytics] Initialized with Measurement ID: G-XXXXXXXXXX
```

To verify events are being sent:

1. Go to Google Analytics > **Reports** > **Realtime**
2. Use your app and navigate between screens
3. You should see events appearing in the Realtime report within a few seconds

## Troubleshooting

### Events not appearing in Google Analytics

1. **Check environment variables**: Make sure `EXPO_PUBLIC_GA_MEASUREMENT_ID` and `EXPO_PUBLIC_GA_API_SECRET` are set correctly
2. **Restart the app**: Environment variables are loaded at build time, so you need to restart
3. **Check console logs**: In development, check for analytics-related warnings
4. **Verify API Secret**: Make sure the API secret is correct and hasn't been revoked
5. **Check network**: Ensure the device has internet connectivity

### Analytics not working in production

- Make sure environment variables are set in your build environment (Expo EAS, CI/CD, etc.)
- For Expo builds, you may need to configure environment variables in `app.json` or via EAS Secrets
