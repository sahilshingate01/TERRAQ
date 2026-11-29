# TERRAQ — Run & Conquer: Guided AI Development & UI Engineering Chat History

> **Document Purpose**: A detailed, turn-by-turn engineering dialogue reconstructing how the **TERRAQ (Run & Conquer)** platform was guided from initial problem statement to UI design, core engines, tests, 65+ atomic git commits, and a signed Android `.apk` build. Every file path, symbol name, validation threshold, commit hash, test count, and build artifact listed below reflects the actual implemented repository.

---

## Turn 1 — Problem Statement & Core Architecture

### User
> Let's build **Run & Conquer: GPS-Based Running and Territory Conquest Platform** on top of this Expo / React Native TypeScript workspace (`TERRAQ`).
>
> Here is what the platform needs:
> - Users record outdoor runs using GPS (plus an indoor/emulator simulator so anyone can test without walking outside).
> - Claim geographic territories by completing qualifying routes, strengthen owned territories through repeated runs, and siege/conquer rival territories.
> - An interactive map displaying territories, faction colors, defense strength, and ownership.
> - User registration, login, and runner profiles with XP, ranks, and badges.
> - Running history with pace/split telemetry.
> - Location-based leaderboards and community competitions.
> - Anti-cheat activity validation before updating territory ownership to block vehicle rides, GPS teleports, and mocked coordinates.
>
> Plan the whole architecture cleanly and start with the dependencies, domain models, factions, and geo-math engine.

### AI Assistant — Engineering & UI Work Done
- **Installed Native & Utility Dependencies** (`c7964ab`): Added `expo-location` (`~58.0.23`), `react-native-svg` (`15.16.1`), `@react-native-async-storage/async-storage` (`3.1.1`), `expo-haptics` (`~58.0.8`), and `expo-crypto` (`~58.0.9`).
- **Defined Core Domain Models** (`src/types/domain.ts`, `02a7f1b`): Designed strict TypeScript interfaces for `FactionId`, `GeoPoint`, `ValidationResult`, `ValidationCheck`, `TerritoryImpact`, `RunActivity`, `Territory`, `TerritoryCaptureEvent`, `RunnerProfile`, `Competition`, `LeaderboardEntry`, and `AppPreferences`.
- **Configured Factions & Progression** (`src/constants/Factions.ts`, `0ce401f`): Created four distinct factions (`emerald` / Verdant Vanguard, `cobalt` / Cobalt Striders, `crimson` / Crimson Raiders, `amber` / Solaris Syndicate), 7 runner ranks from `Trail Scout` (Level 1) to `Apex Conqueror` (Level 7) via `computeRankFromXp`, and 5 territory fortification tiers (`Outpost` to `Sovereign Keep`) via `getTierLabel`.
- **Implemented Geo-Math & Web Mercator Engine** (`src/utils/geo.ts`, `a11adf4`):
  - `haversineDistanceMeters` and `computePathDistanceMeters` for WGS84 surface distance.
  - `createHexPolygon` and `computePolygonAreaSqKm` for 240m-radius hexagonal territory sectors.
  - `isPointInPolygon` (ray-casting) for route intersection and map tap hit-testing.
  - `projectToMercator` and `unprojectFromMercator` for interactive slippy-tile + SVG vector map rendering.
  - `formatDistance`, `formatDuration`, and `formatPace` supporting both `km` and `mi`.

---

## Turn 2 — Anti-Cheat Validation & Territory Conquest Mechanics

### User
> Before building any screens, I want rock-solid game rules and anti-fraud checks. If someone drives a car, teleports their GPS, or turns on a mock-location app, the run must NOT claim or conquer any territories. Also make sure territories can be claimed, fortified up to 100 HP, conquered when HP hits 0, and slowly decay if abandoned.

