// Gobble Dash — the game world: one run from the farmyard gate to the Freedom
// Gate. Holds the state machine (title / play / pause / caught / escaped),
// the score, the lives, the stages and every collision. The renderer draws
// this state; the input only feeds it. Pure logic — no DOM, no canvas — so the
// headless playtest can run whole games in Node.
import { CANVAS, FARMER, GROUND_Y, OVEN, RUN, STAGES, TURKEY_X } from './config.js';
import { makeTurkey, turkeyHitbox, turkeyIsInvincible, turkeyJump, turkeySlide, turkeyDash, turkeyTakeHit, updateTurkey } from './turkey.js';
import { makeFarmer, farmerGap, updateFarmer, farmerCloseIn } from './farmer.js';
import { makeHazardField, stageFor, updateHazards, ovenFlameOn, obstacleHitbox, knifeHitbox, boxesOverlap } from './hazards.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_CAUGHT = 'caught';
export const SCREEN_ESCAPED = 'escaped';

export function makeWorld(seed) {
  const world = {
    seed: seed || 1,
    screen: SCREEN_TITLE,
    time: 0,
    distance: 0, // metres run
    score: 0,
    scoreFloat: 0, // fractional metres, banked into score a point at a time
    lives: RUN.lives,
    stageIndex: 0,
    speed: RUN.startSpeed,
    turkey: makeTurkey(),
    farmer: makeFarmer(),
    field: makeHazardField(seed || 1),
    events: [], // sound + feedback cues for main.js to drain each frame
    demo: true, // title screen runs a demo game behind the card
    bestDistance: 0,
    caughtReason: '',
    stats: { jumps: 0, slides: 0, dashes: 0, corn: 0, stumbles: 0, knivesDodged: 0 },
  };
  return world;
}

export function resetWorld(world, seed, screen) {
  const fresh = makeWorld(seed);
  fresh.bestDistance = world.bestDistance;
  Object.assign(world, fresh);
  world.screen = screen || SCREEN_TITLE;
  world.demo = world.screen === SCREEN_TITLE;
}

function currentStage(world) {
  return stageFor(world.distance);
}

function effectiveSpeed(world) {
  let speed = Math.min(RUN.maxSpeed, RUN.startSpeed + world.distance * RUN.speedRamp);
  if (world.turkey.stumbleTimer > 0) speed *= 0.55; // a stumble slows the run
  if (world.turkey.dashing) speed *= 1.75;
  if (world.turkey.pepperTimer > 0) speed *= 1.4;
  return speed;
}

// The autopilot: plays the game by looking ahead, the way a careful player
// would. It drives the title-screen demo and the deterministic screenshots,
// and it is the yardstick the playtest measures the game's fairness with.
export function autopilot(world) {
  const t = world.turkey;
  const speed = effectiveSpeed(world);
  if (t.stumbleTimer > 0) return;
  // The farmer is too close: dash away if we can.
  if (farmerGap(world.farmer) < 70 && t.dashCooldown <= 0 && t.onGround) {
    turkeyDash(t);
    world.stats.dashes += 1;
    world.events.push('dash');
    return;
  }
  // Nearest danger ahead of the turkey.
  let threat = null;
  let threatDist = Infinity;
  for (const ob of world.field.obstacles) {
    const d = ob.x - (TURKEY_X + 74);
    if (d >= -20 && d < threatDist) {
      threat = { move: ob.move, d, kind: ob.kind, ob };
      threatDist = d;
    }
  }
  for (const k of world.field.knives) {
    if (!k.flying) continue;
    const d = k.x - (TURKEY_X + 74);
    if (d >= -20 && d < threatDist) {
      threat = { move: k.move, d, kind: k.kind };
      threatDist = d;
    }
  }
  if (!threat) return;
  // Jump LATE, not early: the jump's apex (0.39 s) should meet the obstacle
  // as it passes under the turkey. Jumping early leaves the turkey descending
  // onto the obstacle's trailing edge — the playtest caught exactly that.
  // The oven is wide (150 px), so its jump is later still: the whole crossing
  // must fit inside the high part of the jump, above the 150 px flame.
  // A slide starts later than a jump: the slide lasts 0.75 s and must still
  // be down when the branch's trailing edge passes overhead.
  const react =
    threat.move === 'slide' ? speed * 0.2 : threat.kind === 'oven' ? speed * 0.23 : speed * 0.3;
  // The oven is a jump like any fence — its body is 150 px tall and the flame
  // jet reaches 170, both under the jump's 200 px apex — so the same late jump
  // clears body and flame together. (An earlier version only jumped when the
  // flame was lit, and ran straight into the cold oven.)
  if (threat.d > react) return;
  if (threat.move === 'jump' && t.onGround) {
    turkeyJump(t);
    world.stats.jumps += 1;
    world.events.push('jump');
  } else if (threat.move === 'slide' && t.onGround && !t.sliding) {
    turkeySlide(t);
    world.stats.slides += 1;
  }
}

