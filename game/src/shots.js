// The screenshot scenes behind ?shot=start|play|kitchen|escaped. Each one plays
// the real rules forward from a fresh world with a fixed seed, steered by the
// same autopilot a careful player uses, so every frame is what a real run
// looks like and the same seed always gives the same frame. Nothing here is
// staged art: the title shows the demo game, the play shots show a live run,
// the escaped shot shows a run that really reached the gate.
import { SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { autopilot, resetWorld, stepWorld } from './world.js';

const STEP = 1 / 60;
const START_SECONDS = 6; // title demo settles: turkey mid-run, farmer behind
const PLAY_SECONDS = 13; // farmyard chase, farmer close, corn mid-arc
const KITCHEN_SECONDS = 58; // deep into the kitchen: ovens + knives + speed
const ESCAPE_SECONDS = 200; // a full run to the Freedom Gate (autopilot)

function runSeconds(world, seconds, pilot) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (pilot) autopilot(world);
    stepWorld(world, STEP, null);
    if (world.screen === SCREEN_CAUGHT || world.screen === SCREEN_ESCAPED) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * start: title over a live demo run. play: farmyard, mid-chase. kitchen: the
 * kitchen at full speed, oven flames and a knife in flight. escaped: the
 * Freedom Gate burst and the score tally. Any other name is start.
 */
export function stageShot(name, world) {
  if (name === 'play') {
    resetWorld(world, 7, SCREEN_PLAY);
    world.demo = false;
    runSeconds(world, PLAY_SECONDS, true);
    return { screen: world.screen === SCREEN_CAUGHT ? SCREEN_CAUGHT : SCREEN_PLAY };
  }
  if (name === 'kitchen') {
    resetWorld(world, 21, SCREEN_PLAY);
    world.demo = false;
    // Run until the kitchen (1600 m), not for a fixed time: the early run is
    // slow, and a 58 s shot only reached 656 m — still the farmyard.
    let guard = 0;
    while (world.distance < 1750 && world.screen === SCREEN_PLAY && guard < 60 * 240) {
      autopilot(world);
      stepWorld(world, STEP, null);
      guard += 1;
    }
    return { screen: world.screen === SCREEN_CAUGHT ? SCREEN_CAUGHT : SCREEN_PLAY };
  }
  if (name === 'escaped') {
    resetWorld(world, 7, SCREEN_PLAY);
    world.demo = false;
    runSeconds(world, ESCAPE_SECONDS, true);
    // The autopilot is good, not perfect: if it was caught on the way, retry
    // with a kinder seed so the shot still shows the escape it promises.
    if (world.screen !== SCREEN_ESCAPED) {
      resetWorld(world, 42, SCREEN_PLAY);
      world.demo = false;
      runSeconds(world, ESCAPE_SECONDS, true);
    }
    return { screen: world.screen };
  }
  resetWorld(world, 7, SCREEN_TITLE);
  world.demo = true;
  runSeconds(world, START_SECONDS, true);
  world.screen = SCREEN_TITLE;
  return { screen: SCREEN_TITLE };
}