### AI Assistant — Engineering Work Done
- **Built Anti-Cheat Activity Validator** (`src/engine/antiCheat.ts`, `402e4d7`):
  - Implemented `validateRunActivity` using `DEFAULT_ANTI_CHEAT_THRESHOLDS`:
    - `minDistanceMeters`: `200` m minimum qualifying distance.
    - `minDurationSec`: `30` s minimum duration.
    - `maxSustainedSpeedKmh`: `22` km/h human running ceiling (flags/rejects bike/vehicle runs).
    - `maxSpikeSpeedKmh`: `28` km/h spike threshold and `maxTeleportJumpSpeedKmh`: `45` km/h teleportation jump detector.
    - `maxAllowedAccuracyMeters`: `65` m horizontal GPS accuracy check.
    - Hardware `mocked` flag guard and monotonic timestamp verification.
  - Added `computeActivityDigest` producing deterministic `trq_<hex>_<count>` integrity hashes and a `0–100` `trustScore` classifying runs as `VERIFIED`, `FLAGGED`, or `REJECTED`.
- **Built Territory Conquest Engine** (`src/engine/conquestEngine.ts`, `15a3386`):
  - `computeCoverageInTerritory` measures verified distance inside a hex polygon or within `220` m of its center.
  - `hasLoopClosureBonus` grants a `+25%` capture/siege power multiplier for closed loops (`>= 350` m total with start/end gap within `max(90m, 22% of distance)`).
  - `applyRunToTerritories` enforces that **only `VERIFIED` runs** mutate ownership:
    - **Neutral Sector (`CLAIMED`)**: Awards `120` XP (`+40` loop bonus) and initializes strength (`40–100` HP).
    - **Owned Sector (`FORTIFIED`)**: Restores `+12` to `+40` Shield HP up to `100` and upgrades Tier `1–5`.
    - **Rival Sector (`DAMAGED` / `CONQUERED`)**: Applies siege damage reduced by `(tier - 1) * 4` armor; dropping strength `<= 0` flips ownership to the challenger and logs a `TerritoryCaptureEvent`.
  - `generateTerritoryGridAround` dynamically generates a 9-hex honeycomb cluster around any GPS coordinate so runners anywhere can play immediately.
  - `applyTerritoryDecay` reduces neglected sector strength by `5` HP per inactive day down to a floor of `15` HP.

---

## Turn 3 — GPS Tracking, Seeded World, Persistence & Auth

### User
> Great. Now connect real `expo-location` GPS tracking plus an indoor simulator so I can test Claim Loops and Anti-Cheat rejections on a phone or emulator without going outside first. Also add local user registration, login, and persistent AsyncStorage state.

### AI Assistant — Engineering & State Work Done
- **GPS Tracker & Route Simulator** (`src/services/gpsTracker.ts`, `230f956`; later refined in `src/utils/runSimulation.ts`, `76e39ad`):
  - Implemented `requestGpsPermission`, `getCurrentGpsFix`, and `startGpsWatcher` (`BestForNavigation` / `Balanced` polling every `2000` ms or `5` m).
  - Built `generateSimulatedRunPoints` with three presets: `CONQUEST_LOOP`, `FORTIFY_PATROL`, and `VEHICLE_CHEAT` (high speed + 1,400m GPS teleport jump at waypoint 12).
  - Built `summarizeRunTelemetry` for live distance, duration, pace, current speed, and max speed.
- **Seeded World & Persistent Storage** (`src/data/seedData.ts`, `6bd688c`; `src/services/storage.ts`, `de0176d`):
  - Seeded a demo runner (`Alex Mercer`, `@strider_one`), 9 local hex sectors (`Emerald Crest`, `Northgate Loop`, `Riverfront Commons`, etc.), 2 historical verified runs, and 3 timed community competitions (`Weekend Sector Blitz`, `10K Border Patrol`, `Four-Corner Explorer`).
  - Added AsyncStorage persistence helpers (`loadPersistedWorld`, `saveAccounts`, `saveActiveUserId`, `saveTerritories`, `saveRuns`, `saveCompetitions`, `savePreferences`, `clearAllWorldData`).