function resolveCollisions(world) {
  const t = world.turkey;
  const box = turkeyHitbox(t);
  for (const ob of world.field.obstacles) {
    if (ob.hitDone) continue;
    if (ob.x + ob.w < TURKEY_X) {
      if (!ob.passed) {
        ob.passed = true;
        world.score += 10; // cleared it cleanly
      }
      continue;
    }
    if (boxesOverlap(box, obstacleHitbox(ob))) {
      if (turkeyIsInvincible(t)) {
        ob.hitDone = true; // ploughed through while invincible
        continue;
      }
      ob.hitDone = true;
      world.stats.stumbles += 1;
      if (turkeyTakeHit(t)) {
        world.lives -= 1;
        world.events.push('hurt');
        if (world.lives <= 0) {
          world.caughtReason = ob.kind === 'oven' ? 'roasted' : 'tripped';
          endCaught(world);
          return;
        }
      }
    }
  }
  for (const k of world.field.knives) {
    if (!k.flying || k.hitDone) continue;
    if (k.x + k.w < TURKEY_X && !k.passed) {
      k.passed = true;
      world.score += 10;
      world.stats.knivesDodged += 1;
      continue;
    }
    if (boxesOverlap(box, knifeHitbox(k))) {
      if (turkeyIsInvincible(t)) {
        k.hitDone = true;
        continue;
      }
      k.hitDone = true;
      world.stats.stumbles += 1;
      if (turkeyTakeHit(t)) {
        world.lives -= 1;
        world.events.push('hurt');
        if (world.lives <= 0) {
          world.caughtReason = 'carved';
          endCaught(world);
          return;
        }
      }
    }
  }
  for (const p of world.field.pickups) {
    if (p.taken) continue;
    if (boxesOverlap(box, { x: p.x, y: p.y, w: p.w, h: p.h })) {
      p.taken = true;
      if (p.kind === 'corn') {
        world.score += RUN.cornScore;
        world.stats.corn += 1;
        world.events.push('corn');
      } else if (p.kind === 'feather') {
        t.hasFeather = true;
        world.events.push('feather');
      } else if (p.kind === 'pie') {
        world.lives = Math.min(4, world.lives + 1);
        world.events.push('corn');
      } else if (p.kind === 'pepper') {
        t.pepperTimer = 3.0;
        world.events.push('feather');
      }
    }
  }
}

function endCaught(world) {
  world.screen = SCREEN_CAUGHT;
  world.events.push('caught');
  if (world.distance > world.bestDistance) world.bestDistance = world.distance;
}

function endEscaped(world) {
  world.screen = SCREEN_ESCAPED;
  world.score += RUN.escapeScore;
  world.events.push('escaped');
  if (world.distance > world.bestDistance) world.bestDistance = world.distance;
}

// One fixed step of the run. `input` may be null (demo / autopilot mode).
export function stepWorld(world, dt, input) {
  world.time += dt;
  if (world.screen === SCREEN_PAUSE) return;

  if (world.screen === SCREEN_TITLE) {
    // Attract mode: the demo turkey runs behind the title card. It cannot be
    // caught and its score does not count; reaching the gate restarts the demo.
    autopilot(world);
    runPlayStep(world, dt, true);
    if (world.screen !== SCREEN_TITLE) resetWorld(world, world.seed + 1, SCREEN_TITLE);
    return;
  }

  if (world.screen === SCREEN_CAUGHT || world.screen === SCREEN_ESCAPED) {
    // The farmer closes in for the grab while the end card is up.
    if (world.screen === SCREEN_CAUGHT) farmerCloseIn(world.farmer, dt);
    updateTurkey(world.turkey, dt, 0);
    return;
  }

  // Playing.
  if (input) {
    if (input.jumpPressed || input.clicked) {
      if (turkeyJump(world.turkey)) {
        world.stats.jumps += 1;
        world.events.push('jump');
      }
    }
    if (input.slidePressed) {
      if (turkeySlide(world.turkey)) world.stats.slides += 1;
    }
    if (input.dashPressed) {
      if (turkeyDash(world.turkey)) {
        world.stats.dashes += 1;
        world.events.push('dash');
      }
    }
  }
  runPlayStep(world, dt, false);
}

function runPlayStep(world, dt, demo) {
  const speed = effectiveSpeed(world);
  world.speed = speed;
  world.distance += (speed * dt) / 40; // 40 px = 1 metre
  world.scoreFloat += (speed * dt) / 40; // a point a metre, on top of pickups
  const whole = Math.floor(world.scoreFloat);
  if (whole > 0) {
    world.score += whole;
    world.scoreFloat -= whole;
  }

  // Stage changes: the farmer gets faster, the palette changes, bonus points.
  const stage = currentStage(world);
  const idx = STAGES.indexOf(stage);
  if (idx !== world.stageIndex) {
    world.stageIndex = idx;
    world.farmer.speed = stage.farmerSpeed;
    if (!demo) {
      world.score += RUN.stageScore;
      world.events.push('stage');
    }
  }

  updateTurkey(world.turkey, dt, speed);
  updateFarmer(world.farmer, dt, world.turkey.stumbleTimer > 0, speed, world.turkey.dashing);
  updateHazards(world.field, dt, world.distance, speed, world.time);

  // The farmer's lunge tell is the alarm the player hears — once per lunge.
  if (world.farmer.state === 'tell' && world.prevFarmerState !== 'tell') {
    world.events.push('alarm');
  }
  world.prevFarmerState = world.farmer.state;
  if (world.farmer.state === 'celebrate' && world.screen === SCREEN_PLAY) {
    world.caughtReason = 'grabbed';
    endCaught(world);
    return;
  }

  if (!demo) resolveCollisions(world);
  else {
    // Demo mode: the turkey never takes damage, so the title always shows a
    // living run — but the farmer still chases, so the scene stays honest.
    if (farmerGap(world.farmer) <= 12) world.farmer.x = 60;
  }

  if (world.distance >= RUN.baseDistance && world.screen === SCREEN_PLAY) {
    endEscaped(world);
  }
}

export function startRun(world, seed) {
  resetWorld(world, seed || Math.floor(Math.random() * 100000) + 1, SCREEN_PLAY);
  world.demo = false;
}

export function pauseGame(world) {
  if (world.screen === SCREEN_PLAY) world.screen = SCREEN_PAUSE;
}

export function resumeGame(world) {
  if (world.screen === SCREEN_PAUSE) world.screen = SCREEN_PLAY;
}
