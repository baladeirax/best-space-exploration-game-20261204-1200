// Starfall Survey — the rules: thrust and drift, scanning, landing, trading,
// the shortcut gate, and the mission clock. No drawing here, no input here:
// step() takes a plain command {x, y, scan, land, jump, sellOre, buyFuel,
// buyScanner, buyDrive, buyTank, closeTrade, confirm} and the fixed dt.

import {
  FUEL, MISSION_SOLS, PALETTE, SCAN, SCORE, SHIP, SITES, FIND_POOL,
  SOL_SECONDS, TRADE, UPGRADES, WORLD,
} from './config.js';
import { makeRandom, range, shuffled } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const EVENT_SCAN = 'scan';
const EVENT_LAND = 'land';
const EVENT_TRADE = 'trade';
const EVENT_JUMP = 'jump';
const EVENT_ALARM = 'alarm';
const EVENT_OVER = 'over';

/** Distance between two points. */
function dist(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/** A fresh log line, stamped with the current sol. */
function logLine(world, text) {
  world.log.push({ sol: Math.floor(world.sol) + 1, text });
  if (world.log.length > 40) world.log.shift();
}

/** The nearest site within `maxDist` of a point, or null. */
export function nearestSite(world, x, y, maxDist) {
  let best = null;
  let bestDist = maxDist;
  for (const site of world.sites) {
    const d = dist(x, y, site.x, site.y) - site.radius;
    if (d < bestDist) {
      bestDist = d;
      best = site;
    }
  }
  return best;
}

/** Apply what a first landing on `site` finds, and say so in the log. */
function applyFind(world, site) {
  const find = site.find;
  world.discovered += 1;
  if (site.kind === 'gate') {
    world.gateCharted = true;
    logLine(world, `Charted ${site.name} — jump route to Aurelia Prime open (G)`);
    world.message = { text: 'SHORTCUT CHARTED — press G near the gate to jump', life: 4 };
    return;
  }
  if (!find) return;
  if (find.id === 'fuel-cache') {
    world.fuel = Math.min(world.maxFuel, world.fuel + 45);
    logLine(world, `${site.name}: Fuel Cache found — +45 fuel`);
  } else if (find.id === 'ore-vein') {
    world.ore += 8;
    logLine(world, `${site.name}: Rich Ore Vein — +8 ore`);
  } else if (find.id === 'relic') {
    world.relics += 1;
    logLine(world, `${site.name}: Ancient Relic recovered (${world.relics} of 2)`);
    world.message = { text: 'ANCIENT RELIC RECOVERED', life: 4 };
  } else if (find.id === 'ion-drive') {
    world.upgrades.drive = true;
    logLine(world, `${site.name}: Ion Drive Wreck — Ion Drive fitted free`);
    world.message = { text: 'ION DRIVE FITTED — thrust burns half the fuel', life: 4 };
  } else if (find.id === 'scanner') {
    world.upgrades.scanner = true;
    logLine(world, `${site.name}: Survey Array — Long Scanner fitted free`);
    world.message = { text: 'LONG SCANNER FITTED — scan range doubled', life: 4 };
  } else if (find.id === 'trade-cache') {
    world.credits += 30;
    logLine(world, `${site.name}: Trade Cache — +30 credits`);
  } else if (find.id === 'flare') {
    world.fuel = Math.max(0, world.fuel - 12);
    logLine(world, `${site.name}: Solar Flare Scar — landing burned 12 fuel`);
    world.message = { text: 'SOLAR FLARE SCAR — landing burned fuel', life: 4 };
  }
}

function burst(world, x, y, colour, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const a = world.rand() * Math.PI * 2;
    const v = speed * (0.4 + world.rand() * 0.8);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: 0.5 + world.rand() * 0.5, maxLife: 1,
      size: 2 + world.rand() * 3, colour,
    });
  }
}

function scanRange(world) {
  return world.upgrades.scanner ? SCAN.range * 2 : SCAN.range;
}

