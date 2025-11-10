#!/bin/bash

# SmartNotes Mobile - Automated Setup Script
# This script will set up the React Native native projects

set -e  # Exit on error

echo "🚀 SmartNotes Mobile - Automated Setup"
echo "======================================"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Get current directory
CURRENT_DIR=$(pwd)
PARENT_DIR=$(dirname "$CURRENT_DIR")

echo "📁 Current directory: $CURRENT_DIR"
echo ""

# Check if we're in the right directory
if [[ ! -f "package.json" ]]; then
    echo -e "${RED}❌ Error: package.json not found${NC}"
    echo "Please run this script from the SmartNotesMobile directory"
    exit 1
fi

echo "✅ package.json found"
echo ""

# Ask user which setup they want
echo "Choose setup option:"
echo "1) Expo (Quick & Easy - Recommended)"
echo "2) React Native CLI (Full Native)"
echo ""
read -p "Enter choice (1 or 2): " choice

if [[ "$choice" == "1" ]]; then
    echo ""
    echo "🎯 Setting up with Expo..."
    echo ""

    # Check if expo-cli is installed
    if ! command -v expo &> /dev/null; then
        echo "📦 Installing Expo CLI globally..."
        npm install -g expo-cli
    else
        echo "✅ Expo CLI already installed"
    fi

    echo ""
    echo "📝 Creating Expo configuration..."

    # Create app.json for Expo
    cat > app.json << 'EOF'
{
  "expo": {
    "name": "SmartNotes",
    "slug": "smartnotes-mobile",
    "version": "1.0.0",
    "orientation": "portrait",
    "icon": "./assets/icon.png",
    "userInterfaceStyle": "automatic",
    "splash": {
      "image": "./assets/splash.png",
      "resizeMode": "contain",
      "backgroundColor": "#3B82F6"
    },
    "ios": {
      "supportsTablet": true,
      "bundleIdentifier": "com.smartnotes.mobile"
    },
    "android": {
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-icon.png",
        "backgroundColor": "#3B82F6"
      },
      "package": "com.smartnotes.mobile"
    },
    "web": {
      "favicon": "./assets/favicon.png"
    }
  }
}
EOF

    echo "✅ Expo configuration created"

    # Install Expo SDK packages
    echo ""
    echo "📦 Installing Expo SDK packages..."
    npx expo install expo-sqlite expo-file-system expo-sharing expo-status-bar

    echo ""
    echo -e "${GREEN}✅ Expo setup complete!${NC}"
    echo ""
    echo "🎉 Next steps:"
    echo "1. Install Expo Go app on your phone"
    echo "2. Run: npx expo start"
    echo "3. Scan the QR code with Expo Go"
    echo ""

elif [[ "$choice" == "2" ]]; then
    echo ""
    echo "🔧 Setting up Full React Native..."
    echo ""

    # Create a new RN project in a temp location
    TEMP_PROJECT="$PARENT_DIR/SmartNotesTemp"

    if [[ -d "$TEMP_PROJECT" ]]; then
        echo "🗑️  Removing old temp project..."
        rm -rf "$TEMP_PROJECT"
    fi

    echo "📦 Creating new React Native project..."
    cd "$PARENT_DIR"
    npx @react-native-community/cli init SmartNotesTemp --template react-native-template-typescript --skip-install

    echo ""
    echo "📁 Copying iOS and Android folders..."
    cp -r "$TEMP_PROJECT/ios" "$CURRENT_DIR/"
    cp -r "$TEMP_PROJECT/android" "$CURRENT_DIR/"

    echo "🗑️  Cleaning up temp project..."
    rm -rf "$TEMP_PROJECT"

    cd "$CURRENT_DIR"

    echo ""
    echo "📦 Installing dependencies..."
    npm install

    # iOS setup
    if [[ "$OSTYPE" == "darwin"* ]]; then
        echo ""
        echo "🍎 Setting up iOS..."
        cd ios
        pod install
        cd ..
        echo "✅ iOS setup complete"
    else
        echo ""
        echo -e "${YELLOW}⚠️  iOS setup skipped (macOS required)${NC}"
    fi

    echo ""
    echo -e "${GREEN}✅ React Native CLI setup complete!${NC}"
    echo ""
    echo "🎉 Next steps:"
    echo "For iOS: npm run ios"
    echo "For Android: npm run android"
    echo ""

else
    echo -e "${RED}❌ Invalid choice${NC}"
    exit 1
fi

echo ""
echo "📖 Check SETUP_GUIDE.md for more details"
echo "📖 Check QUICKSTART.md for usage instructions"
echo ""
echo -e "${GREEN}🎉 Setup complete! Happy coding!${NC}"
