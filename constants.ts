/**
 * Configuration for City Rescue Rush.
 */
export const CONFIG = {
  // Core game initialization values
  title: {
    value: 'City Rescue Rush',
    type: 'string',
    label: 'Game Title',
    group: 'GAME',
  },
  baseCanvasWidth: {
    value: 1376,
    type: 'number',
    label: 'Base Canvas Width',
    group: 'GAME',
  },
  baseCanvasHeight: {
    value: 768,
    type: 'number',
    label: 'Base Canvas Height',
    group: 'GAME',
  },

  // System Constants
  targetFPS: {
    value: 60,
    type: 'number',
    label: 'Target FPS',
    group: 'SYSTEM',
  },
  stepMs: {
    value: 1000 / 60,
    type: 'number',
    label: 'Step MS',
    group: 'SYSTEM',
  },
  maxSubSteps: {
    value: 5,
    type: 'number',
    label: 'Max Sub Steps',
    group: 'SYSTEM',
  },

  // Thematic Aesthetics
  backgroundColor: {
    value: '#070B14',
    type: 'color',
    label: 'Background Color',
    group: 'THEME',
  },
  primaryColor: {
    value: '#10b981',
    type: 'color',
    label: 'Primary Color',
    group: 'THEME',
  },
  accentColor: {
    value: '#f59e0b',
    type: 'color',
    label: 'Accent Color',
    group: 'THEME',
  },
  dangerColor: {
    value: '#ef4444',
    type: 'color',
    label: 'Danger Color',
    group: 'THEME',
  },
  cyanColor: {
    value: '#22d3ee',
    type: 'color',
    label: 'Telemetry Cyan',
    group: 'THEME',
  },
  fontFamily: {
    value: "'Press Start 2P', 'Space Grotesk', 'Noto Sans Telugu', monospace",
    type: 'string',
    label: 'Font Family',
    group: 'THEME',
  },

  // Audio Levels
  defaultSfxVolume: {
    value: 0.6,
    type: 'number',
    label: 'Default SFX Volume',
    group: 'AUDIO',
  },

  // Rules (Dispatch & Scoring)
  totalMissions: {
    value: 10,
    type: 'number',
    label: 'Total Missions',
    group: 'Rules',
  },
  victoryScoreThreshold: {
    value: 70,
    type: 'number',
    label: 'Trophy Score Threshold',
    group: 'Rules',
  },
  pointsPerMission: {
    value: 10,
    type: 'number',
    label: 'Points Per Mission',
    group: 'Rules',
  },
  feedbackDisplaySec: {
    value: 2.0,
    type: 'number',
    label: 'Feedback Duration (Sec)',
    group: 'Rules',
  },

  // Assets (Exact Metadata Dimensions & Aspect Ratios)
  assetSmartBinAspectRatio: {
    value: 394 / 660,
    type: 'number',
    label: 'Smart Bin QR Aspect Ratio',
    group: 'ASSETS',
  },
  assetSmartBinWidth: {
    value: 66,
    type: 'number',
    label: 'Smart Bin QR Display Width',
    group: 'ASSETS',
  },
  assetSmartBinHeight: {
    value: 110,
    type: 'number',
    label: 'Smart Bin QR Display Height',
    group: 'ASSETS',
  },
  assetEcoBotAspectRatio: {
    value: 424 / 793,
    type: 'number',
    label: 'Eco Bot Mascot Aspect Ratio',
    group: 'ASSETS',
  },
  assetEcoBotWidth: {
    value: 60,
    type: 'number',
    label: 'Eco Bot Display Width',
    group: 'ASSETS',
  },
  assetEcoBotHeight: {
    value: 112,
    type: 'number',
    label: 'Eco Bot Display Height',
    group: 'ASSETS',
  },
  assetTrophyAspectRatio: {
    value: 701 / 618,
    type: 'number',
    label: 'Pixel Trophy Aspect Ratio',
    group: 'ASSETS',
  },
  assetTrophyWidth: {
    value: 159,
    type: 'number',
    label: 'Pixel Trophy Display Width',
    group: 'ASSETS',
  },
  assetTrophyHeight: {
    value: 140,
    type: 'number',
    label: 'Pixel Trophy Display Height',
    group: 'ASSETS',
  },
};

// Merge customized config values if present (injected by Playground)
const {playgroundConfig} = globalThis as {
  playgroundConfig?: Record<string, unknown>;
};
if (playgroundConfig) {
  for (const [key, value] of Object.entries(playgroundConfig)) {
    if (key in CONFIG) {
      Object.assign(CONFIG[key as keyof typeof CONFIG], {value});
    }
  }
}

/**
 * Type helper for reading values in game code
 */
export type ConfigKey = keyof typeof CONFIG;

/**
 * Gets a configuration value by key.
 * @param key The configuration key.
 * @return The configuration value.
 */
export function getConfig<K extends ConfigKey>(
  key: K,
): (typeof CONFIG)[K]['value'] {
  return CONFIG[key].value;
}

export const PRESETS = {};

export const BEST_SCORE_STORAGE_KEY = 'city_rescue_rush_best_score_v1';
export const PLAYER_NAME_STORAGE_KEY = 'city_rescue_rush_player_name_v1';
