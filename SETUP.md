# Beacon App Setup Guide

## Supabase Connection Status ✅

Your Supabase MCP is connected and working! 
- **Project URL**: https://fedybgcmtavarynpawsn.supabase.co
- **Database Tables**: All tables are present and ready
- **Connection Test**: ✅ Successful

## Architecture

The mobile app connects **directly to Supabase** — no backend server required!

- **Database**: Supabase PostgreSQL (direct client access)
- **Storage**: Supabase Storage for encrypted incident files
- **Auth**: Anonymous/device-based (no login required)

## Environment Configuration

### Mobile App Setup

1. **Create `.env` file in `mobile/` directory:**

```bash
cd mobile
```

2. **Create the `.env` file with the following content:**

```env
# Supabase Connection
# Get these from: https://supabase.com/dashboard/project/fedybgcmtavarynpawsn/settings/api
EXPO_PUBLIC_SUPABASE_URL=https://fedybgcmtavarynpawsn.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

**To get your Supabase anon key:**
1. Go to https://supabase.com/dashboard/project/fedybgcmtavarynpawsn/settings/api
2. Copy your Project URL into `EXPO_PUBLIC_SUPABASE_URL`
3. Copy the **anon public** key into `EXPO_PUBLIC_SUPABASE_ANON_KEY`

> **Note:** The `app.json` already contains fallback values under `extra.supabaseUrl` and `extra.supabasePublishableKey`, so the app will work without a `.env` file if those are configured.

## Supabase Setup

### 1. Create Storage Bucket

Create a storage bucket named `incidents` for encrypted media:

1. Go to https://supabase.com/dashboard/project/fedybgcmtavarynpawsn/storage/buckets
2. Click "New bucket"
3. Name: `incidents`
4. Public: **No** (private bucket)
5. Click "Create bucket"

### 2. Configure Storage Policies

Add a policy to allow authenticated uploads:

```sql
-- Allow anyone to upload to incidents bucket (for anonymous incident reporting)
CREATE POLICY "Allow public uploads to incidents"
ON storage.objects
FOR INSERT
TO anon
WITH CHECK (bucket_id = 'incidents');

-- Allow reading own uploads
CREATE POLICY "Allow public reads from incidents"
ON storage.objects
FOR SELECT
TO anon
USING (bucket_id = 'incidents');
```

### 3. Configure RLS Policies (if not already set)

The tables should have Row Level Security policies. Here are recommended policies:

```sql
-- public_incidents: Anyone can insert and read
ALTER TABLE public_incidents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can create incidents"
ON public_incidents FOR INSERT TO anon
WITH CHECK (true);

CREATE POLICY "Anyone can read active incidents"
ON public_incidents FOR SELECT TO anon
USING (status = 'active');

-- private_bundles: Anyone can insert, only service role can read
ALTER TABLE private_bundles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can create private bundles"
ON private_bundles FOR INSERT TO anon
WITH CHECK (true);

-- key_envelopes: Anyone can insert
ALTER TABLE key_envelopes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can create key envelopes"
ON key_envelopes FOR INSERT TO anon
WITH CHECK (true);
```

## Installation & Launch

### Mobile App

```bash
cd mobile
npm install
npm run start:clean  # Clears Metro cache
```

This will start the Expo development server. You can then:
- Press `i` to open iOS simulator
- Press `a` to open Android emulator
- Scan the QR code with Expo Go app on your phone

### Building for iOS

```bash
cd mobile
npx expo run:ios
```

## Verification

### Test Database Connection

The Supabase MCP connection has been verified and is working. All required tables exist:
- `public_incidents`
- `private_bundles`
- `key_envelopes`
- `partners`
- `push_subscribers`

## Troubleshooting

### "Missing Supabase config" error

1. Ensure `mobile/.env` exists with `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`
2. Or verify `app.json` has the values under `expo.extra.supabaseUrl` and `expo.extra.supabasePublishableKey`
3. Restart Metro with cache clear: `npm run start:clean`

### Storage upload fails

1. Ensure the `incidents` bucket exists in Supabase Storage
2. Check that storage policies allow uploads from the `anon` role
3. Verify your anon key is correct

### "Route missing default export" errors

These typically mean Metro has a stale cache:
```bash
cd mobile
npm run start:clean
```

Then rebuild the iOS app in Xcode.

## Backend (Optional)

The `backend/` directory contains an Express server that was previously used as a middleware layer. It's no longer required for basic functionality since the mobile app now connects directly to Supabase.

You may still want to use the backend for:
- Custom rate limiting
- Abuse scoring
- Push notification dispatch
- Additional server-side validation

## Next Steps

1. ✅ Supabase MCP connection verified
2. ⏳ Create `mobile/.env` (or configure `app.json`)
3. ⏳ Create `incidents` storage bucket in Supabase
4. ⏳ Configure RLS policies
5. ⏳ Install dependencies (`npm install` in mobile)
6. ⏳ Start mobile app