function liveScore(world) {
  return (
    world.discovered * SCORE.site
    + world.relics * SCORE.relic
    + world.credits * SCORE.credit
    + world.ore * SCORE.ore
    + Math.floor(world.fuel) * SCORE.fuelLeft
    + (world.over && world.over.win ? 200 : 0)
  );
}

/** Build a fresh world for `seed`: the map, the shuffled finds, the ship at home. */
export function createWorld(seed) {
  const rand = makeRandom(seed);
  const finds = shuffled(rand, FIND_POOL).slice(0, 5);
  const sites = SITES.map((def) => {
    const site = { ...def, scanned: false, visited: false, find: null };
    if (def.id === 'aurelia') site.scanned = true;
    if (def.id === 'nadir') site.scanned = false;
    return site;
  });
  const hidden = sites.filter((s) => s.kind === 'planet' || s.id === 'choir');
  hidden.forEach((site, i) => {
    site.find = finds[i];
  });
  const stars = [];
  for (let i = 0; i < 420; i += 1) {
    stars.push({
      x: rand() * WORLD.width, y: rand() * WORLD.height,
      size: 0.6 + rand() * 1.8, tw: rand() * Math.PI * 2,
      layer: rand() < 0.5 ? 0.4 : 1,
    });
  }
  const world = {
    seed,
    rand,
    screen: SCREEN_TITLE,
    time: 0,
    sol: 0,
    solClock: 0,
    ship: { x: 300, y: 640, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false },
    fuel: FUEL.start,
    maxFuel: FUEL.max,
    ore: 0,
    credits: 10,
    relics: 0,
    discovered: 0,
    sites,
    stars,
    log: [],
    particles: [],
    pulses: [],
    upgrades: { scanner: false, drive: false, tank: false },
    tradeOpen: false,
    gateCharted: false,
    message: null,
    over: null,
    score: 0,
    events: [],
    target: null,
    best: 0,
  };
  try {
    world.best = Number(window.localStorage.getItem('starfall-survey.best') || 0) || 0;
  } catch {
    world.best = 0;
  }
  logLine(world, 'Mission briefing: survey 6 sites before Sol 12.');
  logLine(world, 'Aurelia Prime is home port — trade ore and fuel there.');
  return world;
}

/** Reset `world` in place to a fresh run on the same seed. */
export function resetWorld(world) {
  const fresh = createWorld(world.seed);
  for (const key of Object.keys(fresh)) world[key] = fresh[key];
  world.screen = SCREEN_PLAY;
}

function endMission(world, win, reason) {
  world.screen = SCREEN_OVER;
  world.over = { win, reason };
  world.score = liveScore(world);
  if (world.score > world.best) {
    world.best = world.score;
    try {
      window.localStorage.setItem('starfall-survey.best', String(world.best));
    } catch {
      // Best score is a nicety; a browser that refuses storage still plays.
    }
  }
  world.events.push(EVENT_OVER);
  logLine(world, win ? 'SURVEY COMPLETE — the archive is full.' : reason);
}

