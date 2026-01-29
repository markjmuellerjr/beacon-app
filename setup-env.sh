#!/bin/bash

# Beacon App Environment Setup Script
# This script helps you create the necessary .env files

set -e

echo "🚀 Beacon App Environment Setup"
echo "================================"
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Backend .env setup
echo -e "${YELLOW}Setting up backend/.env...${NC}"
if [ -f "backend/.env" ]; then
    echo "  ⚠️  backend/.env already exists. Skipping..."
    if ! grep -q '^SUPABASE_URL=' backend/.env; then
        echo -e "  ${YELLOW}⚠️  SUPABASE_URL is missing in backend/.env${NC}"
    fi
    if ! grep -q '^SUPABASE_PUBLISHABLE_KEY=' backend/.env; then
        echo -e "  ${YELLOW}⚠️  SUPABASE_PUBLISHABLE_KEY is missing in backend/.env${NC}"
    fi
else
    cat > backend/.env << 'EOF'
# Supabase API Connection (publishable key)
# Get your project URL and publishable key from:
# https://supabase.com/dashboard/project/fedybgcmtavarynpawsn/settings/api
SUPABASE_URL=https://fedybgcmtavarynpawsn.supabase.co
SUPABASE_PUBLISHABLE_KEY=sb_publishable_DEP74fclhc5KmbSsov58Bw_RrwMm34X

# Server Configuration
PORT=4000

# Session Secret (generate a random string for production)
SESSION_SECRET=dev-session-secret-change-me

# Storage Upload Base URL
STORAGE_UPLOAD_BASE=https://storage.example/upload

# Environment
NODE_ENV=development
EOF
    echo -e "  ${GREEN}✅ Created backend/.env${NC}"
    echo -e "  ${YELLOW}⚠️  IMPORTANT: Update SUPABASE_PUBLISHABLE_KEY with your actual key!${NC}"
fi

# Mobile .env setup
echo ""
echo -e "${YELLOW}Setting up mobile/.env...${NC}"
if [ -f "mobile/.env" ]; then
    echo "  ⚠️  mobile/.env already exists. Skipping..."
    if ! grep -q '^EXPO_PUBLIC_API_BASE_URL=' mobile/.env; then
        echo -e "  ${YELLOW}⚠️  EXPO_PUBLIC_API_BASE_URL is missing in mobile/.env${NC}"
    fi
    if ! grep -q '^EXPO_PUBLIC_SUPABASE_URL=' mobile/.env; then
        echo -e "  ${YELLOW}⚠️  EXPO_PUBLIC_SUPABASE_URL is missing in mobile/.env${NC}"
    fi
    if ! grep -q '^EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=' mobile/.env; then
        echo -e "  ${YELLOW}⚠️  EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY is missing in mobile/.env${NC}"
    fi
    if ! grep -q '^EXPO_PUBLIC_GA_MEASUREMENT_ID=' mobile/.env; then
        echo -e "  ${YELLOW}⚠️  EXPO_PUBLIC_GA_MEASUREMENT_ID is missing in mobile/.env (optional)${NC}"
    fi
    if ! grep -q '^EXPO_PUBLIC_GA_API_SECRET=' mobile/.env; then
        echo -e "  ${YELLOW}⚠️  EXPO_PUBLIC_GA_API_SECRET is missing in mobile/.env (optional)${NC}"
    fi
else
    cat > mobile/.env << 'EOF'
# API Base URL
# Point this to your backend server URL
# For local development with Expo, use: http://localhost:4000 (for simulator/emulator)
# For physical device, use your computer's local IP: http://192.168.1.XXX:4000
# Or use a tunnel service like ngrok
EXPO_PUBLIC_API_BASE_URL=http://localhost:4000

# Supabase (publishable) connection for any client-side modules that require it
# Use the same project URL and publishable key as the backend.
EXPO_PUBLIC_SUPABASE_URL=https://fedybgcmtavarynpawsn.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_DEP74fclhc5KmbSsov58Bw_RrwMm34X

# Google Analytics 4 Configuration (optional)
# To get these values:
# 1. Go to https://analytics.google.com/
# 2. Select your property (or create one)
# 3. Go to Admin > Data Streams
# 4. Select your app stream (or create one)
# 5. Copy the Measurement ID (format: G-XXXXXXXXXX)
# 6. Click "Measurement Protocol API secrets" and create a new secret
# 7. Copy the secret value
# EXPO_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX
# EXPO_PUBLIC_GA_API_SECRET=your-api-secret-here
EOF
    echo -e "  ${GREEN}✅ Created mobile/.env${NC}"
fi

echo ""
echo -e "${GREEN}✅ Environment setup complete!${NC}"
echo ""
echo "Next steps:"
echo "1. Edit backend/.env and update SUPABASE_PUBLISHABLE_KEY"
echo "2. Edit mobile/.env if you need to change the API base URL"
echo "3. (Optional) Add Google Analytics credentials to mobile/.env:"
echo "   - EXPO_PUBLIC_GA_MEASUREMENT_ID"
echo "   - EXPO_PUBLIC_GA_API_SECRET"
echo "4. Start the backend: cd backend && npm run dev"
echo "5. Start the mobile app: cd mobile && npm run start"
echo ""
echo "To get your Supabase publishable key:"
echo "  Visit: https://supabase.com/dashboard/project/fedybgcmtavarynpawsn/settings/api"
echo "  Copy the Project URL and Publishable key"
echo ""
echo "To get your Google Analytics credentials:"
echo "  Visit: https://analytics.google.com/"
echo "  Go to Admin > Data Streams > Your App Stream"
echo "  Copy the Measurement ID and create an API Secret"