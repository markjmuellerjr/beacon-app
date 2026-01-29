# Google Analytics Setup

This app uses Google Analytics 4 (GA4) via the Measurement Protocol API to track user events and screen views.

## Setup Instructions

### 1. Create a Google Analytics Property

1. Go to [Google Analytics](https://analytics.google.com/)
2. Create a new property or select an existing one
3. Set up a Data Stream for your mobile app:
   - Go to **Admin** > **Data Streams**
   - Click **Add stream** > **iOS app** or **Android app**
   - Enter your app details
   - Click **Create stream**

### 2. Get Your Measurement ID

1. In your Data Stream settings, you'll see a **Measurement ID** (format: `G-XXXXXXXXXX`)
2. Copy this value

### 3. Create an API Secret

1. In the same Data Stream settings, scroll down to **Measurement Protocol API secrets**
2. Click **Create** to generate a new secret
3. Give it a name (e.g., "Beacon Mobile App")
4. Copy the **Secret value** (you won't be able to see it again)

### 4. Configure Environment Variables

Add the following to your `mobile/.env` file:

```env
EXPO_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX
EXPO_PUBLIC_GA_API_SECRET=your-api-secret-here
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