- **Location Leaderboard Engine** (`src/engine/leaderboard.ts`, `ecad7c5`):
  - Implemented `buildLeaderboard` filtering across `NEARBY` (`<= 5 km`), `DISTRICT`, and `GLOBAL` scopes and sorting by `TERRITORIES`, `AREA`, `DISTANCE`, or `SCORE`.
  - Implemented `updateCompetitionsAfterRun` to auto-credit verified run distance, conquests, and sector exploration toward active challenges.
- **Password Hashing & Global State** (`src/utils/auth.ts`, `525df27` & `e395ad5`; `src/context/GameContext.tsx`, `6357016` & `61f7dd5`):
  - Added SHA-256 salted password hashing (`hashPassword`), email validation (`isValidEmail`), and handle sanitization (`normalizeUsername`).
  - Created `GameProvider` & `useGame` coordinating auth, GPS watchers, simulator timers, run completion summaries, XP/level-ups, badge unlocks, competition management, and haptic feedback.

---

## Turn 4 — Interactive Territory Map & Live Run HUD UI

### User
> Now build the main map UI! Keep the dark/light teal-and-slate TERRAQ aesthetic, and make sure the map works reliably on Android without needing a Google Maps API key. I want to see OpenStreetMap streets with colorful faction hexes on top, pan/zoom controls, live GPS breadcrumb lines, a modal when tapping a hex, a live Run HUD, and a post-run Anti-Cheat & Conquest report modal.

### AI Assistant — UI Work Done
- **Interactive Mercator Territory Map** (`src/components/TerritoryMap.tsx`, `57941b6`):
  - Engineered a custom pan/zoom Mercator viewport (`PanResponder`) combining OpenStreetMap slippy tiles (`tile.openstreetmap.org/{z}/{x}/{y}.png`, toggleable layer button) with an offline-safe `react-native-svg` tactical grid.
  - Rendered each hex `Territory` polygon shaded by `FACTIONS[t.ownerFaction].lightColor` and stroked by faction color (or yellow/orange highlight when selected/targeted), centered strength pill (`HP` or `OPEN`), sector name label, white-haloed GPS route `<Polyline>`, and pulsing runner location marker.
  - Added floating map controls: Zoom In (`+`), Zoom Out (`-`), GPS Recenter, and Map Tile Layer toggle, plus tap hit-testing to open the territory inspector.
- **Territory Inspector Bottom Sheet** (`src/components/TerritoryInspectorModal.tsx`, `2e5ec21`):
  - Slide-up modal displaying ownership status (`NEUTRAL` / `CONTROLLED` / `RIVAL TURF`), distance from runner, faction & Tier label, Shield HP progress bar, minimum qualifying route (`160 m`), capture count, defender armor, recent Territory Ledger events, and a `Run to Claim Sector` / `Run to Fortify Sector` / `Launch Siege Run` action button.
- **Live Run HUD Panel** (`src/components/RunHudPanel.tsx`, `df49d23`):
  - Idle mode: displays targeted sector badge, `Start Live GPS Run` CTA, and the **Indoor / Emulator Route Simulator** (`Claim / Raid Loop` and `Test Anti-Cheat`).
  - Active recording mode: displays live `VALID PACE` vs `SPEED ALERT` badge, 4-column telemetry grid (Elapsed, Distance, Avg Pace, km/h), and `Pause` / `Resume` / `Finish & Claim` / `Drop` controls.
- **Post-Run Anti-Cheat & Conquest Report Modal** (`src/components/RunResultModal.tsx`, `f967565`):
  - Displays overall validation badge (`VERIFIED` / `FLAGGED` / `REJECTED`), Trust Score (`0–100`), distance/duration/pace summary, XP earned & level-up/badge banner, territory impact cards (`CLAIMED`, `FORTIFIED`, `CONQUERED`, `DAMAGED`), and the full item-by-item Anti-Cheat Audit checklist.

