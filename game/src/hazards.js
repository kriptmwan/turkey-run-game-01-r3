// Hazards and pickups: what the farm throws at the turkey, and what it rewards
// it with. Spawning is pattern-based with a seeded RNG: every obstacle is
// passable by exactly one of jump / slide / dash, and the gap after it is always
// wide enough to land. Pure logic — no drawing — so the playtest can run it.
import { GROUND_Y, KNIFE, OVEN, STAGES } from './config.js';
import { makeRng, pick, range } from './random.js';

// An obstacle the turkey must clear, with the move that clears it written on it.
export function makeObstacle(kind, x, stage) {
  const base = { kind, x, w: 60, passed: false, hitDone: false };
  if (kind === 'fence') return { ...base, w: 46, h: 92, y: GROUND_Y - 92, move: 'jump' };
  if (kind === 'haybale') return { ...base, w: 84, h: 74, y: GROUND_Y - 74, move: 'jump' };
  if (kind === 'branch') return { ...base, w: 96, h: 52, y: GROUND_Y - 118, move: 'slide' };
  if (kind === 'puddle') return { ...base, w: 120, h: 14, y: GROUND_Y - 14, move: 'jump' };
  if (kind === 'pitchfork') return { ...base, w: 40, h: 104, y: GROUND_Y - 104, move: 'jump' };
  if (kind === 'oven') return { ...base, w: 150, h: 150, y: GROUND_Y - 150, move: 'jump', flame: 0, telegraph: 0 };
  return { ...base, w: 46, h: 92, y: GROUND_Y - 92, move: 'jump' };
}

// A carving knife, thrown across the screen at head or ankle height. It is born
// in a telegraph state — glint + whistle for KNIFE.telegraph seconds — so the
// player always has time to react, even at top speed.
export function makeKnife(x, high, now) {
  return {
    kind: high ? 'knifeHigh' : 'knifeLow',
    x,
    y: high ? KNIFE.highY : KNIFE.lowY,
    w: 64,
    h: 16,
    thrownAt: now,
    flying: false,
    move: high ? 'slide' : 'jump',
  };
}

export function makePickup(kind, x, y) {
  return { kind, x, y, w: 40, h: 40, taken: false, bob: 0 };
}

export function makeHazardField(seed) {
  return {
    rng: makeRng(seed),
    obstacles: [],
    knives: [],
    pickups: [],
    scrolledSinceSpawn: 900, // px scrolled since the last pattern; first one comes soon
    nextGap: 500,
    lastMove: null, // the move the last pattern demanded: a jump pattern may only
    // be followed by another jump pattern — an airborne turkey cannot slide
    distance: 0,
  };
}

export function stageFor(distance) {
  for (const stage of STAGES) {
    if (distance >= stage.from && distance < stage.to) return stage;
  }
  return STAGES[STAGES.length - 1];
}

// The move each hazard demands: jump it, or slide under it.
function hazardMove(kind) {
  if (kind === 'branch' || kind === 'knifeHigh') return 'slide';
  return 'jump';
}

