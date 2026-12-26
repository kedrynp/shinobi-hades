import { MetaSave, MetaUpgradeId } from './types';

const SAVE_KEY = 'shinobi_hades_save_v1';

export function defaultSave(): MetaSave {
  return {
    crystals: 30, // Starter crystals so players can immediately try Chakra Web on first visit
    upgrades: {
      death_defiance: 1, // Start with 1 Kawarimi Direnci so first run feels heroic
      double_dash: 0,
      max_hp: 0,
      dual_status: 0,
      reroll: 1,
      chakra_flow: 0,
    },
    runsAttempted: 0,
    runsCleared: 0,
    bestTimeSec: null,
    discoveredBoons: [],
    discoveredDuos: [],
    selectedWeapon: 'kunai',
    muted: false,
  };
}

export function loadSave(): MetaSave {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    const parsed = JSON.parse(raw) as Partial<MetaSave>;
    const base = defaultSave();
    const mergedUpgrades: Record<MetaUpgradeId, number> = {
      ...base.upgrades,
      ...(parsed.upgrades ?? {}),
    };
    return {
      ...base,
      ...parsed,
      upgrades: mergedUpgrades,
      discoveredBoons: Array.isArray(parsed.discoveredBoons) ? parsed.discoveredBoons : [],
      discoveredDuos: Array.isArray(parsed.discoveredDuos) ? parsed.discoveredDuos : [],
    };
  } catch {
    return defaultSave();
  }
}

export function persistSave(save: MetaSave): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Sandboxed iframes or private mode may deny storage — ignore safely
  }
}
