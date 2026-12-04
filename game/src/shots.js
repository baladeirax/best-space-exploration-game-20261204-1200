// Starfall Survey — the screenshot scenes behind ?shot=start|play|discovery|end.
// Each one plays the real rules forward from a fresh world for a fixed number
// of steps, steered by a simple autopilot (fly to the nearest unvisited site,
// scan it in range, land on it, refuel at Aurelia Prime when fuel runs low,
// jump the charted route when it saves a long leg), so every frame is what a
// short game really looks like, and the same seed always gives the same frame.

import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, nearestSite, stepWorld } from './world.js';

function emptyCmd() {
  return {
    x: 0, y: 0, scan: false, land: false, jump: false,
    sellOre: false, buyFuel: false, buyScanner: false, buyDrive: false,
    buyTank: false, closeTrade: false, confirm: false,
  };
}

function distTo(ship, site) {
  return Math.hypot(site.x - ship.x, site.y - ship.y);
}

/**
 * One step of the autopilot: trade first, then pick a target, then scan, land,
 * jump or steer. It only reads the world, so a shot is deterministic.
 */
export function autopilotCommand(world) {
  const cmd = emptyCmd();
  if (world.screen !== SCREEN_PLAY) return cmd;
  const ship = world.ship;
  const home = world.sites.find((s) => s.id === 'aurelia');
  const gate = world.sites.find((s) => s.id === 'nadir');

  // At the outfitter: sell ore, fill the tank, buy the upgrades, then undock.
  if (world.tradeOpen) {
    if (world.ore > 0) cmd.sellOre = true;
    else if (world.credits >= 8 && world.fuel < world.maxFuel - 5) cmd.buyFuel = true;
    else if (!world.upgrades.scanner && world.credits >= 12) cmd.buyScanner = true;
    else if (!world.upgrades.drive && world.credits >= 25) cmd.buyDrive = true;
    else if (!world.upgrades.tank && world.credits >= 20) cmd.buyTank = true;
    else cmd.closeTrade = true;
    return cmd;
  }

  const unvisited = world.sites.filter((s) => s.id !== 'aurelia' && !s.visited);
  const nearHome = distTo(ship, home) < home.radius + 60;
  let target = null;
  if (world.fuel < 40 && unvisited.length > 0 && !nearHome) {
    target = home;
  } else if (unvisited.length > 0) {
    target = unvisited.reduce((a, b) => (distTo(ship, a) < distTo(ship, b) ? a : b));
  } else {
    target = home;
  }

  // The shortcut: jump when standing at one end and the target is past the other.
  if (world.gateCharted && world.fuel > 12) {
    const nearGate = distTo(ship, gate) < gate.radius + 60;
    if (nearGate && target.x < 1100) {
      cmd.jump = true;
      return cmd;
    }
    if (nearHome && target.x > 1400) {
      cmd.jump = true;
      return cmd;
    }
  }

  const edge = distTo(ship, target) - target.radius;
  const scanRange = world.upgrades.scanner ? 600 : 300;
  // Scan only when the target itself is the nearest site in range, so a scan
  // is never wasted on a world the ship is merely passing.
  const near = nearestSite(world, ship.x, ship.y, scanRange);
  if (near && near.id === target.id && !target.scanned) cmd.scan = true;
  if (edge < 30) {
    cmd.land = true;
    return cmd;
  }

  // Steer by desired velocity: fast when far, gentle when close, so the ship
  // brakes into a landing instead of overshooting it.
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const d = Math.hypot(dx, dy) || 1;
  const want = Math.min(280, Math.max(50, d * 0.45));
  const ex = (dx / d) * want - ship.vx;
  const ey = (dy / d) * want - ship.vy;
  const err = Math.hypot(ex, ey);
  if (err > 25) {
    cmd.x = ex / err;
    cmd.y = ey / err;
  }
  return cmd;
}

/**
 * Set `world` to the named scene (start, play, discovery or end; any other name
 * is start) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  if (name !== 'play' && name !== 'discovery' && name !== 'end') {
    for (let i = 0; i < 4 / STEP; i += 1) stepWorld(world, STEP, emptyCmd());
    return { screen: world.screen };
  }
  world.screen = SCREEN_PLAY;
  const limit = name === 'end' ? 480 : name === 'discovery' ? 240 : 20;
  for (let t = 0; t < limit; t += STEP) {
    stepWorld(world, STEP, autopilotCommand(world));
    if (world.screen === SCREEN_OVER) break;
    if (name === 'discovery' && world.discovered >= 1) {
      // Let the landing burst and the log entry settle, but keep the pulse lit.
      for (let j = 0; j < Math.round(0.4 / STEP); j += 1) stepWorld(world, STEP, emptyCmd());
      break;
    }
  }
  return { screen: world.screen };
}
