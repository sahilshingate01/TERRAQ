import type { FactionId, FactionInfo } from '@/types/domain';

export const FACTIONS: Record<FactionId, FactionInfo> = {
  emerald: {
    id: 'emerald',
    name: 'Verdant Vanguard',
    color: '#0D9488',
    lightColor: 'rgba(13, 148, 136, 0.22)',
    motto: 'Endurance claims the horizon.',
  },
  cobalt: {
    id: 'cobalt',
    name: 'Cobalt Striders',
    color: '#0284C7',
    lightColor: 'rgba(2, 132, 199, 0.22)',
    motto: 'Precision pace, unyielding borders.',
  },
  crimson: {
    id: 'crimson',
    name: 'Crimson Raiders',
    color: '#DC2626',
    lightColor: 'rgba(220, 38, 38, 0.22)',
    motto: 'No sector stays unchallenged.',
  },
  amber: {
    id: 'amber',
    name: 'Solaris Syndicate',
    color: '#D97706',
    lightColor: 'rgba(217, 119, 6, 0.22)',
    motto: 'First light, fastest claim.',
  },
};

export const RANK_THRESHOLDS = [
  { level: 1, minXp: 0, title: 'Trail Scout' },
  { level: 2, minXp: 250, title: 'Border Strider' },
  { level: 3, minXp: 650, title: 'Sector Runner' },
  { level: 4, minXp: 1200, title: 'Turf Vanguard' },
  { level: 5, minXp: 2000, title: 'Citadel Warden' },
  { level: 6, minXp: 3200, title: 'Grid Commander' },
  { level: 7, minXp: 5000, title: 'Apex Conqueror' },
];

export function computeRankFromXp(xp: number): { level: number; rankTitle: string; nextXp: number } {
  let current = RANK_THRESHOLDS[0];
  let nextXp = RANK_THRESHOLDS[1].minXp;
  for (let i = 0; i < RANK_THRESHOLDS.length; i++) {
    if (xp >= RANK_THRESHOLDS[i].minXp) {
      current = RANK_THRESHOLDS[i];
      nextXp = RANK_THRESHOLDS[i + 1]?.minXp ?? RANK_THRESHOLDS[i].minXp + 2000;
    }
  }
  return { level: current.level, rankTitle: current.title, nextXp };
}

export function getTierLabel(tier: 1 | 2 | 3 | 4 | 5): string {
  switch (tier) {
    case 1:
      return 'Outpost';
    case 2:
      return 'Watchtower';
    case 3:
      return 'Bastion';
    case 4:
      return 'Citadel';
    case 5:
      return 'Sovereign Keep';
  }
}
