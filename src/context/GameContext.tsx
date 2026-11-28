import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { computeRankFromXp } from '@/constants/Factions';
import { createDemoRunner, createSeedWorld, DEFAULT_CENTER, DEFAULT_PREFERENCES } from '@/data/seedData';
import { validateRunActivity } from '@/engine/antiCheat';
import { applyRunToTerritories, applyTerritoryDecay, generateTerritoryGridAround } from '@/engine/conquestEngine';
import { updateCompetitionsAfterRun } from '@/engine/leaderboard';
import {
  generateSimulatedRunPoints,
  getCurrentGpsFix,
  requestGpsPermission,
  SimulatedRoutePreset,
  startGpsWatcher,
  summarizeRunTelemetry,
} from '@/services/gpsTracker';
import {
  clearAllWorldData,
  loadPersistedWorld,
  saveAccounts,
  saveActiveUserId,
  saveCompetitions,
  savePreferences,
  saveRuns,
  saveTerritories,
} from '@/services/storage';
import {
  AppPreferences,
  Competition,
  FactionId,
  GeoPoint,
  RunActivity,
  RunnerProfile,
  Territory,
  TerritoryImpact,
} from '@/types/domain';
import { hashPassword, isValidEmail, normalizeUsername } from '@/utils/auth';
import { computeElevationGain, computePathDistanceMeters } from '@/utils/geo';

export interface ActiveRunState {
  isRecording: boolean;
  isPaused: boolean;
  isSimulated: boolean;
  simulatedPreset?: SimulatedRoutePreset;
  targetTerritoryId: string | null;
  startedAt: number | null;
  points: GeoPoint[];
  elapsedSec: number;
}

export interface CompletedRunSummary {
  run: RunActivity;
  impacts: TerritoryImpact[];
  totalXpEarned: number;
  leveledUp: boolean;
  newLevel: number;
  newBadges: string[];
}

interface RegisterInput {
  username: string;
  displayName: string;
  email: string;
  password: string;
  faction: FactionId;
  homeDistrict: string;
}

interface GameContextValue {
  isHydrated: boolean;
  currentUser: RunnerProfile | null;
  accounts: RunnerProfile[];
  territories: Territory[];
  runs: RunActivity[];
  competitions: Competition[];
  preferences: AppPreferences;
  currentLocation: { latitude: number; longitude: number };
  gpsStatus: 'unknown' | 'granted' | 'denied';
  activeRun: ActiveRunState;
  lastCompletedRun: CompletedRunSummary | null;
  clearLastCompletedRun: () => void;
  refreshGpsLocation: () => Promise<{ latitude: number; longitude: number } | null>;
  regenerateGridAtLocation: (lat: number, lon: number, district?: string) => Promise<void>;
  registerRunner: (input: RegisterInput) => Promise<{ ok: boolean; error?: string }>;
  loginRunner: (identifier: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logoutRunner: () => Promise<void>;
  loginAsDemo: () => Promise<void>;
  updateRunnerProfile: (patch: Partial<Pick<RunnerProfile, 'displayName' | 'faction' | 'homeDistrict'>>) => Promise<void>;
  updatePreferences: (patch: Partial<AppPreferences>) => Promise<void>;
  startRun: (opts?: { targetTerritoryId?: string | null; simulatedPreset?: SimulatedRoutePreset }) => Promise<{ ok: boolean; error?: string }>;
  pauseRun: () => void;
  resumeRun: () => void;
  cancelRun: () => void;
  finishRun: (customTitle?: string) => Promise<CompletedRunSummary | null>;
  joinCompetition: (competitionId: string) => Promise<void>;
  leaveCompetition: (competitionId: string) => Promise<void>;
  createCompetition: (input: {
    title: string;
    description: string;
    category: Competition['category'];
    targetValue: number;
    unit: string;
  }) => Promise<void>;
  resetDemoWorld: () => Promise<void>;
}

const INITIAL_ACTIVE_RUN: ActiveRunState = {
  isRecording: false,
  isPaused: false,
  isSimulated: false,
  targetTerritoryId: null,
  startedAt: null,
  points: [],
  elapsedSec: 0,
};

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [isHydrated, setIsHydrated] = useState(false);
  const [accounts, setAccounts] = useState<RunnerProfile[]>([]);
  const [currentUser, setCurrentUser] = useState<RunnerProfile | null>(null);
  const [territories, setTerritories] = useState<Territory[]>([]);
  const [runs, setRuns] = useState<RunActivity[]>([]);
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [preferences, setPreferences] = useState<AppPreferences>(DEFAULT_PREFERENCES);
  const [currentLocation, setCurrentLocation] = useState(DEFAULT_CENTER);
  const [gpsStatus, setGpsStatus] = useState<'unknown' | 'granted' | 'denied'>('unknown');
  const [activeRun, setActiveRun] = useState<ActiveRunState>(INITIAL_ACTIVE_RUN);
  const [lastCompletedRun, setLastCompletedRun] = useState<CompletedRunSummary | null>(null);

