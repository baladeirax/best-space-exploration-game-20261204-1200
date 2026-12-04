// Starfall Survey — everything the player sees: the star map, the planets, the
// ship, the HUD, the discovery log, the minimap, the trade panel, and the
// title and results screens. All drawing is canvas 2D, no images, no network.

import { FONT, PALETTE, SCAN, TRADE, UPGRADES, VIEW, WORLD } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, nearestSite } from './world.js';
import { hashSeed, makeRandom } from './random.js';

function camera(world) {
  const ship = world.ship;
  return {
    x: Math.min(Math.max(ship.x - VIEW.width / 2, 0), WORLD.width - VIEW.width),
    y: Math.min(Math.max(ship.y - VIEW.height / 2, 0), WORLD.height - VIEW.height),
  };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1;
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, str, x, y, size, colour, align = 'left', weight = '400') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function drawStars(ctx, world, cam) {
  for (const star of world.stars) {
    const x = star.x - cam.x * star.layer;
    const y = star.y - cam.y * star.layer;
    if (x < -4 || x > VIEW.width + 4 || y < -4 || y > VIEW.height + 4) continue;
    const twinkle = 0.55 + 0.45 * Math.sin(world.time * 1.5 + star.tw);
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = PALETTE.star;
    ctx.beginPath();
    ctx.arc(x, y, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawNebula(ctx, cam) {
  const blobs = [
    { x: 500, y: 300, r: 420, c: PALETTE.nebulaA },
    { x: 2100, y: 1100, r: 480, c: PALETTE.nebulaB },
    { x: 1500, y: 700, r: 360, c: PALETTE.nebulaA },
  ];
  for (const b of blobs) {
    const x = b.x - cam.x;
    const y = b.y - cam.y;
    const g = ctx.createRadialGradient(x, y, 0, x, y, b.r);
    g.addColorStop(0, b.c);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawSite(ctx, world, site, cam) {
  const x = site.x - cam.x;
  const y = site.y - cam.y;
  if (x < -160 || x > VIEW.width + 160 || y < -160 || y > VIEW.height + 160) return;
  const rand = makeRandom(hashSeed(site.id));

  // Body: a shaded sphere with a few darker patches for surface character.
  const g = ctx.createRadialGradient(x - site.radius * 0.35, y - site.radius * 0.4, site.radius * 0.1, x, y, site.radius);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.25, site.colour);
  g.addColorStop(1, '#0a0d1a');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, site.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = '#0a0d1a';
  for (let i = 0; i < 5; i += 1) {
    const a = rand() * Math.PI * 2;
    const d = rand() * site.radius * 0.55;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 4 + rand() * site.radius * 0.16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (site.ring) {
    ctx.strokeStyle = site.colour;
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(x, y, site.radius * 1.7, site.radius * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (site.kind === 'gate') {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.8 + 0.2 * Math.sin(world.time * 3);
    ctx.beginPath();
    ctx.arc(x, y, site.radius * 0.55, world.time, world.time + Math.PI * 1.4);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (site.kind === 'station') {
    ctx.strokeStyle = '#e8f4ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(x - site.radius * 0.7, y - 5, site.radius * 1.4, 10);
    ctx.beginPath();
    ctx.moveTo(x, y - site.radius * 0.7);
    ctx.lineTo(x, y + site.radius * 0.7);
    ctx.stroke();
  }

  // Name, and what a scan revealed, or the surveyed mark.
  text(ctx, site.name, x, y - site.radius - 12, 15, PALETTE.text, 'center', '600');
  if (site.visited) {
    text(ctx, '✓ SURVEYED', x, y + site.radius + 20, 12, PALETTE.good, 'center', '600');
  } else if (site.scanned && site.find) {
    text(ctx, site.find.label, x, y + site.radius + 20, 12, PALETTE.muted, 'center');
  } else if (site.scanned) {
    text(ctx, site.kind === 'port' ? 'HOME PORT' : site.kind === 'gate' ? 'JUMP GATE' : 'SCANNED', x, y + site.radius + 20, 12, PALETTE.muted, 'center');
  } else {
    text(ctx, '? UNSCANNED', x, y + site.radius + 20, 12, PALETTE.credit, 'center');
  }
}

function drawShip(ctx, world, cam) {
  const ship = world.ship;
  const x = ship.x - cam.x;
  const y = ship.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 14 + Math.sin(world.time * 40) * 5;
    ctx.fillStyle = PALETTE.flame;
    ctx.beginPath();
    ctx.moveTo(-12, 7);
    ctx.lineTo(-12 - flick, 0);
    ctx.lineTo(-12, -7);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.ship;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, 11);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-12, -11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3f8cff';
  ctx.beginPath();
  ctx.arc(4, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, world, cam) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x - cam.x, p.y - cam.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawPulses(ctx, world, cam) {
  for (const p of world.pulses) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.strokeStyle = '#9fe8ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x - cam.x, p.y - cam.y, p.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  panel(ctx, 12, 10, VIEW.width - 24, 54);
  const fuelFrac = world.fuel / world.maxFuel;
  const fuelColour = fuelFrac < 0.2 ? PALETTE.fuelLow : PALETTE.fuel;
  text(ctx, `SOL ${Math.floor(world.sol) + 1} / 12`, 28, 34, 15, PALETTE.text, 'left', '700');
  text(ctx, `SCORE ${world.score || 0}`, 28, 52, 12, PALETTE.muted, 'left');
  // Fuel bar.
  text(ctx, 'FUEL', 190, 30, 12, PALETTE.muted, 'left', '600');
  ctx.fillStyle = '#1c2438';
  roundRect(ctx, 190, 36, 220, 14, 4);
  ctx.fill();
  ctx.fillStyle = fuelColour;
  roundRect(ctx, 190, 36, 220 * fuelFrac, 14, 4);
  ctx.fill();
  text(ctx, `${Math.floor(world.fuel)} / ${world.maxFuel}`, 420, 48, 12, fuelColour, 'left', '600');
  text(ctx, `ORE ${world.ore}`, 560, 34, 15, PALETTE.ore, 'left', '700');
  text(ctx, `CREDITS ${world.credits}`, 660, 34, 15, PALETTE.credit, 'left', '700');
  text(ctx, `RELICS ${world.relics} / 2`, 800, 34, 15, PALETTE.good, 'left', '700');
  text(ctx, `SITES ${world.discovered} / 6`, 950, 34, 15, PALETTE.text, 'left', '700');
  text(ctx, world.upgrades.drive ? 'ION DRIVE' : '', 1090, 34, 11, PALETTE.good, 'left', '600');
  text(ctx, world.upgrades.scanner ? 'LONG SCANNER' : '', 1090, 50, 11, PALETTE.good, 'left', '600');
  if (world.message) {
    text(ctx, world.message.text, VIEW.width / 2, 112, 16, PALETTE.credit, 'center', '700');
  }
}

function drawLog(ctx, world) {
  const entries = world.log.slice(-5);
  const h = 30 + entries.length * 20;
  panel(ctx, 12, VIEW.height - h - 12, 470, h);
  text(ctx, 'DISCOVERY LOG', 26, VIEW.height - h + 6, 12, PALETTE.muted, 'left', '700');
  entries.forEach((entry, i) => {
    text(ctx, `Sol ${entry.sol} — ${entry.text}`, 26, VIEW.height - h + 28 + i * 20, 13, PALETTE.text);
  });
}

function drawMinimap(ctx, world) {
  const w = 216;
  const h = 126;
  const x0 = VIEW.width - w - 12;
  const y0 = VIEW.height - h - 12;
  panel(ctx, x0, y0, w, h);
  text(ctx, 'STAR MAP', x0 + 10, y0 + 16, 11, PALETTE.muted, 'left', '700');
  const sx = (wx) => x0 + 10 + (wx / WORLD.width) * (w - 20);
  const sy = (wy) => y0 + 22 + (wy / WORLD.height) * (h - 32);
  for (const site of world.sites) {
    ctx.fillStyle = site.visited ? PALETTE.good : site.scanned ? site.colour : '#5a6a90';
    ctx.beginPath();
    ctx.arc(sx(site.x), sy(site.y), site.visited ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  const ship = world.ship;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(sx(ship.x), sy(ship.y), 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1;
  ctx.strokeRect(sx(ship.x) - 6, sy(ship.y) - 6, 12, 12);
}

function drawTrade(ctx, world) {
  const w = 420;
  const h = 250;
  const x0 = VIEW.width / 2 - w / 2;
  const y0 = VIEW.height / 2 - h / 2;
  panel(ctx, x0, y0, w, h);
  text(ctx, 'AURELIA PRIME — OUTFITTER', x0 + 20, y0 + 30, 16, PALETTE.text, 'left', '700');
  text(ctx, `Ore ${world.ore} · Credits ${world.credits} · Fuel ${Math.floor(world.fuel)} / ${world.maxFuel}`, x0 + 20, y0 + 52, 13, PALETTE.muted, 'left');
  const rows = [
    [`1 — Sell all ore`, `${TRADE.orePrice} cr each`, world.ore > 0],
    [`2 — Buy ${TRADE.fuelPack} fuel`, `${TRADE.fuelPrice} cr`, world.credits >= TRADE.fuelPrice && world.fuel < world.maxFuel],
    [`3 — ${UPGRADES.scanner.name}`, `${UPGRADES.scanner.cost} cr — ${UPGRADES.scanner.blurb}`, !world.upgrades.scanner && world.credits >= UPGRADES.scanner.cost],
    [`4 — ${UPGRADES.drive.name}`, `${UPGRADES.drive.cost} cr — ${UPGRADES.drive.blurb}`, !world.upgrades.drive && world.credits >= UPGRADES.drive.cost],
    [`5 — ${UPGRADES.tank.name}`, `${UPGRADES.tank.cost} cr — ${UPGRADES.tank.blurb}`, !world.upgrades.tank && world.credits >= UPGRADES.tank.cost],
  ];
  rows.forEach((row, i) => {
    const y = y0 + 88 + i * 32;
    text(ctx, row[0], x0 + 20, y, 14, row[2] ? PALETTE.text : PALETTE.muted, 'left', row[2] ? '600' : '400');
    text(ctx, row[1], x0 + w - 20, y, 13, PALETTE.muted, 'right');
  });
  text(ctx, 'Esc — undock', x0 + 20, y0 + h - 16, 12, PALETTE.muted, 'left');
}

function drawHints(ctx, world) {
  const near = nearestSite(world, world.ship.x, world.ship.y, 400);
  let hint = 'WASD / arrows — thrust · S — scan · L — land · click a site to fly there';
  if (near && !near.visited) hint = `${near.name} in range — S to scan, L to land`;
  if (world.gateCharted) hint += ' · G — jump the charted route';
  text(ctx, hint, VIEW.width / 2, 86, 13, PALETTE.muted, 'center');
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(4, 6, 16, 0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  text(ctx, 'STARFALL SURVEY', VIEW.width / 2, 220, 54, PALETTE.text, 'center', '800');
  text(ctx, 'Pilot the SS Wayfinder across a seeded star map.', VIEW.width / 2, 262, 18, PALETTE.muted, 'center');
  text(ctx, 'Scan each world before you land. Spend fuel like it matters — it does.', VIEW.width / 2, 290, 18, PALETTE.muted, 'center');
  text(ctx, 'Survey all 6 sites before Sol 12. Trade ore at Aurelia Prime.', VIEW.width / 2, 318, 18, PALETTE.muted, 'center');
  text(ctx, 'WASD / arrows — thrust      S — scan      L — land      G — jump      1–5 — trade', VIEW.width / 2, 380, 15, PALETTE.text, 'center', '600');
  text(ctx, 'Click a planet to fly there. Mouse + keyboard both work.', VIEW.width / 2, 408, 15, PALETTE.text, 'center');
  const pulse = 0.6 + 0.4 * Math.sin(world.time * 3);
  ctx.globalAlpha = pulse;
  text(ctx, 'Press ENTER or click to launch', VIEW.width / 2, 470, 20, PALETTE.credit, 'center', '700');
  ctx.globalAlpha = 1;
  text(ctx, `Best score: ${world.best}`, VIEW.width / 2, 510, 14, PALETTE.muted, 'center');
}

function drawOver(ctx, world) {
  ctx.fillStyle = 'rgba(4, 6, 16, 0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const title = world.over.win ? 'SURVEY COMPLETE' : 'MISSION OVER';
  text(ctx, title, VIEW.width / 2, 220, 46, world.over.win ? PALETTE.good : PALETTE.danger, 'center', '800');
  text(ctx, world.over.reason, VIEW.width / 2, 262, 18, PALETTE.text, 'center');
  const lines = [
    `Sites surveyed: ${world.discovered} / 6`,
    `Relics recovered: ${world.relics} / 2`,
    `Credits banked: ${world.credits}`,
    `Ore aboard: ${world.ore}`,
    `Fuel remaining: ${Math.floor(world.fuel)}`,
  ];
  lines.forEach((line, i) => text(ctx, line, VIEW.width / 2, 320 + i * 28, 16, PALETTE.muted, 'center'));
  text(ctx, `FINAL SCORE  ${world.score}`, VIEW.width / 2, 500, 26, PALETTE.credit, 'center', '800');
  text(ctx, `Best score: ${world.best}`, VIEW.width / 2, 534, 14, PALETTE.muted, 'center');
  const pulse = 0.6 + 0.4 * Math.sin(world.time * 3);
  ctx.globalAlpha = pulse;
  text(ctx, 'Press R to fly again', VIEW.width / 2, 580, 18, PALETTE.text, 'center', '700');
  ctx.globalAlpha = 1;
}

/** Draw one frame of `world` onto `ctx` (a 1280x720 canvas). */
export function drawWorld(ctx, world) {
  ctx.fillStyle = PALETTE.backdrop;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const cam = camera(world);
  drawNebula(ctx, cam);
  drawStars(ctx, world, cam);
  // Scan-range ring, so the player can see what a scan would reach.
  const ship = world.ship;
  const range = world.upgrades.scanner ? SCAN.range * 2 : SCAN.range;
  ctx.strokeStyle = 'rgba(159, 232, 255, 0.18)';
  ctx.setLineDash([6, 8]);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(ship.x - cam.x, ship.y - cam.y, range, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  if (world.target) {
    const site = world.sites.find((s) => s.id === world.target);
    if (site) {
      ctx.strokeStyle = 'rgba(242, 201, 76, 0.5)';
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(ship.x - cam.x, ship.y - cam.y);
      ctx.lineTo(site.x - cam.x, site.y - cam.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (const site of world.sites) drawSite(ctx, world, site, cam);
  drawPulses(ctx, world, cam);
  drawShip(ctx, world, cam);
  drawParticles(ctx, world, cam);
  drawHud(ctx, world);
  drawLog(ctx, world);
  drawMinimap(ctx, world);
  if (world.tradeOpen) drawTrade(ctx, world);
  if (world.screen === SCREEN_PLAY) drawHints(ctx, world);
  if (world.screen === SCREEN_TITLE) drawTitle(ctx, world);
  if (world.screen === SCREEN_OVER) drawOver(ctx, world);
}