---

## Turn 5 — Navigation Overhaul & All Five Platform Tabs

### User
> Replace the old sensor-telemetry template screens with the full Run & Conquer experience:
> 1. **Conquer** (Map + Live Run HUD + Conquest Feed + Fair-Play Rules)
> 2. **Territories** (Search & Filter sectors)
> 3. **Compete** (Location Leaderboards + Faction Turf Control + Community Events + Create Challenge)
> 4. **History** (Running History + Distance Chart + Run Replay Detail with 250m splits)
> 5. **Profile** (Runner Dossier, XP Bar, Badges, Faction Editor, Preferences) + an **Auth** screen for registration and sign-in.

### AI Assistant — UI & Navigation Work Done
- **Navigation & Auth**:
  - Updated `src/app/_layout.tsx` (`e7affb1`) to wrap the app in `<GameProvider>` and register `(tabs)`, `auth`, and `run/[id]` routes.
  - Updated `src/app/(tabs)/_layout.tsx` (`1d7543f`) with 5 tabs: `Conquer` (`map`), `Territories` (`shield`), `Compete` (`trophy`), `History` (`pulse`), and `Profile` (`person`).
  - Built `src/app/auth.tsx` (`b742b7d`) with `Create Runner` / `Sign In` toggle, handle/display name/email/district/password inputs, `FactionSelector` (`bbe3fde`), error feedback, and one-tap Demo Runner login.
