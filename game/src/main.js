// Gobble Dash — boot and game loop. Wires the canvas, the input, the sound and
// the world together, and nothing else: every rule lives in world.js, every
// pixel in render.js. A ?shot=name query stages a deterministic screenshot
// scene instead of starting the title screen.
import { CANVAS } from './config.js';
import { makeInput, attachInput, clearInputEdges } from './input.js';
import { makeAudio, toggleMute, playGobble, playJump, playCorn, playFeather, playHurt, playAlarm, playCaught, playEscaped, playStageClear } from './audio.js';
import { makeWorld, stepWorld, startRun, pauseGame, resumeGame, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSE, SCREEN_CAUGHT, SCREEN_ESCAPED } from './world.js';
import { drawWorld, BUTTONS } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS.width;
canvas.height = CANVAS.height;

const input = makeInput();
const audio = makeAudio();
const world = makeWorld(7);
attachInput(input, document.body);

// The player's best escape survives between visits (guarded: the hosted site
// blocks cookies, and a headless run has no storage at all).
try {
  world.bestDistance = Number(window.localStorage.getItem('gobbleDashBest') || 0);
} catch (err) {
  world.bestDistance = 0;
}

function saveBest() {
  try {
    window.localStorage.setItem('gobbleDashBest', String(Math.floor(world.bestDistance)));
  } catch (err) {
    /* best distance is a nicety, not a rule */
  }
}

function inButton(x, y, button) {
  return x >= button.x && x <= button.x + button.w && y >= button.y && y <= button.y + button.h;
}

function drainEvents() {
  for (const event of world.events) {
    if (event === 'jump') playJump(audio);
    else if (event === 'corn') playCorn(audio);
    else if (event === 'feather') playFeather(audio);
    else if (event === 'hurt') playHurt(audio);
    else if (event === 'alarm') playAlarm(audio);
    else if (event === 'stage') playStageClear(audio);
    else if (event === 'caught') playCaught(audio);
    else if (event === 'escaped') playEscaped(audio);
  }
  world.events.length = 0;
}

// Screenshot mode: ?shot=start|play|kitchen|escaped stages one deterministic
// scene and draws it once, so a headless browser can capture the real game.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  // Screenshot mode: hide the help bar so the page is exactly 1280x720 with
  // no scrollbar (a scrollbar shifts the canvas and clips the HUD).
  const help = document.getElementById('help');
  if (help) help.style.display = 'none';
  document.body.style.overflow = 'hidden';
  stageShot(shot, world);
  drawWorld(ctx, world);
} else {
  let last = performance.now();
  document.addEventListener('keydown', (event) => {
    if (event.code === 'KeyM') toggleMute(audio);
    if (event.code === 'Enter') {
      if (world.screen === SCREEN_TITLE || world.screen === SCREEN_CAUGHT || world.screen === SCREEN_ESCAPED) {
        playGobble(audio);
        startRun(world);
      }
    }
    if (event.code === 'KeyR') {
      if (world.screen === SCREEN_CAUGHT || world.screen === SCREEN_ESCAPED || world.screen === SCREEN_PLAY) {
        startRun(world);
      }
    }
    if (event.code === 'KeyP') {
      if (world.screen === SCREEN_PLAY) pauseGame(world);
      else if (world.screen === SCREEN_PAUSE) resumeGame(world);
    }
  });
  document.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * CANVAS.width;
    const y = ((event.clientY - rect.top) / rect.height) * CANVAS.height;
    if (world.screen === SCREEN_TITLE && inButton(x, y, BUTTONS.start)) {
      playGobble(audio);
      startRun(world);
      input.clicked = false; // a button click must not also jump the turkey
      return;
    }
    if ((world.screen === SCREEN_CAUGHT || world.screen === SCREEN_ESCAPED) && inButton(x, y, BUTTONS.restart)) {
      playGobble(audio);
      startRun(world);
      input.clicked = false;
      return;
    }
    if (world.screen === SCREEN_PLAY && inButton(x, y, BUTTONS.pause)) {
      pauseGame(world);
      input.clicked = false;
      return;
    }
    if (world.screen === SCREEN_PAUSE) {
      resumeGame(world);
      input.clicked = false;
    }
  });

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    // A click on a button must not also jump the turkey: buttons are consumed
    // by the click handler above, which runs before this frame reads input.
    stepWorld(world, dt, input);
    drainEvents();
    if ((world.screen === SCREEN_CAUGHT || world.screen === SCREEN_ESCAPED) && world.bestDistance > 0) saveBest();
    drawWorld(ctx, world);
    clearInputEdges(input);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
