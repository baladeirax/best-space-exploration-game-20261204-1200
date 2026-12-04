// Starfall Survey — boot and the game loop. A normal visit plays live with a
// fixed-step accumulator; a visit with ?shot=start|play|discovery|end stages
// one deterministic scene and draws it once, for the screenshots.

import { STEP, VIEW } from './config.js';
import { makeInput } from './input.js';
import { createWorld, stepWorld, nearestSite, SCREEN_OVER, SCREEN_PLAY } from './world.js';
import { drawWorld } from './render.js';
import { makeAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
}

function emptyCmd() {
  return {
    x: 0, y: 0, scan: false, land: false, jump: false,
    sellOre: false, buyFuel: false, buyScanner: false, buyDrive: false,
    buyTank: false, closeTrade: false, confirm: false,
  };
}

/** Translate the live keyboard and mouse into one step's plain command. */
function readCommand(input, world) {
  const cmd = emptyCmd();
  const steer = input.steer();
  cmd.x = steer.x;
  cmd.y = steer.y;
  if (input.hit('s')) cmd.scan = true;
  if (input.hit('l')) cmd.land = true;
  if (input.hit('g')) cmd.jump = true;
  if (input.hit('Enter') || input.hit(' ')) cmd.confirm = true;
  if (input.hit('r') && world.screen === SCREEN_OVER) cmd.confirm = true;
  if (input.hit('Escape')) cmd.closeTrade = true;
  if (input.hit('1')) cmd.sellOre = true;
  if (input.hit('2')) cmd.buyFuel = true;
  if (input.hit('3')) cmd.buyScanner = true;
  if (input.hit('4')) cmd.buyDrive = true;
  if (input.hit('5')) cmd.buyTank = true;

  // A click on a site sets it as the autopilot target; a click on empty space
  // clears the target and the ship answers the keys instead.
  const click = input.takeClick();
  if (click) {
    // Click coordinates are already in the 1280x720 view space.
    const camX = Math.min(Math.max(world.ship.x - VIEW.width / 2, 0), 2600 - VIEW.width);
    const camY = Math.min(Math.max(world.ship.y - VIEW.height / 2, 0), 1500 - VIEW.height);
    const wx = click.x + camX;
    const wy = click.y + camY;
    const site = nearestSite(world, wx, wy, 90);
    if (world.screen === SCREEN_PLAY) {
      world.target = site ? site.id : null;
      if (site && !site.scanned) cmd.scan = true;
    } else if (world.screen !== SCREEN_PLAY) {
      cmd.confirm = true;
    }
  }

  // A set target flies itself: steer toward it until the keys take over.
  if (world.target && (cmd.x !== 0 || cmd.y !== 0)) world.target = null;
  if (world.target && world.screen === SCREEN_PLAY) {
    const site = world.sites.find((s) => s.id === world.target);
    if (site) {
      const dx = site.x - world.ship.x;
      const dy = site.y - world.ship.y;
      const d = Math.hypot(dx, dy) || 1;
      const edge = d - site.radius;
      const want = Math.min(280, Math.max(50, d * 0.45));
      const ex = (dx / d) * want - world.ship.vx;
      const ey = (dy / d) * want - world.ship.vy;
      const err = Math.hypot(ex, ey);
      if (err > 25) {
        cmd.x = ex / err;
        cmd.y = ey / err;
      }
      if (edge < 30) {
        cmd.land = true;
        world.target = null;
      }
    } else {
      world.target = null;
    }
  }
  return cmd;
}

function announce(world) {
  const last = world.log[world.log.length - 1];
  const line = world.screen === SCREEN_OVER
    ? `Mission over. Final score ${world.score}.`
    : last
      ? `Sol ${Math.floor(world.sol) + 1}. Fuel ${Math.floor(world.fuel)}. ${last.text}`
      : '';
  if (status && status.textContent !== line) status.textContent = line;
}

function main() {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  fitCanvas();
  window.addEventListener('resize', fitCanvas);

  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed') || 1) || 1;
  const shot = params.get('shot');
  const world = createWorld(seed);
  const input = makeInput(canvas);
  const audio = makeAudio();
  window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
  window.addEventListener('keydown', () => audio.unlock(), { once: true });

  // A screenshot visit: stage the scene, draw it once, and stop.
  if (shot) {
    stageShot(shot, world);
    drawWorld(ctx, world);
    announce(world);
    return;
  }

  let last = performance.now();
  let acc = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    acc += Math.min(0.25, (now - last) / 1000);
    last = now;
    while (acc >= STEP) {
      const cmd = readCommand(input, world);
      stepWorld(world, STEP, cmd);
      input.endStep();
      for (const event of world.events) audio.play(event);
      world.events.length = 0;
      acc -= STEP;
    }
    drawWorld(ctx, world);
    announce(world);
  }
  requestAnimationFrame(frame);
}

main();