  const gpsSubRef = useRef<Location.LocationSubscription | null>(null);
  const simTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const simQueueRef = useRef<GeoPoint[]>([]);
  const elapsedTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const activeRunRef = useRef(activeRun);
  activeRunRef.current = activeRun;

  const triggerHaptic = useCallback(
    (type: 'light' | 'success' | 'warning') => {
      if (!preferences.hapticFeedback || Platform.OS === 'web') return;
      if (type === 'light') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
      else if (type === 'success') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      else Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => undefined);
    },
    [preferences.hapticFeedback]
  );

  // Hydrate persisted world state
  useEffect(() => {
    let mounted = true;
    (async () => {
      const persisted = await loadPersistedWorld();
      const demo = createDemoRunner();

      let loadedAccounts = persisted.accounts;
      let activeUser: RunnerProfile | null = null;

      if (loadedAccounts.length === 0) {
        loadedAccounts = [demo];
        activeUser = demo;
        await saveAccounts(loadedAccounts);
        await saveActiveUserId(demo.id);
      } else if (persisted.activeUserId) {
        activeUser = loadedAccounts.find((a) => a.id === persisted.activeUserId) ?? null;
      }

      const seed = createSeedWorld(activeUser?.homeLocation ?? DEFAULT_CENTER, activeUser ?? demo);
      const loadedTerritories = applyTerritoryDecay(persisted.territories ?? seed.territories);
      const loadedRuns = persisted.runs ?? seed.runs;
      const loadedComps = persisted.competitions ?? seed.competitions;
      const loadedPrefs = persisted.preferences ?? DEFAULT_PREFERENCES;

      if (!persisted.territories) await saveTerritories(loadedTerritories);
      if (!persisted.runs) await saveRuns(loadedRuns);
      if (!persisted.competitions) await saveCompetitions(loadedComps);
      if (!persisted.preferences) await savePreferences(loadedPrefs);

      if (!mounted) return;
      setAccounts(loadedAccounts);
      setCurrentUser(activeUser);
      setTerritories(loadedTerritories);
      setRuns(loadedRuns);
      setCompetitions(loadedComps);
      setPreferences(loadedPrefs);
      if (activeUser) setCurrentLocation(activeUser.homeLocation);
      setIsHydrated(true);
    })();

    return () => {
      mounted = false;
    };
  }, []);

  // Stop watchers on unmount
  useEffect(() => {
    return () => {
      gpsSubRef.current?.remove();
      if (simTimerRef.current) clearInterval(simTimerRef.current);
      if (elapsedTimerRef.current) clearInterval(elapsedTimerRef.current);
    };
  }, []);

  const refreshGpsLocation = useCallback(async () => {
    const perm = await requestGpsPermission();
    setGpsStatus(perm.granted ? 'granted' : 'denied');
    if (!perm.granted) return null;
    const fix = await getCurrentGpsFix();
    if (fix) {
      const coords = { latitude: fix.latitude, longitude: fix.longitude };
      setCurrentLocation(coords);
      return coords;
    }
    return null;
  }, []);

  const regenerateGridAtLocation = useCallback(
    async (lat: number, lon: number, district?: string) => {
      const distName = district ?? currentUser?.homeDistrict ?? 'Local Grid';
      const freshGrid = generateTerritoryGridAround(lat, lon, distName);
      setCurrentLocation({ latitude: lat, longitude: lon });
      setTerritories(freshGrid);
      await saveTerritories(freshGrid);

      if (currentUser) {
        const updatedUser = { ...currentUser, homeLocation: { latitude: lat, longitude: lon } };
        setCurrentUser(updatedUser);
        const nextAccounts = accounts.map((a) => (a.id === updatedUser.id ? updatedUser : a));
        setAccounts(nextAccounts);
        await saveAccounts(nextAccounts);
      }
      triggerHaptic('light');
    },
    [accounts, currentUser, triggerHaptic]
  );

  const registerRunner = useCallback(
    async (input: RegisterInput): Promise<{ ok: boolean; error?: string }> => {
      const username = normalizeUsername(input.username);
      const displayName = input.displayName.trim();
      const email = input.email.trim().toLowerCase();

      if (username.length < 3) return { ok: false, error: 'Username must be at least 3 characters.' };
      if (displayName.length < 2) return { ok: false, error: 'Display name is required.' };
      if (!isValidEmail(email)) return { ok: false, error: 'Please enter a valid email address.' };
      if (input.password.length < 6) return { ok: false, error: 'Password must be at least 6 characters.' };

      const duplicate = accounts.find(
        (a) => a.username.toLowerCase() === username || a.email.toLowerCase() === email
      );
      if (duplicate) {
        return { ok: false, error: 'An account with that username or email already exists.' };
      }

      const passwordHash = await hashPassword(input.password);
      const newRunner: RunnerProfile = {
        id: `runner_${Date.now()}`,
        username,
        displayName,
        email,
        passwordHash,
        faction: input.faction,
        homeDistrict: input.homeDistrict.trim() || 'Local Grid',
        homeLocation: currentLocation,
        xp: 100,
        level: 1,
        rankTitle: 'Trail Scout',
        totalDistanceMeters: 0,
        totalRuns: 0,
        verifiedRuns: 0,
        conquestsWon: 0,
        territoriesFortified: 0,
        badges: ['Founding Runner'],
        joinedAt: Date.now(),
      };

      const nextAccounts = [...accounts, newRunner];
      setAccounts(nextAccounts);
      setCurrentUser(newRunner);
      await saveAccounts(nextAccounts);
      await saveActiveUserId(newRunner.id);
      triggerHaptic('success');
      return { ok: true };
    },
    [accounts, currentLocation, triggerHaptic]
  );

  const loginRunner = useCallback(
    async (identifier: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      const clean = identifier.trim().toLowerCase();
      const match = accounts.find(
        (a) => a.username.toLowerCase() === clean || a.email.toLowerCase() === clean
      );
      if (!match) return { ok: false, error: 'No runner account matches that username or email.' };

      const hashed = await hashPassword(password);
      const isDemoBypass = match.id === 'runner_demo_1' && password === 'terraq123';
      if (match.passwordHash !== hashed && !isDemoBypass) {
        return { ok: false, error: 'Incorrect password.' };
      }

      setCurrentUser(match);
      await saveActiveUserId(match.id);
      triggerHaptic('success');
      return { ok: true };
    },
    [accounts, triggerHaptic]
  );

  const logoutRunner = useCallback(async () => {
    setCurrentUser(null);
    await saveActiveUserId(null);
  }, []);

  const loginAsDemo = useCallback(async () => {
    let demo = accounts.find((a) => a.id === 'runner_demo_1');
    let nextAccounts = accounts;
    if (!demo) {
      demo = createDemoRunner();
      nextAccounts = [...accounts, demo];
      setAccounts(nextAccounts);
      await saveAccounts(nextAccounts);
    }
    setCurrentUser(demo);
    await saveActiveUserId(demo.id);
    triggerHaptic('success');
  }, [accounts, triggerHaptic]);

  const updateRunnerProfile = useCallback(
    async (patch: Partial<Pick<RunnerProfile, 'displayName' | 'faction' | 'homeDistrict'>>) => {
      if (!currentUser) return;
      const updated = { ...currentUser, ...patch };
      setCurrentUser(updated);
      const nextAccounts = accounts.map((a) => (a.id === updated.id ? updated : a));
      setAccounts(nextAccounts);
      await saveAccounts(nextAccounts);
    },
    [accounts, currentUser]
  );

  const updatePreferences = useCallback(
    async (patch: Partial<AppPreferences>) => {
      const next = { ...preferences, ...patch };
      setPreferences(next);
      await savePreferences(next);
    },
    [preferences]
  );

  const stopAllTimers = useCallback(() => {
    gpsSubRef.current?.remove();
    gpsSubRef.current = null;
    if (simTimerRef.current) {
      clearInterval(simTimerRef.current);
      simTimerRef.current = null;
    }
    if (elapsedTimerRef.current) {
      clearInterval(elapsedTimerRef.current);
      elapsedTimerRef.current = null;
    }
  }, []);

  const startRun = useCallback(
    async (opts?: {
      targetTerritoryId?: string | null;
      simulatedPreset?: SimulatedRoutePreset;
    }): Promise<{ ok: boolean; error?: string }> => {
      if (activeRunRef.current.isRecording) {
        return { ok: false, error: 'A run is already in progress.' };
      }

      stopAllTimers();
      const targetId = opts?.targetTerritoryId ?? territories[0]?.id ?? null;
      const targetTerritory = territories.find((t) => t.id === targetId) ?? territories[0];
      const now = Date.now();

      if (opts?.simulatedPreset && targetTerritory) {
        const simPoints = generateSimulatedRunPoints(
          targetTerritory,
          opts.simulatedPreset,
          now - 240000
        );
        const firstPoint = simPoints[0];
        simQueueRef.current = simPoints.slice(1);

        setActiveRun({
          isRecording: true,
          isPaused: false,
          isSimulated: true,
          simulatedPreset: opts.simulatedPreset,
          targetTerritoryId: targetTerritory.id,
          startedAt: now,
          points: [firstPoint],
          elapsedSec: 0,
        });
        setCurrentLocation({ latitude: firstPoint.latitude, longitude: firstPoint.longitude });

        elapsedTimerRef.current = setInterval(() => {
          setActiveRun((prev) =>
            prev.isRecording && !prev.isPaused ? { ...prev, elapsedSec: prev.elapsedSec + 1 } : prev
          );
        }, 1000);

        simTimerRef.current = setInterval(() => {
          setActiveRun((prev) => {
            if (!prev.isRecording || prev.isPaused) return prev;
            const nextPt = simQueueRef.current.shift();
            if (!nextPt) {
              if (simTimerRef.current) clearInterval(simTimerRef.current);
              return prev;
            }
            setCurrentLocation({ latitude: nextPt.latitude, longitude: nextPt.longitude });
            return {
              ...prev,
              points: [...prev.points, nextPt],
            };
          });
        }, 450);

        triggerHaptic('light');
        return { ok: true };
      }

      // Live device GPS mode
      const perm = await requestGpsPermission();
      setGpsStatus(perm.granted ? 'granted' : 'denied');
      if (!perm.granted) {
        return {
          ok: false,
          error: 'Location permission denied. Enable GPS or use Demo Route Simulation.',
        };
      }

      const initialFix = await getCurrentGpsFix();
      const initialPoints: GeoPoint[] = initialFix ? [initialFix] : [];
      if (initialFix) {
        setCurrentLocation({ latitude: initialFix.latitude, longitude: initialFix.longitude });
      }

      setActiveRun({
        isRecording: true,
        isPaused: false,
        isSimulated: false,
        targetTerritoryId: targetId,
        startedAt: now,
        points: initialPoints,
        elapsedSec: 0,
      });

      elapsedTimerRef.current = setInterval(() => {
        setActiveRun((prev) =>
          prev.isRecording && !prev.isPaused ? { ...prev, elapsedSec: prev.elapsedSec + 1 } : prev
        );
      }, 1000);

      gpsSubRef.current = await startGpsWatcher(preferences.highAccuracyGps, (pt) => {
        setActiveRun((prev) => {
          if (!prev.isRecording || prev.isPaused) return prev;
          return { ...prev, points: [...prev.points, pt] };
        });
        setCurrentLocation({ latitude: pt.latitude, longitude: pt.longitude });
      });

      triggerHaptic('light');
      return { ok: true };
    },
    [preferences.highAccuracyGps, stopAllTimers, territories, triggerHaptic]
  );

  const pauseRun = useCallback(() => {
    setActiveRun((prev) => (prev.isRecording ? { ...prev, isPaused: true } : prev));
  }, []);

  const resumeRun = useCallback(() => {
    setActiveRun((prev) => (prev.isRecording ? { ...prev, isPaused: false } : prev));
  }, []);

  const cancelRun = useCallback(() => {
    stopAllTimers();
    simQueueRef.current = [];
    setActiveRun(INITIAL_ACTIVE_RUN);
  }, [stopAllTimers]);

  const finishRun = useCallback(
    async (customTitle?: string): Promise<CompletedRunSummary | null> => {
      const current = activeRunRef.current;
      if (!current.isRecording || !currentUser) return null;

      stopAllTimers();
      // Drain remaining simulated points if finishing early
      const finalPoints =
        current.isSimulated && simQueueRef.current.length > 0
          ? [...current.points, ...simQueueRef.current]
          : [...current.points];
      simQueueRef.current = [];

      setActiveRun(INITIAL_ACTIVE_RUN);

      const validation = validateRunActivity(currentUser.id, finalPoints);
      const conquest = applyRunToTerritories(
        `run_${Date.now()}`,
        currentUser,
        finalPoints,
        validation,
        territories
      );

      const telemetry = summarizeRunTelemetry(finalPoints);
      const distanceMeters = Math.round(computePathDistanceMeters(finalPoints));
      const durationSec = Math.max(
        current.elapsedSec,
        Math.round(telemetry.durationSec)
      );
      const avgPaceSecPerKm =
        distanceMeters > 10 ? durationSec / (distanceMeters / 1000) : 0;

      const targetTerritory = territories.find((t) => t.id === current.targetTerritoryId);
      const defaultTitle =
        conquest.impacts.length > 0
          ? `${conquest.impacts[0].territoryName} ${
              conquest.impacts[0].type === 'CONQUERED'
                ? 'Conquest'
                : conquest.impacts[0].type === 'CLAIMED'
                  ? 'Claim Run'
                  : 'Patrol'
            }`
          : targetTerritory
            ? `${targetTerritory.name} Run`
            : 'Outdoor Sector Run';

      const newRun: RunActivity = {
        id: `run_${Date.now()}`,
        userId: currentUser.id,
        title: customTitle?.trim() || defaultTitle,
        startedAt: finalPoints[0]?.timestamp ?? current.startedAt ?? Date.now(),
        endedAt: finalPoints[finalPoints.length - 1]?.timestamp ?? Date.now(),
        durationSec,
        distanceMeters,
        avgPaceSecPerKm,
        maxSpeedKmh: Number(telemetry.maxSpeedKmh.toFixed(1)),
        elevationGainMeters: computeElevationGain(finalPoints),
        calories: Math.round((distanceMeters / 1000) * 65),
        points: finalPoints,
        validation,
        impacts: conquest.impacts,
        isSimulated: current.isSimulated,
      };

      const nextRuns = [newRun, ...runs];
      const nextTerritories = conquest.updatedTerritories;
      const nextComps = updateCompetitionsAfterRun(competitions, currentUser, newRun);

      // Update runner profile stats, XP, level, badges
      const prevLevel = currentUser.level;
      const nextXp = currentUser.xp + conquest.totalXpEarned;
      const rankInfo = computeRankFromXp(nextXp);
      const newConquests = conquest.impacts.filter(
        (i) => i.type === 'CLAIMED' || i.type === 'CONQUERED'
      ).length;
      const newFortifies = conquest.impacts.filter((i) => i.type === 'FORTIFIED').length;

      const earnedBadges = new Set(currentUser.badges);
      const newlyUnlocked: string[] = [];
      const grantBadge = (badge: string) => {
        if (!earnedBadges.has(badge)) {
          earnedBadges.add(badge);
          newlyUnlocked.push(badge);
        }
      };

      if (validation.status === 'VERIFIED') {
        if (currentUser.verifiedRuns + 1 >= 5) grantBadge('5x Verified Runner');
        if (newConquests > 0) grantBadge('Territory Conqueror');
        if (distanceMeters >= 2000) grantBadge('2K Endurance');
        if (newFortifies > 0) grantBadge('Sector Defender');
      }

      const updatedUser: RunnerProfile = {
        ...currentUser,
        xp: nextXp,
        level: rankInfo.level,
        rankTitle: rankInfo.rankTitle,
        totalDistanceMeters:
          currentUser.totalDistanceMeters +
          (validation.status === 'VERIFIED' ? distanceMeters : 0),
        totalRuns: currentUser.totalRuns + 1,
        verifiedRuns:
          currentUser.verifiedRuns + (validation.status === 'VERIFIED' ? 1 : 0),
        conquestsWon: currentUser.conquestsWon + newConquests,
        territoriesFortified: currentUser.territoriesFortified + newFortifies,
        badges: Array.from(earnedBadges),
      };

      const nextAccounts = accounts.map((a) => (a.id === updatedUser.id ? updatedUser : a));

      setRuns(nextRuns);
      setTerritories(nextTerritories);
      setCompetitions(nextComps);
      setCurrentUser(updatedUser);
      setAccounts(nextAccounts);

      await Promise.all([
        saveRuns(nextRuns),
        saveTerritories(nextTerritories),
        saveCompetitions(nextComps),
        saveAccounts(nextAccounts),
      ]);

      const summary: CompletedRunSummary = {
        run: newRun,
        impacts: conquest.impacts,
        totalXpEarned: conquest.totalXpEarned,
        leveledUp: rankInfo.level > prevLevel,
        newLevel: rankInfo.level,
        newBadges: newlyUnlocked,
      };
      setLastCompletedRun(summary);
      triggerHaptic(validation.status === 'VERIFIED' ? 'success' : 'warning');
      return summary;
    },
    [accounts, competitions, currentUser, runs, stopAllTimers, territories, triggerHaptic]
  );

  const joinCompetition = useCallback(
    async (competitionId: string) => {
      if (!currentUser) return;
      const next = competitions.map((c) => {
        if (c.id !== competitionId) return c;
        if (c.participants.some((p) => p.userId === currentUser.id)) return c;
        return {
          ...c,
          participants: [
            ...c.participants,
            {
              userId: currentUser.id,
              displayName: currentUser.displayName,
              faction: currentUser.faction,
              progress: 0,
            },
          ],
        };
      });
      setCompetitions(next);
      await saveCompetitions(next);
      triggerHaptic('light');
    },
    [competitions, currentUser, triggerHaptic]
  );

  const leaveCompetition = useCallback(
    async (competitionId: string) => {
      if (!currentUser) return;
      const next = competitions.map((c) => {
        if (c.id !== competitionId) return c;
        return {
          ...c,
          participants: c.participants.filter((p) => p.userId !== currentUser.id),
        };
      });
      setCompetitions(next);
      await saveCompetitions(next);
    },
    [competitions, currentUser]
  );

  const createCompetition = useCallback(
    async (input: {
      title: string;
      description: string;
      category: Competition['category'];
      targetValue: number;
      unit: string;
    }) => {
      if (!currentUser) return;
      const now = Date.now();
      const created: Competition = {
        id: `comp_${now}`,
        title: input.title,
        description: input.description,
        district: currentUser.homeDistrict,
        category: input.category,
        targetValue: input.targetValue,
        unit: input.unit,
        rewardXp: 250 + input.targetValue * 25,
        rewardBadge: `${input.title.split(' ')[0]} Champ`,
        startsAt: now,
        endsAt: now + 7 * 24 * 3600 * 1000,
        participants: [
          {
            userId: currentUser.id,
            displayName: currentUser.displayName,
            faction: currentUser.faction,
            progress: 0,
          },
        ],
      };
      const next = [created, ...competitions];
      setCompetitions(next);
      await saveCompetitions(next);
      triggerHaptic('success');
    },
    [competitions, currentUser, triggerHaptic]
  );

  const resetDemoWorld = useCallback(async () => {
    stopAllTimers();
    setActiveRun(INITIAL_ACTIVE_RUN);
    await clearAllWorldData();
    const demo = createDemoRunner();
    const seed = createSeedWorld(DEFAULT_CENTER, demo);
    setAccounts([demo]);
    setCurrentUser(demo);
    setTerritories(seed.territories);
    setRuns(seed.runs);
    setCompetitions(seed.competitions);
    setPreferences(DEFAULT_PREFERENCES);
    setCurrentLocation(DEFAULT_CENTER);
    await Promise.all([
      saveAccounts([demo]),
      saveActiveUserId(demo.id),
      saveTerritories(seed.territories),
      saveRuns(seed.runs),
      saveCompetitions(seed.competitions),
      savePreferences(DEFAULT_PREFERENCES),
    ]);
  }, [stopAllTimers]);

  return (
    <GameContext.Provider
      value={{
        isHydrated,
        currentUser,
        accounts,
        territories,
        runs,
        competitions,
        preferences,
        currentLocation,
        gpsStatus,
        activeRun,
        lastCompletedRun,
        clearLastCompletedRun: () => setLastCompletedRun(null),
        refreshGpsLocation,
        regenerateGridAtLocation,
        registerRunner,
        loginRunner,
        logoutRunner,
        loginAsDemo,
        updateRunnerProfile,
        updatePreferences,
        startRun,
        pauseRun,
        resumeRun,
        cancelRun,
        finishRun,
        joinCompetition,
        leaveCompetition,
        createCompetition,
        resetDemoWorld,
      }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used within a GameProvider');
  return ctx;
}