// Spawn one pattern just off the right edge of the screen. Patterns are
// hand-shaped, not random piles: a fence, then corn arcing over it; a branch,
// then a pie behind it. `now` is the run's clock, for knife telegraphs. The gap
// after a pattern is never shorter than the jump's airtime distance, so the
// turkey always lands before the next demand.
function spawnPattern(field, stage, now, speed) {
  const rng = field.rng;
  const kind = pick(rng, stage.hazards);
  const x = 1340 + range(rng, 0, 120);
  let created = null;
  if (kind === 'knifeHigh' || kind === 'knifeLow') {
    field.knives.push(makeKnife(x, kind === 'knifeHigh', now));
  } else {
    created = makeObstacle(kind, x, stage);
    field.obstacles.push(created);
  }
  // Corn arcs over jump obstacles so the jump is rewarded, not just survived.
  // (Only over the obstacle this pattern just made — never over a stale one.)
  if (created && (created.move === 'jump' || kind === 'oven')) {
    for (let i = 0; i < 3; i += 1) {
      field.pickups.push(makePickup('corn', created.x + created.w / 2 - 44 + i * 44, GROUND_Y - 190 + Math.abs(i - 1) * 34));
    }
  }
  // Rare treats, placed where a careful player looks: behind a branch, high up.
  const roll = rng();
  if (roll < 0.1) field.pickups.push(makePickup('pie', x + 190, GROUND_Y - 60));
  else if (roll < 0.22) field.pickups.push(makePickup('feather', x + 150, GROUND_Y - 250));
  else if (roll < 0.32) field.pickups.push(makePickup('pepper', x + 190, GROUND_Y - 60));
  const gap = range(rng, stage.spawnGap[0], stage.spawnGap[1]);
  field.lastMove = hazardMove(kind);
  // Never tighter than 1.25 s of travel: the turkey lands 0.48 s after a jump
  // obstacle and needs 0.3 s more to start its next move — and the spawn
  // jitter (±120 px) eats into the gap. A tighter gap made jump-then-slide
  // transitions unfair by a single frame; the playtest caught it.
  field.nextGap = Math.max(gap, speed * 1.25);
  field.scrolledSinceSpawn = 0;
}

export function updateHazards(field, dt, distance, speed, now) {
  field.distance = distance;
  const stage = stageFor(distance);
  field.scrolledSinceSpawn += speed * dt;
  if (field.scrolledSinceSpawn >= field.nextGap) {
    spawnPattern(field, stage, now, speed);
  }
  // The world scrolls: everything moves left by the distance the turkey ran.
  const dx = speed * dt;
  for (const ob of field.obstacles) ob.x -= dx;
  for (const k of field.knives) {
    if (!k.flying && now - k.thrownAt >= KNIFE.telegraph) k.flying = true;
    // A flying knife crosses at KNIFE.speed px PER SECOND — the * dt matters:
    // without it the knife teleports 620 px a frame and skips the turkey.
    k.x -= k.flying ? KNIFE.speed * dt : dx;
  }
  for (const p of field.pickups) {
    p.x -= dx;
    p.bob += dt * 4;
  }
  // Ovens cycle: glow, then a flame jet the turkey must time its jump over.
  for (const ob of field.obstacles) {
    if (ob.kind !== 'oven') continue;
    ob.flame += dt;
    const cycle = OVEN.telegraph + OVEN.flameTime;
    if (ob.flame > cycle) ob.flame = 0;
  }
  // Drop what has scrolled off the left edge.
  field.obstacles = field.obstacles.filter((o) => o.x + o.w > -80);
  field.knives = field.knives.filter((k) => k.x + k.w > -80);
  field.pickups = field.pickups.filter((p) => p.x + p.w > -80 && !p.taken);
}

// Is this oven's flame jet burning right now?
export function ovenFlameOn(obstacle) {
  if (obstacle.kind !== 'oven') return false;
  return obstacle.flame >= OVEN.telegraph;
}

export function obstacleHitbox(obstacle) {
  if (obstacle.kind === 'oven' && ovenFlameOn(obstacle)) {
    // The flame jet is the danger, and the oven body still is: the hitbox is
    // their union — body plus jet, from the grate's top to the ground.
    return { x: obstacle.x + 8, y: GROUND_Y - OVEN.flameHeight, w: obstacle.w - 16, h: OVEN.flameHeight };
  }
  // Forgiving boxes again: 8 px shaved off each side of the drawn shape, and
  // 12 px off the top — a heel clipping the top-back corner of a fence is a
  // near miss, not a hit. (The playtest caught a 0.2 px clip: the turkey's
  // heel grazed the fence's trailing edge while landing.)
  return { x: obstacle.x + 8, y: obstacle.y + 12, w: obstacle.w - 16, h: obstacle.h - 12 };
}

export function knifeHitbox(knife) {
  return { x: knife.x + 6, y: knife.y + 4, w: knife.w - 12, h: knife.h - 8 };
}

export function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
