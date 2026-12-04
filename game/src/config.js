// Starfall Survey — every tuning number, colour and place in one file.
// The playfield is a fixed 1280x720 logical view over a 2600x1500 star map;
// the renderer scales the view to the window, so no rule depends on screen size.

export const VIEW = { width: 1280, height: 720 };

export const WORLD = { width: 2600, height: 1500 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

/** One mission sol lasts this many real seconds of play. */
export const SOL_SECONDS = 24;

/** The mission ends when the sol counter reaches this. */
export const MISSION_SOLS = 12;

export const SHIP = {
  radius: 14,
  thrust: 260,
  maxSpeed: 330,
  turn: 5.2,
  /** Fuel burned per second of full thrust. */
  thrustFuel: 1.5,
  /** Velocity kept each second without thrust: drift you can see. */
  damping: 0.35,
};

export const FUEL = {
  start: 90,
  max: 100,
  scanCost: 2,
  landCost: 1,
  jumpCost: 3,
};

export const SCAN = { range: 300, landRange: 34 };

export const TRADE = {
  orePrice: 6,
  fuelPrice: 8,
  fuelPack: 10,
};

/** What the outfitter at Aurelia Prime sells, and what each upgrade does. */
export const UPGRADES = {
  scanner: { name: 'Long Scanner', cost: 12, blurb: 'Scan range doubled' },
  drive: { name: 'Ion Drive', cost: 25, blurb: 'Thrust burns half the fuel' },
  tank: { name: 'Big Tank', cost: 20, blurb: '+60 max fuel, filled on fit' },
};

/** The seven places worth reaching. Aurelia Prime is home port and always known;
 * Nadir Gate is always the shortcut. The other five hide one find each, shuffled
 * by the seed from FIND_POOL. */
export const SITES = [
  { id: 'aurelia', name: 'Aurelia Prime', kind: 'port', x: 300, y: 750, radius: 64, colour: '#5fd68a', ring: false },
  { id: 'emberfall', name: 'Emberfall', kind: 'planet', x: 850, y: 320, radius: 52, colour: '#ff7a3c', ring: false },
  { id: 'glassfall', name: 'Glassfall', kind: 'planet', x: 1350, y: 240, radius: 46, colour: '#9fe8ff', ring: false },
  { id: 'brine', name: 'Brine Maw', kind: 'planet', x: 1900, y: 420, radius: 58, colour: '#3f8cff', ring: false },
  { id: 'kestrel', name: "Kestrel's Rest", kind: 'planet', x: 2250, y: 900, radius: 60, colour: '#f2c94c', ring: true },
  { id: 'choir', name: 'The Hollow Choir', kind: 'station', x: 1500, y: 1150, radius: 40, colour: '#b9a7ff', ring: false },
  { id: 'nadir', name: 'Nadir Gate', kind: 'gate', x: 700, y: 1250, radius: 44, colour: '#ff5fd0', ring: true },
];

/** Finds shuffled onto the five non-home, non-gate sites. Two relics, so a run
 * can finish the survey without finding every cache. */
export const FIND_POOL = [
  { id: 'fuel-cache', label: 'Fuel Cache', detail: '+45 fuel stowed' },
  { id: 'ore-vein', label: 'Rich Ore Vein', detail: '+8 ore assayed' },
  { id: 'relic', label: 'Ancient Relic', detail: 'a relic for the archive' },
  { id: 'relic', label: 'Ancient Relic', detail: 'a relic for the archive' },
  { id: 'ion-drive', label: 'Ion Drive Wreck', detail: 'Ion Drive fitted free' },
  { id: 'scanner', label: 'Survey Array', detail: 'Long Scanner fitted free' },
  { id: 'trade-cache', label: 'Trade Cache', detail: '+30 credits recovered' },
  { id: 'flare', label: 'Solar Flare Scar', detail: 'landing burns 12 fuel' },
];

export const SCORE = { site: 50, relic: 150, credit: 1, ore: 4, fuelLeft: 1 };

export const PALETTE = {
  backdrop: '#070a18',
  nebulaA: '#1b2350',
  nebulaB: '#3a1b4d',
  star: '#dfe8ff',
  panel: 'rgba(10, 16, 34, 0.82)',
  panelEdge: '#2c3a63',
  text: '#eef1f5',
  muted: '#9aa7c4',
  fuel: '#ffb347',
  fuelLow: '#ff5f56',
  credit: '#f2c94c',
  ore: '#c98cff',
  good: '#5fd68a',
  danger: '#ff5f56',
  ship: '#e8f4ff',
  flame: '#ffb347',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'starfall-survey.best';
