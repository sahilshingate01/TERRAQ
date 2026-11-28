import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  AppPreferences,
  Competition,
  RunActivity,
  RunnerProfile,
  Territory,
} from '@/types/domain';

const KEYS = {
  ACCOUNTS: 'terraq_accounts_v1',
  ACTIVE_USER_ID: 'terraq_active_user_id_v1',
  TERRITORIES: 'terraq_territories_v1',
  RUNS: 'terraq_runs_v1',
  COMPETITIONS: 'terraq_competitions_v1',
  PREFERENCES: 'terraq_preferences_v1',
};

export interface PersistedWorldState {
  accounts: RunnerProfile[];
  activeUserId: string | null;
  territories: Territory[] | null;
  runs: RunActivity[] | null;
  competitions: Competition[] | null;
  preferences: AppPreferences | null;
}

async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJson<T>(key: string, value: T): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export async function loadPersistedWorld(): Promise<PersistedWorldState> {
  const [accounts, activeUserId, territories, runs, competitions, preferences] =
    await Promise.all([
      readJson<RunnerProfile[]>(KEYS.ACCOUNTS, []),
      AsyncStorage.getItem(KEYS.ACTIVE_USER_ID).catch(() => null),
      readJson<Territory[] | null>(KEYS.TERRITORIES, null),
      readJson<RunActivity[] | null>(KEYS.RUNS, null),
      readJson<Competition[] | null>(KEYS.COMPETITIONS, null),
      readJson<AppPreferences | null>(KEYS.PREFERENCES, null),
    ]);

  return {
    accounts,
    activeUserId,
    territories,
    runs,
    competitions,
    preferences,
  };
}

export async function saveAccounts(accounts: RunnerProfile[]): Promise<void> {
  await writeJson(KEYS.ACCOUNTS, accounts);
}

export async function saveActiveUserId(userId: string | null): Promise<void> {
  try {
    if (userId) {
      await AsyncStorage.setItem(KEYS.ACTIVE_USER_ID, userId);
    } else {
      await AsyncStorage.removeItem(KEYS.ACTIVE_USER_ID);
    }
  } catch {
    // ignore
  }
}

export async function saveTerritories(territories: Territory[]): Promise<void> {
  await writeJson(KEYS.TERRITORIES, territories);
}

export async function saveRuns(runs: RunActivity[]): Promise<void> {
  await writeJson(KEYS.RUNS, runs);
}

export async function saveCompetitions(competitions: Competition[]): Promise<void> {
  await writeJson(KEYS.COMPETITIONS, competitions);
}

export async function savePreferences(preferences: AppPreferences): Promise<void> {
  await writeJson(KEYS.PREFERENCES, preferences);
}

export async function clearAllWorldData(): Promise<void> {
  await Promise.all(Object.values(KEYS).map((k) => AsyncStorage.removeItem(k).catch(() => undefined)));
}
