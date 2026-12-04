# Starfall Survey

[![make.fun bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/baladeirax/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/baladeirax/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

**Starfall Survey** is a complete, original 2D space exploration game for the
[make.fun bounty "Make the best space exploration game"](https://make.fun/bounty/best-space-exploration-game-20261204-1200).
It plays offline in a desktop browser from its own static files — no network,
no libraries, just canvas and a little synthesized sound.

## The game

Pilot the survey ship **SS Wayfinder** across a seeded star map of seven named
places: home port **Aurelia Prime**, volcanic **Emberfall**, crystal
**Glassfall**, ocean world **Brine Maw**, ringed **Kestrel's Rest**, the
derelict **Hollow Choir**, and the wormhole **Nadir Gate**.

Every route is a decision. Fuel burns while you thrust, and the mission ends
at Sol 12 — so scan a world to learn what it holds *before* you spend fuel
landing on it. A landing can find a fuel cache, a rich ore vein, an ancient
relic, a free Ion Drive or Long Scanner, a trade cache — or a solar flare scar
that burns fuel. Chart the Nadir Gate and you can jump the route between the
gate and home. Sell ore at Aurelia Prime, buy fuel and upgrades, and survey
all six sites before the window closes.

Visible in every frame: the ship on the star map, the named planets, your
fuel / ore / credits, and the discovery log recording everything found.

## How to play

| Input | Does |
| --- | --- |
| WASD / arrow keys | Thrust (with drift — velocity decays slowly) |
| S | Scan the nearest site in range |
| L | Land on the nearest site |
| G | Jump the charted gate route (near the gate or home) |
| 1–5 | Trade at Aurelia Prime (sell ore, buy fuel, buy upgrades) |
| Esc | Undock / close the trade panel |
| Click a planet | Fly there (autopilot); click empty space to cancel |
| Enter / R | Launch / fly again after the mission ends |

## Run it locally

```sh
node serve.ts
# open http://localhost:8080
```

Screenshots are deterministic scenes of the real game, staged from the same
seed: `shots.json` lists them (`?shot=start|play|discovery|end&seed=1`).

## Hand-in

`main.ts` (Node 22) copies `game/` and `screenshots/` to the output directory
(`MAKEFUN_OUTPUT_DIR` outside the grader) and writes `dossier.json` there with
the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Source is split into files with one clear job each under `game/src/`:
`config.js` (tuning, places, prices), `random.js` (seeded RNG),
`input.js` (keyboard + mouse), `world.js` (the rules), `render.js` (all
drawing), `audio.js` (synthesized sounds), `shots.js` (deterministic
screenshot scenes), `main.js` (boot and the game loop).