- **Conquer Home Tab** (`src/app/(tabs)/index.tsx`, `b4c8b95` & `6a135a9`):
  - Added top Runner Status Strip with faction dot, level/rank, XP, and `GPS Sync` button (acquires real GPS fix and offers to generate 9 local sectors around the user's coordinates).
  - Embedded `TerritoryMap`, 3-card territory summary (`Held Sectors`, `Area (km²)`, `Open Turf`), `RunHudPanel`, `FairPlayModal` trigger (`c928189`), and `ConquestFeed` (`8c4955f`).
- **Territories Explorer Tab** (`src/app/(tabs)/explore.tsx`, `63d9b6e`):
  - Search bar across sector name, district, and owner; filter pills (`All`, `Owned`, `Neutral`, `Rival`, `Weakened`) sorted by proximity; `ProgressBar` (`ee5ad7b`) for HP; tapping a sector opens `TerritoryInspectorModal` with instant targeting.
- **Compete Tab** (`src/app/(tabs)/compete.tsx`, `4cdf40a` & `c2a6312`):
  - Added `FactionWarCard` (`b2f3230`) showing live proportional sector control across all 4 factions.
  - Built `Location Leaderboards` segmented view with Scope pills (`Nearby (5km)`, `District`, `Global`) and Metric pills (`Sectors`, `Area`, `Distance`, `Score`).
  - Built `Community Events` segmented view with progress bars, contender rankings, `Join Challenge` / `Leave Competition`, and `CreateChallengeModal` (`03c86fc`) to launch new district events.
- **History Tab & Run Detail Replay** (`src/app/(tabs)/analytics.tsx`, `852f68f`; `src/app/run/[id].tsx`, `f0af7ab` & `4cd2b91`):
  - Replaced old environmental charts with `StatTile` (`8d349e2`) verified distance & pace KPIs, `PaceChart` (`a666ce3`) recent-run bar chart, verification filters (`ALL`, `VERIFIED`, `CONQUESTS`, `FLAGGED`), and clickable activity cards.
  - Built `/run/[id]` detail screen showing interactive GPS polyline replay on `TerritoryMap`, elevation & calorie telemetry, 250m interval `SplitBreakdownCard` (`src/utils/splits.ts`, `871d4f1`; `src/components/SplitBreakdownCard.tsx`, `d5c30bd`), territory impacts, integrity hash, and full anti-cheat audit.
- **Runner Profile Tab** (`src/app/(tabs)/profile.tsx`, `909fe12`):
  - Built Runner Dossier card with faction avatar, level/rank badges, XP progress bar, 4-column career stats, inline profile/faction editor, unlocked badges list, switches for `km/mi`, `High-Accuracy GPS`, `Tactical Grid Overlay`, and `Haptic Conquest Alerts`, plus account switch, grid reset, and sign-out actions.

---

## Turn 6 — GPX Export, Unit Tests, CI, 65 Commits & Android APK Build

### User
> Add unit tests for all core mechanics, configure Android permissions and EAS/Gradle build profiles, make more than 50 clean commits, verify TypeScript and Expo export, and compile the `.apk` file so I can install and test-run it on my Android phone.

### AI Assistant — Testing, Commits & APK Build Work Done
- **GPX Export & Pure Refactoring**:
  - Added `serializeRunToGpx` (`src/utils/exportRun.ts`, `743042a`) for GPX 1.1 XML activity serialization.
  - Extracted pure simulation utilities (`src/utils/runSimulation.ts`, `76e39ad`) and lazy-loaded `expo-crypto` (`src/utils/auth.ts`, `e395ad5`) so all business logic executes natively in Node without native runtime mocks.
- **Automated Test Suite** (`tests/*.test.ts`, `17/17` passing):
  - `tests/setup.mjs` (`df5997e`): ESM `@/` alias resolution hook for Node's native test runner.
  - `tests/geo.test.ts` (`bf39716`): 4 tests for Haversine distance, hex polygons, Mercator round-trip, and formatters.
  - `tests/antiCheat.test.ts` (`b66d68c`): 4 tests verifying human loops and rejecting vehicle speed/teleports, mocked GPS, and short distances.
  - `tests/conquest.test.ts` (`6f2c6ba`): 4 tests for claiming, fortification, rival conquest, rejected-run protection, and decay.
  - `tests/leaderboard.test.ts` (`caff98a`): 2 tests for scope filtering and competition progress updates.
  - `tests/splits.test.ts` (`43814c8`): 1 test for 250m split generation and telemetry summary.
  - `tests/auth.test.ts` (`796a3f8` & `0d8653b`): 2 tests for email/username validation and GPX XML export.
- **Configuration, CI & Documentation**:
  - Configured Android `ACCESS_COARSE_LOCATION` / `ACCESS_FINE_LOCATION` and iOS location usage descriptions in `app.json` (`9f3b1e3`), added `eas.json` APK profiles (`a110ada`), enabled `@types/node` and `test`/`typecheck` scripts (`87f7b2c`), updated `.github/workflows/ci.yml` (`ef764a9`), updated `.gitignore` (`5acfd53`), and rewrote `README.md` (`7ac208c`).
  - Reached **65 atomic commits** on `main` (`HEAD` at `7feca00`).
- **Verification & Android Release APK**:
  - `npm test`: **17/17 tests passed**.
  - `npm run typecheck`: `tsc --noEmit` exited with `0` errors.
  - `npx expo export --dump-sourcemap --no-minify`: cleanly bundled iOS, Android, and 14 static Web routes.
  - Installed `openjdk@17` and Android SDK (`platform-tools`, `platforms;android-35`, `platforms;android-36`, `build-tools;35.0.0`, `build-tools;36.0.0`), ran `npx expo prebuild --platform android --clean --no-install`, and compiled `./gradlew assembleRelease --no-daemon` (`BUILD SUCCESSFUL`, 679 tasks executed).
  - Verified APK signature (`apksigner verify --verbose`: APK Signature Scheme v2 `true`, package `com.terraq.app`, `minSdkVersion 24`, `targetSdkVersion 36`), copied the `100M` binary to `builds/terraq-run-conquer.apk`, and revealed it in Finder for phone installation and testing.