/** One fixed step of the rules. `cmd` is the plain command described above. */
export function stepWorld(world, dt, cmd) {
  world.time += dt;
  if (world.message) {
    world.message.life -= dt;
    if (world.message.life <= 0) world.message = null;
  }
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
  for (let i = world.pulses.length - 1; i >= 0; i -= 1) {
    const p = world.pulses[i];
    p.life -= dt;
    p.r += (p.maxR - p.r) * dt * 3;
    if (p.life <= 0) world.pulses.splice(i, 1);
  }

  if (world.screen === SCREEN_TITLE) {
    world.ship.x += Math.sin(world.time * 0.4) * 4 * dt;
    world.ship.y += Math.cos(world.time * 0.3) * 3 * dt;
    if (cmd.confirm) {
      world.screen = SCREEN_PLAY;
      logLine(world, 'SS Wayfinder away — thrust with WASD or arrows.');
    }
    return;
  }
  if (world.screen === SCREEN_OVER) {
    if (cmd.confirm) resetWorld(world);
    return;
  }

  // The mission clock: a sol passes, the run ends at Sol 12.
  world.solClock += dt;
  if (world.solClock >= SOL_SECONDS) {
    world.solClock -= SOL_SECONDS;
    world.sol += 1;
    if (world.sol >= MISSION_SOLS) {
      const all = world.sites.filter((s) => s.id !== 'aurelia').every((s) => s.visited);
      endMission(world, all, all ? 'Survey complete on the final sol.' : 'Sol 12 — the mission window closed.');
      return;
    }
  }

  const ship = world.ship;
  const mag = Math.hypot(cmd.x, cmd.y);
  ship.thrusting = false;
  if (mag > 0.01 && world.fuel > 0) {
    const nx = cmd.x / mag;
    const ny = cmd.y / mag;
    ship.vx += nx * SHIP.thrust * dt;
    ship.vy += ny * SHIP.thrust * dt;
    ship.angle = Math.atan2(ny, nx);
    ship.thrusting = true;
    const burn = SHIP.thrustFuel * dt * (world.upgrades.drive ? 0.5 : 1);
    world.fuel = Math.max(0, world.fuel - burn);
    const back = ship.angle + Math.PI;
    world.particles.push({
      x: ship.x + Math.cos(back) * 16, y: ship.y + Math.sin(back) * 16,
      vx: Math.cos(back) * 90 + (world.rand() - 0.5) * 30,
      vy: Math.sin(back) * 90 + (world.rand() - 0.5) * 30,
      life: 0.35, maxLife: 0.35, size: 3, colour: PALETTE.flame,
    });
    if (world.fuel <= 0) {
      endMission(world, false, 'Out of fuel — adrift between the stars.');
      return;
    }
    if (world.fuel < 15 && !world.lowFuelWarned) {
      world.lowFuelWarned = true;
      world.events.push(EVENT_ALARM);
      logLine(world, 'WARNING — fuel low. Make for Aurelia Prime or a cache.');
    }
    if (world.fuel >= 15) world.lowFuelWarned = false;
  }

  // Drift: velocity decays slowly, never to a dead stop in one step.
  const damp = Math.exp(-SHIP.damping * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  if (!ship.thrusting && speed > 4) ship.angle = Math.atan2(ship.vy, ship.vx);
  ship.x = clamp(ship.x + ship.vx * dt, 20, WORLD.width - 20);
  ship.y = clamp(ship.y + ship.vy * dt, 20, WORLD.height - 20);
  if (ship.x <= 20 || ship.x >= WORLD.width - 20) ship.vx *= -0.4;
  if (ship.y <= 20 || ship.y >= WORLD.height - 20) ship.vy *= -0.4;

  // Scanning: reveal a site's find before committing fuel to land there.
  if (cmd.scan) {
    const site = nearestSite(world, ship.x, ship.y, scanRange(world));
    if (site && !site.scanned) {
      site.scanned = true;
      world.fuel = Math.max(0, world.fuel - FUEL.scanCost);
      world.pulses.push({ x: site.x, y: site.y, r: site.radius, maxR: scanRange(world), life: 0.9 });
      world.events.push(EVENT_SCAN);
      const what = site.kind === 'gate'
        ? 'a jump gate — land to chart it'
        : site.kind === 'port'
          ? 'home port — trade ore and fuel'
          : site.find ? site.find.label : 'nothing but dust';
      logLine(world, `Scanned ${site.name}: ${what}`);
    } else if (site && site.scanned) {
      logLine(world, `${site.name} already scanned.`);
    } else {
      logLine(world, 'Scan found nothing in range — fly closer.');
    }
  }

  // Landing: the discovery moment. First landing applies the find.
  if (cmd.land) {
    const site = nearestSite(world, ship.x, ship.y, SCAN.landRange);
    if (site) {
      world.fuel = Math.max(0, world.fuel - FUEL.landCost);
      burst(world, site.x, site.y, site.colour, 26, 120);
      world.pulses.push({ x: site.x, y: site.y, r: site.radius, maxR: site.radius + 90, life: 0.7 });
      world.events.push(EVENT_LAND);
      ship.vx = 0;
      ship.vy = 0;
      ship.x = site.x;
      ship.y = site.y + site.radius + 26;
      if (!site.visited) {
        site.visited = true;
        site.scanned = true;
        applyFind(world, site);
        if (site.kind === 'port') world.tradeOpen = true;
      } else if (site.kind === 'port') {
        world.tradeOpen = true;
        logLine(world, 'Docked at Aurelia Prime — trade open (1/2/3/4/5, Esc closes).');
      } else {
        logLine(world, `Back at ${site.name} — already surveyed.`);
      }
      world.solClock += SOL_SECONDS * 0.25;
      const all = world.sites.filter((s) => s.id !== 'aurelia').every((s) => s.visited);
      if (all) {
        endMission(world, true, 'Every site surveyed — the archive is full.');
        return;
      }
    } else {
      logLine(world, 'Nothing to land on here — fly to a named site.');
    }
  }

  // Trading at Aurelia Prime: ore for credits, credits for fuel and upgrades.
  if (world.tradeOpen) {
    if (cmd.closeTrade) world.tradeOpen = false;
    else if (cmd.sellOre && world.ore > 0) {
      const gained = world.ore * TRADE.orePrice;
      world.credits += gained;
      logLine(world, `Sold ${world.ore} ore for ${gained} credits.`);
      world.ore = 0;
      world.events.push(EVENT_TRADE);
    } else if (cmd.buyFuel && world.credits >= TRADE.fuelPrice && world.fuel < world.maxFuel) {
      world.credits -= TRADE.fuelPrice;
      world.fuel = Math.min(world.maxFuel, world.fuel + TRADE.fuelPack);
      logLine(world, `Bought ${TRADE.fuelPack} fuel for ${TRADE.fuelPrice} credits.`);
      world.events.push(EVENT_TRADE);
    } else if (cmd.buyScanner && !world.upgrades.scanner && world.credits >= UPGRADES.scanner.cost) {
      world.credits -= UPGRADES.scanner.cost;
      world.upgrades.scanner = true;
      logLine(world, 'Bought Long Scanner — scan range doubled.');
      world.events.push(EVENT_TRADE);
    } else if (cmd.buyDrive && !world.upgrades.drive && world.credits >= UPGRADES.drive.cost) {
      world.credits -= UPGRADES.drive.cost;
      world.upgrades.drive = true;
      logLine(world, 'Bought Ion Drive — thrust burns half the fuel.');
      world.events.push(EVENT_TRADE);
    } else if (cmd.buyTank && !world.upgrades.tank && world.credits >= UPGRADES.tank.cost) {
      world.credits -= UPGRADES.tank.cost;
      world.upgrades.tank = true;
      world.maxFuel += 60;
      world.fuel = world.maxFuel;
      logLine(world, 'Bought Big Tank — +60 max fuel, filled.');
      world.events.push(EVENT_TRADE);
    }
  }

  // The shortcut: jump between the gate and home once the gate is charted.
  if (cmd.jump && world.gateCharted) {
    const gate = world.sites.find((s) => s.id === 'nadir');
    const home = world.sites.find((s) => s.id === 'aurelia');
    const nearGate = dist(ship.x, ship.y, gate.x, gate.y) < gate.radius + 60;
    const nearHome = dist(ship.x, ship.y, home.x, home.y) < home.radius + 60;
    if ((nearGate || nearHome) && world.fuel > FUEL.jumpCost) {
      const to = nearGate ? home : gate;
      world.fuel -= FUEL.jumpCost;
      ship.x = to.x;
      ship.y = to.y + to.radius + 30;
      ship.vx = 0;
      ship.vy = 0;
      world.pulses.push({ x: to.x, y: to.y, r: to.radius, maxR: to.radius + 110, life: 0.8 });
      world.events.push(EVENT_JUMP);
      logLine(world, `Jumped the charted route to ${to.name} (−${FUEL.jumpCost} fuel).`);
    }
  }

  world.score = liveScore(world);
}
