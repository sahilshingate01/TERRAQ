# TERRAQ — Run & Conquer

> Gamified GPS Running and Territory Conquest Platform built with Expo, React Native, and TypeScript.

---

## Overview

**TERRAQ (Run & Conquer)** transforms outdoor running into a strategic, location-aware territory conquest experience. Runners record real GPS activities (or test via the built-in route simulator), pass multi-stage anti-cheat validation, claim neutral geographic hex sectors, fortify controlled turf through repeated runs, siege rival territories, climb location-based leaderboards, and join community competitions.

---

## Key Features

- **Interactive Territory Map (`Conquer` Tab)**: Real Web Mercator projection with OpenStreetMap street tiles, vector grid overlay, color-coded faction hexes, fortification strength indicators, live GPS runner puck, route polyline, pan/zoom controls, and tap-to-inspect sector modal.
- **GPS Activity Tracking & Route Simulator**: High-accuracy `expo-location` foreground tracking with live elapsed time, distance, average pace, speed alerts, pause/resume/finish controls, plus built-in simulator presets (`CONQUEST_LOOP`, `VEHICLE_CHEAT`) for indoor verification.
- **Anti-Cheat Validation Engine**: Audits every run before updating territory ownership — checking minimum qualifying distance/duration, human running speed ceiling (`<= 22 km/h`), trajectory continuity & teleportation jump guard, hardware mock-location detection, GPS horizontal accuracy, and activity integrity digest.
- **Territory Claiming, Fortification & Conquest**:
  - **Claim**: Cover at least `160m` inside or around a neutral sector to establish ownership (closed loops award a `+25%` bonus).
  - **Fortify**: Re-run inside owned territories to restore Shield HP up to `100` and upgrade from **Tier 1 Outpost** up to **Tier 5 Sovereign Keep**.
  - **Conquer**: Deal siege damage to rival territories; reducing defense HP to `0` flips ownership.
  - **Decay**: Unvisited territories gradually lose defense over time to keep competition active.
- **Territory Explorer (`Territories` Tab)**: Search and filter sectors by `All`, `Owned`, `Neutral`, `Rival`, and `Weakened` sorted by real-time distance.
- **Location-Based Leaderboards & Community Events (`Compete` Tab)**: Rank against nearby (`5km`), district, or global runners across Sectors, Area (`km²`), Distance, or Conquest Score; inspect Faction Turf Control; join or create custom community challenges.
- **Running History & Split Replay (`History` Tab + `/run/[id]`)**: Filter verified vs flagged runs, inspect weekly mileage bar charts, and drill into individual runs for route replay, 250m split paces, and full anti-cheat audit logs.
- **Runner Registration & Profiles (`Auth` + `Profile` Tab)**: Local account registration/sign-in with SHA-256 password hashing, faction allegiance (`Verdant Vanguard`, `Cobalt Striders`, `Crimson Raiders`, `Solaris Syndicate`), XP rank progression, unlocked badges, and unit/GPS settings.

---

## Project Architecture

```text
TERRAQ/
├── src/
│   ├── app/
│   │   ├── (tabs)/
│   │   │   ├── _layout.tsx        # 5-tab navigation (Conquer, Territories, Compete, History, Profile)
│   │   │   ├── index.tsx          # Interactive map, live Run HUD, and conquest feed
│   │   │   ├── explore.tsx        # Filterable Territory Sector Explorer
│   │   │   ├── compete.tsx        # Location leaderboards, faction war, & community events
│   │   │   ├── analytics.tsx      # Running history, telemetry chart, & activity filters
│   │   │   └── profile.tsx        # Runner dossier, XP rank, badges, & GPS preferences
│   │   ├── run/[id].tsx           # Run detail replay, 250m splits, & anti-cheat audit
│   │   ├── auth.tsx               # Runner registration & login screen
│   │   └── _layout.tsx            # Root Stack + GameProvider
│   ├── components/                # Map, modals, HUD, charts, faction selector, & UI primitives
│   ├── constants/                 # Colors, Layout tokens, and Faction/Rank definitions
│   ├── context/                   # GameContext (auth, live GPS runs, conquest, persistence)
│   ├── data/                      # Seeded world grid, sample runs, and challenges
│   ├── engine/                    # Pure antiCheat, conquestEngine, and leaderboard logic
│   ├── services/                  # expo-location tracker and AsyncStorage persistence
│   ├── types/                     # Domain TypeScript models
│   └── utils/                     # Geo math, Mercator projection, splits, & route simulator
├── tests/                         # Node test suite for geo, anti-cheat, conquest, splits, & rankings
├── app.json                       # Expo config & Android/iOS location permissions
├── eas.json                       # EAS APK build profiles
└── package.json
```

---

## Verification & Testing

```bash
# TypeScript strict check
npm run typecheck

# Run unit tests (geo math, anti-cheat, conquest mechanics, leaderboards, splits)
npm test

# Export static bundle check
npx expo export --dump-sourcemap --no-minify
```

---

## Building the Android APK

1. Generate native Android project & build locally with Gradle:
   ```bash
   npx expo prebuild --platform android --clean
   cd android && ./gradlew assembleRelease
   ```
   Output APK: `android/app/build/outputs/apk/release/app-release.apk` (also copied to `builds/terraq-run-conquer.apk`).

2. Or build via EAS Cloud:
   ```bash
   eas build --platform android --profile preview
   ```
