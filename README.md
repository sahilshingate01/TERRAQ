# TERRAQ Mobile

> Intelligent terrain, telemetry, and operations mobile application built with Expo and React Native.

---

## Overview

TERRAQ is a high-performance cross-platform mobile application designed for field intelligence, station telemetry monitoring, environmental sensory analysis, and operational device management.

Built on the latest **Expo SDK 58** and **Expo Router**, TERRAQ provides native mobile experiences across iOS, Android, and Web with file-based routing, type-safe navigation, and automatic light/dark theme adaptation.

---

## Features

- **Real-Time Operational Dashboard**: High-level health metrics, operational reliability indicators, gateway telemetry counters, and recent activity streams.
- **System & Station Explorer**: Real-time search and filter controls across sensory nodes, hydrology monitors, meteorology stations, and satellite relays.
- **Telemetry & Environmental Analytics**: Aggregated multi-timeframe analytics charts for soil saturation, atmospheric pressure, solar harvest, and strata density.
- **Settings & Terminal Configuration**: Toggle background auto-sync, push alerts, low-bandwidth transmission modes, and theme preferences.
- **Adaptive Theme Engine**: Dynamic light and dark mode support grounded in a sleek teal/emerald and deep slate palette.
- **Cross-Platform Native Experience**: Fluid animations and safe-area aware layouts on iOS, Android, and Web.

---

## Tech Stack

- **Framework**: [Expo SDK 58](https://expo.dev)
- **Runtime**: [React Native 0.88](https://reactnative.dev)
- **Language**: [TypeScript](https://www.typescriptlang.org) (Strict mode)
- **Navigation**: [Expo Router](https://docs.expo.dev/router/introduction/) (File-based routing)
- **Icons**: [@expo/vector-icons](https://icons.expo.fyi/) (Ionicons)
- **CI / Quality**: GitHub Actions, TypeScript compiler (`tsc`), Expo static export validation

---

## Project Structure

```
TERRAQ/
├── .github/
│   └── workflows/
│       └── ci.yml               # GitHub Actions CI workflow
├── assets/
│   ├── images/                  # App icon, splash screen, and logos
│   └── expo.icon/               # Modern iOS application icon asset
├── src/
│   ├── app/                     # Expo Router navigation tree
│   │   ├── (tabs)/              # Bottom tab screens
│   │   │   ├── _layout.tsx      # Tab bar configuration & styling
│   │   │   ├── index.tsx        # Dashboard (Home)
│   │   │   ├── explore.tsx      # System & Station Explorer
│   │   │   ├── analytics.tsx    # Telemetry Analytics & Charts
│   │   │   └── profile.tsx      # Settings & System Configuration
│   │   ├── _layout.tsx          # Root layout with ThemeProvider & fonts
│   │   └── +not-found.tsx       # 404 fallback route
│   ├── components/              # Reusable UI component library
│   │   ├── Badge.tsx            # Status pills and variant tags
│   │   ├── Button.tsx           # Interactive touchable buttons
│   │   ├── Card.tsx             # Theme-aware elevated container
│   │   ├── ExternalLink.tsx     # Safe browser link opener
│   │   ├── ThemedText.tsx       # Typography presets with dynamic color
│   │   └── ThemedView.tsx       # Background surface wrapper
│   ├── constants/               # Design tokens & color palettes
│   │   ├── Colors.ts            # Light and dark color schemes
│   │   └── Layout.ts            # Spacing, typography, and radius tokens
│   ├── hooks/                   # Custom application hooks
│   │   ├── useColorScheme.ts    # System appearance detection
│   │   └── useThemeColor.ts     # Theme-aware color resolver
│   └── types/                   # Ambient TypeScript declarations
│       └── env.d.ts
├── app.json                     # Expo application configuration
├── package.json                 # Project dependencies & scripts
├── tsconfig.json                # TypeScript compiler configuration
└── .gitignore                   # Ignored files and patterns
```

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org) (v20+ recommended)
- [npm](https://www.npmjs.com) or [bun](https://bun.sh)
- [Expo Go](https://expo.dev/go) app on your mobile device (optional, for physical device preview)
- Xcode (for iOS simulator, macOS only) or Android Studio (for Android emulator)

### Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/sahilshingate01/TERRAQ.git
   cd TERRAQ
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

### Running the App

Start the Expo development server:

```bash
npm start
```

From the interactive terminal prompt, you can press:
- `i` to launch in the iOS Simulator.
- `a` to launch in the Android Emulator.
- `w` to open in the Web browser.
- Scan the displayed QR code with the Expo Go app on your physical iOS or Android device.

---

## Scripts

| Script | Command | Purpose |
| :--- | :--- | :--- |
| `start` | `expo start` | Starts the Metro bundler dev server |
| `android` | `expo start --android` | Boots Metro and targets connected Android devices/emulators |
| `ios` | `expo start --ios` | Boots Metro and launches the iOS simulator |
| `web` | `expo start --web` | Bundles and runs the application in the web browser |
| `lint` | `expo lint` | Runs the project linter |
| `typecheck` | `npx tsc --noEmit` | Validates TypeScript types across the entire project |

---

## Building for Production

To create production binaries for app store distribution, use [EAS Build](https://docs.expo.dev/build/introduction/):

```bash
# Install EAS CLI globally
npm install -g eas-cli

# Log in to your Expo account
eas login

# Configure project for build
eas build:configure

# Trigger an Android production build
eas build --platform android --profile production

# Trigger an iOS production build
eas build --platform ios --profile production
```

---

## License

This project is licensed under the MIT License.
