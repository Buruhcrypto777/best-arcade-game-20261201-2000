// VOID HARVEST — every number the game balances on, in one place.
// Change a wave, a score value or a speed here and nowhere else.
export const STEP = 1 / 60;
export const BEST_KEY = 'void-harvest-best';

// The play field follows the window (screenshots are taken at 1280x720).
export const FIELD = { minWidth: 640, minHeight: 360 };

export const COLORS = {
  bgTop: '#070b1d',
  bgBottom: '#0d1533',
  star: '#9db4ff',
  player: '#37f4ff',
  playerCore: '#eafcff',
  orbYoung: '#37f4ff',
  orbRipe: '#ffd23e',
  mine: '#ff3b6b',
  mineCore: '#ff8fab',
  text: '#eaf2ff',
  textDim: '#8fa3d4',
  danger: '#ff5c7a',
  gold: '#ffd23e',
};

export const PLAYER = {
  radius: 14,
  accel: 1700,
  maxSpeed: 360,
  drag: 0.88, // velocity kept per step while no input
  invulnSeconds: 2,
  trailEvery: 0.03,
};

export const ORB = {
  baseValue: 10,
  ripeValue: 40,
  ripeSeconds: 4,
  radiusYoung: 8,
  radiusRipe: 13,
  drift: 26,
  targetCount: 9,
};

export const MINE = {
  radius: 16,
  baseSpeed: 55,
  speedPerWave: 9,
  baseCount: 3,
  countPerWave: 1,
  maxCount: 14,
  // Mines drift toward the brightest (ripest) orb they can see.
  lureRadius: 260,
  lureAccel: 46,
  nearMissRadius: 42,
  nearMissBonus: 25,
};

export const COMBO = {
  windowSeconds: 2.5,
  max: 8,
};

export const WAVES = {
  baseQuota: 6,
  quotaPerWave: 2,
  clearBonusPerWave: 100,
};

export const LIVES = 3;
