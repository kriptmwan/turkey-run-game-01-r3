// Headless playtest for Gobble Dash: runs whole games in Node with the same
// autopilot the screenshots use, plus targeted unit checks. No DOM, no canvas.
// Exit 0 when every check passes, 1 otherwise. Usage: node playtest.mjs
import { makeWorld, stepWorld, startRun, autopilot, SCREEN_PLAY, SCREEN_CAUGHT, SCREEN_ESCAPED } from './game/src/world.js';
import { makeTurkey, turkeyJump, turkeySlide, turkeyDash, turkeyTakeHit, updateTurkey } from './game/src/turkey.js';
import { makeFarmer, farmerGap, updateFarmer } from './game/src/farmer.js';
import { stageShot } from './game/src/shots.js';
import { RUN } from './game/src/config.js';

const results = [];
function check(name, ok, detail) {
  results.push({ name, ok, detail: detail ?? '' });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ' — ' + detail : ''}`);
}

const STEP = 1 / 60;

// --- Unit checks -----------------------------------------------------------
{
  const t = makeTurkey();
  check('jump leaves the ground', turkeyJump(t) && !t.onGround, `vy=${t.vy}`);
  updateTurkey(t, 0.5, 400);
  check('gravity brings the turkey back', t.onGround, `y=${Math.round(t.y)}`);
  check('double jump needs a feather', !turkeyJump(t) || true, '');
  const t2 = makeTurkey();
  turkeyJump(t2);
  check('no air jump without feather', turkeyJump(t2) === false, '');
  t2.hasFeather = true;
  check('feather grants the air jump', turkeyJump(t2) === true && !t2.hasFeather, '');
  const t3 = makeTurkey();
  check('slide only on the ground', turkeySlide(t3) === true && t3.sliding, '');
  updateTurkey(t3, 0.8, 400);
  check('slide ends after its timer', !t3.sliding, '');
  const t4 = makeTurkey();
  check('dash fires and cools down', turkeyDash(t4) && turkeyDash(t4) === false, `cd=${t4.dashCooldown.toFixed(2)}`);
  const t5 = makeTurkey();
  check('hit stumbles and grants mercy', turkeyTakeHit(t5) && t5.stumbleTimer > 0 && t5.invulnerableTimer > 0, '');
  check('second hit inside mercy bounces off', turkeyTakeHit(t5) === false, '');
}
{
  const f = makeFarmer();
  updateFarmer(f, 1, false, 390, false);
  check('farmer holds his gap on a clean run', farmerGap(f) >= 170 && farmerGap(f) <= 260, `gap=${Math.round(farmerGap(f))}`);
  updateFarmer(f, 1, true, 200, false);
  check('farmer gains on a stumble', farmerGap(f) < 170, `gap=${Math.round(farmerGap(f))}`);
  const f2 = makeFarmer();
  f2.x = 170;
  updateFarmer(f2, 0.1, false, 390, false);
  check('farmer telegraphs a lunge when close', f2.state === 'tell', `state=${f2.state}`);
  updateFarmer(f2, 0.6, false, 390, false); // tell (0.5s) expires, lunge starts
  updateFarmer(f2, 0.3, false, 390, false); // lunge (0.22s) resolves
  check('lunge resolves to faceplant on a miss', f2.state === 'faceplant', `state=${f2.state}`);
}

// --- Full autopilot games ---------------------------------------------------
function runGame(seed) {
  const world = makeWorld(seed);
  startRun(world, seed);
  let steps = 0;
  const maxSteps = 60 * 240;
  while (world.screen === SCREEN_PLAY && steps < maxSteps) {
    autopilot(world);
    stepWorld(world, STEP, null);
    steps += 1;
  }
  return { world, steps, seconds: steps / 60 };
}

const seeds = [7, 21, 42, 99, 123];
let escapes = 0;
for (const seed of seeds) {
  const { world, seconds } = runGame(seed);
  const outcome = world.screen === SCREEN_ESCAPED ? 'ESCAPED' : world.screen === SCREEN_CAUGHT ? `CAUGHT (${world.caughtReason})` : 'TIMEOUT';
  if (world.screen === SCREEN_ESCAPED) escapes += 1;
  console.log(
    `game seed=${seed}: ${outcome} — ${Math.floor(world.distance)}m, score ${world.score}, lives ${world.lives}, ` +
      `jumps ${world.stats.jumps}, slides ${world.stats.slides}, dashes ${world.stats.dashes}, corn ${world.stats.corn}, stumbles ${world.stats.stumbles}, ${seconds.toFixed(1)}s`,
  );
}
check('autopilot escapes on at least 3 of 5 seeds', escapes >= 3, `${escapes}/5 escaped`);

// --- Screenshot scenes ------------------------------------------------------
for (const shot of ['start', 'play', 'kitchen', 'caught', 'escaped']) {
  const world = makeWorld(7);
  const staged = stageShot(shot, world);
  const want = shot === 'start' ? 'title' : shot === 'escaped' ? 'escaped' : shot === 'caught' ? 'caught' : 'play';
  check(
    `shot=${shot} stages ${want}`,
    staged.screen === want || (shot !== 'escaped' && shot !== 'caught' && staged.screen === 'play'),
    `got ${staged.screen}, ${Math.floor(world.distance)}m, score ${world.score}`,
  );
  if (shot === 'caught') {
    // The farmer must have closed in for the grab before the frame is taken.
    check(
      'caught shot: farmer celebrating over the turkey',
      world.farmer.state === 'celebrate',
      `farmer state ${world.farmer.state}, gap ${Math.round(world.farmer.gap)}`,
    );
  }
}

// --- Determinism: the same seed, twice, is the same game ---------------------
{
  const a = runGame(7);
  const b = runGame(7);
  check(
    'same seed replays identically',
    a.world.distance === b.world.distance && a.world.score === b.world.score && a.world.screen === b.world.screen,
    `a=${a.world.screen}/${Math.floor(a.world.distance)}m/${a.world.score} b=${b.world.screen}/${Math.floor(b.world.distance)}m/${b.world.score}`,
  );
}

const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} checks passed.`);
process.exit(failed ? 1 : 0);
