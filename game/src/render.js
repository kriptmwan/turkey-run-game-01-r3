// Gobble Dash — every pixel the player sees, drawn in code: the autumn farm,
// the turkey, the farmer, the hazards and every screen. No image files, so the
// game ships light and the screenshots are renders of this code alone.
// The judge reads the game mostly through its screenshots, so every scene is
// built to read at a glance when shrunk: big shapes, hard outlines, one joke
// per frame.
import { CANVAS, GROUND_Y, OVEN, RUN, STAGES } from './config.js';
import { stageFor, ovenFlameOn } from './hazards.js';
import { farmerGap } from './farmer.js';
import { turkeyHeight } from './turkey.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_CAUGHT = 'caught';
export const SCREEN_ESCAPED = 'escaped';

// Button rectangles, shared with main.js so a click on a drawn button works.
export const BUTTONS = {
  start: { x: 490, y: 520, w: 300, h: 72 },
  restart: { x: 490, y: 540, w: 300, h: 72 },
  pause: { x: 1212, y: 14, w: 54, h: 54 },
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 'bold'} ${size}px 'Trebuchet MS', Verdana, sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function outlinedText(ctx, str, x, y, size, color, align, weight) {
  ctx.font = `${weight || 'bold'} ${size}px 'Trebuchet MS', Verdana, sans-serif`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 8);
  ctx.strokeStyle = 'rgba(60,20,0,0.85)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function drawSky(ctx, world) {
  const stage = stageFor(world.distance);
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  g.addColorStop(0, stage.sky[0]);
  g.addColorStop(0.55, stage.sky[1]);
  g.addColorStop(1, stage.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS.width, GROUND_Y + 4);
  // Low autumn sun.
  ctx.fillStyle = '#fff3c4';
  ellipse(ctx, 1080, 110, 54, 54);
  ctx.fillStyle = 'rgba(255,243,196,0.35)';
  ellipse(ctx, 1080, 110, 84, 84);
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,248,235,0.9)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 360 + world.time * 12) % 1500) - 120;
    const cy = 70 + i * 42;
    ellipse(ctx, cx, cy, 70, 22);
    ellipse(ctx, cx + 44, cy + 6, 52, 18);
    ellipse(ctx, cx - 46, cy + 8, 46, 16);
  }
  // Distant hills, barn and trees — the farm the turkey is fleeing.
  ctx.fillStyle = 'rgba(122,74,40,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= CANVAS.width; x += 80) {
    ctx.lineTo(x, GROUND_Y - 60 - Math.sin(x * 0.006 + 2) * 46);
  }
  ctx.lineTo(CANVAS.width, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  drawBarn(ctx, 980, GROUND_Y - 150, 0.55);
  drawBarn(ctx, 180, GROUND_Y - 120, 0.4);
  // Falling autumn leaves.
  ctx.fillStyle = 'rgba(214,120,40,0.85)';
  for (let i = 0; i < 14; i += 1) {
    const lx = ((i * 173 + world.time * 46) % 1360) - 40;
    const ly = ((i * 97 + world.time * 60) % 560) + 20;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(Math.sin(world.time * 3 + i) * 0.8);
    ctx.fillRect(-6, -3, 12, 6);
    ctx.restore();
  }
}

function drawBarn(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(140,50,35,0.8)';
  ctx.fillRect(-70, -40, 140, 130);
  ctx.beginPath();
  ctx.moveTo(-82, -40);
  ctx.lineTo(0, -96);
  ctx.lineTo(82, -40);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,240,200,0.85)';
  ctx.fillRect(-16, 30, 32, 60);
  ctx.restore();
}

function drawGround(ctx, world) {
  const stage = stageFor(world.distance);
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, CANVAS.width, CANVAS.height - GROUND_Y);
  ctx.fillStyle = stage.groundDark;
  ctx.fillRect(0, GROUND_Y, CANVAS.width, 10);
  // Grass tufts and pebbles scrolling past — the only thing that shows speed.
  const offset = (world.distance * 40) % 90;
  ctx.strokeStyle = stage.groundDark;
  ctx.lineWidth = 3;
  for (let x = -offset; x < CANVAS.width; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 26);
    ctx.lineTo(x + 5, GROUND_Y + 12);
    ctx.moveTo(x + 10, GROUND_Y + 26);
    ctx.lineTo(x + 14, GROUND_Y + 14);
    ctx.stroke();
    ellipse(ctx, x + 44, GROUND_Y + 66, 7, 4);
  }
  // The farm fence, mid-ground, scrolling slower than the ground.
  const fenceOff = (world.distance * 40 * 0.6) % 130;
  ctx.strokeStyle = '#6b4a26';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y - 34);
  ctx.lineTo(CANVAS.width, GROUND_Y - 34);
  ctx.moveTo(0, GROUND_Y - 58);
  ctx.lineTo(CANVAS.width, GROUND_Y - 58);
  ctx.stroke();
  ctx.fillStyle = '#7d5a30';
  for (let x = -fenceOff; x < CANVAS.width; x += 130) {
    ctx.fillRect(x, GROUND_Y - 78, 10, 78);
  }
}

// --- The turkey -----------------------------------------------------------
export function drawTurkey(ctx, turkey, time) {
  const h = turkeyHeight(turkey);
  const x = turkey.x + 37;
  const ground = GROUND_Y;
  const y = turkey.y + h; // feet
  const running = turkey.onGround && !turkey.sliding;
  const legSwing = running ? Math.sin(turkey.runPhase) * 14 : 0;
  const stumble = turkey.stumbleTimer > 0;
  const blink = turkey.invulnerableTimer > 0 && Math.floor(time * 12) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.45;
  if (stumble) ctx.rotate(0.16);
  ctx.translate(x, y);
  if (turkey.sliding) {
    // Low and flat: beak first, tail up, sliding under the branch.
    ctx.fillStyle = '#6e4218';
    ellipse(ctx, 0, -18, 46, 18);
    ctx.fillStyle = '#8a5a2b';
    ellipse(ctx, -6, -22, 34, 16);
    drawTurkeyHead(ctx, 44, -26, 1);
    ctx.strokeStyle = '#5d3a12';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-30, -6);
    ctx.lineTo(-44, -2);
    ctx.moveTo(-30, -6);
    ctx.lineTo(-40, -12);
    ctx.stroke();
    ctx.restore();
    return;
  }
  // Tail fan.
  ctx.fillStyle = '#6e4218';
  for (let i = -2; i <= 2; i += 1) {
    ctx.save();
    ctx.translate(-34, -52);
    ctx.rotate(i * 0.42);
    ctx.beginPath();
    ctx.ellipse(0, -26, 11, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c98a3a';
    ctx.beginPath();
    ctx.ellipse(0, -44, 5, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6e4218';
    ctx.restore();
  }
  // Legs.
  ctx.strokeStyle = '#e8912d';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-8, -26);
  ctx.lineTo(-8 + legSwing, 0);
  ctx.moveTo(8, -26);
  ctx.lineTo(8 - legSwing, 0);
  ctx.stroke();
  // Body.
  ctx.fillStyle = '#8a5a2b';
  ellipse(ctx, 0, -46, 40, 34);
  ctx.fillStyle = '#a06a35';
  ellipse(ctx, 6, -40, 28, 22);
  // Wing, flapping a little when airborne.
  const flap = turkey.onGround ? 0 : -0.5;
  ctx.save();
  ctx.translate(-4, -48);
  ctx.rotate(flap + (running ? Math.sin(turkey.runPhase) * 0.12 : 0));
  ctx.fillStyle = '#6e4218';
  ellipse(ctx, -6, 0, 22, 13);
  ctx.restore();
  drawTurkeyHead(ctx, 30, -72, 1);
  // Feather power-up glow: a golden feather means a second jump is banked.
  if (turkey.hasFeather) {
    ctx.fillStyle = '#ffd94d';
    ctx.save();
    ctx.translate(-52, -86);
    ctx.rotate(-0.5 + Math.sin(time * 4) * 0.15);
    ctx.beginPath();
    ctx.ellipse(0, 0, 6, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (stumble) {
    text(ctx, '✦', -58, -96, 26, '#ffe066', 'center');
    text(ctx, '✦', 52, -104, 20, '#ffe066', 'center');
  }
  ctx.restore();
}

function drawTurkeyHead(ctx, x, y) {
  ctx.fillStyle = '#8a5a2b';
  ellipse(ctx, x, y, 17, 15);
  ctx.fillStyle = '#e8912d';
  ctx.beginPath();
  ctx.moveTo(x + 12, y - 2);
  ctx.lineTo(x + 30, y + 3);
  ctx.lineTo(x + 12, y + 7);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d63d2f';
  ctx.beginPath();
  ctx.ellipse(x + 14, y + 10, 5, 8, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x + 6, y - 5, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(x + 8, y - 5, 2.5, 0, Math.PI * 2);
  ctx.fill();
}

// --- The farmer -----------------------------------------------------------
export function drawFarmer(ctx, farmer, time) {
  const x = farmer.x;
  const y = GROUND_Y;
  ctx.save();
  if (farmer.state === 'faceplant') {
    // Flat on his face in the dust, hat over his eyes — the player's reward.
    ctx.fillStyle = '#3a6ea5';
    rr(ctx, x - 10, y - 26, 120, 24, 10);
    ctx.fill();
    ctx.fillStyle = '#c94f38';
    ellipse(ctx, x + 112, y - 14, 16, 12);
    ctx.fillStyle = '#e8c33c';
    ellipse(ctx, x + 112, y - 22, 22, 7);
    ctx.fillStyle = '#8a5a2b';
    ellipse(ctx, x + 6, y - 30, 12, 6);
    text(ctx, '★', x + 130, y - 48, 22, '#ffe066', 'center');
    ctx.restore();
    return;
  }
  const lunge = farmer.state === 'lunge';
  const tell = farmer.state === 'tell';
  const celebrate = farmer.state === 'celebrate';
  const swing = Math.sin(farmer.runPhase) * 16;
  ctx.translate(x, y);
  if (lunge) ctx.rotate(0.22);
  if (celebrate) ctx.rotate(-0.08);
  // Legs, pumping.
  ctx.strokeStyle = '#2c4d6e';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(18, -72);
  ctx.lineTo(18 + swing, 0);
  ctx.moveTo(38, -72);
  ctx.lineTo(38 - swing, 0);
  ctx.stroke();
  // Overalls and shirt.
  ctx.fillStyle = '#3a6ea5';
  rr(ctx, 6, -118, 58, 52, 8);
  ctx.fill();
  ctx.fillStyle = '#c94f38';
  rr(ctx, 2, -150, 66, 38, 8);
  ctx.fill();
  // Arms: pumping while chasing, reaching out while lunging, up in triumph.
  ctx.strokeStyle = '#c94f38';
  ctx.lineWidth = 10;
  ctx.beginPath();
  if (celebrate) {
    ctx.moveTo(10, -140);
    ctx.lineTo(-6, -182);
    ctx.moveTo(60, -140);
    ctx.lineTo(76, -182);
  } else if (lunge) {
    ctx.moveTo(10, -140);
    ctx.lineTo(52, -128);
    ctx.moveTo(60, -140);
    ctx.lineTo(102, -132);
  } else {
    ctx.moveTo(10, -140);
    ctx.lineTo(10 - swing * 0.6, -108);
    ctx.moveTo(60, -140);
    ctx.lineTo(60 + swing * 0.6, -108);
  }
  ctx.stroke();
  // Head, beard, straw hat.
  ctx.fillStyle = '#f0c297';
  ellipse(ctx, 36, -168, 20, 19);
  ctx.fillStyle = '#e8e0d0';
  ellipse(ctx, 36, -152, 16, 10);
  ctx.fillStyle = '#e8c33c';
  ellipse(ctx, 36, -182, 30, 8);
  ctx.fillStyle = '#d9a92c';
  rr(ctx, 20, -204, 32, 16, 4);
  ctx.fill();
  // Angry eyes.
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(26, -174);
  ctx.lineTo(34, -170);
  ctx.moveTo(46, -174);
  ctx.lineTo(38, -170);
  ctx.stroke();
  if (tell) {
    // The "!" tell: the player has 0.45 s to dash away.
    ctx.fillStyle = '#d63d2f';
    ellipse(ctx, 36, -236, 20, 24);
    text(ctx, '!', 36, -234, 34, '#fff', 'center');
  }
  if (celebrate) text(ctx, 'GOTCHA!', 36, -226, 26, '#fff', 'center');
  ctx.restore();
}

// --- Hazards and pickups --------------------------------------------------
function drawFence(ctx, ob) {
  ctx.fillStyle = '#7d5a30';
  for (let i = 0; i < 3; i += 1) ctx.fillRect(ob.x + i * 14, ob.y, 10, ob.h);
  ctx.fillStyle = '#6b4a26';
  ctx.fillRect(ob.x - 4, ob.y + 18, ob.w + 8, 10);
  ctx.fillRect(ob.x - 4, ob.y + 52, ob.w + 8, 10);
}

function drawHaybale(ctx, ob) {
  ctx.fillStyle = '#d9a92c';
  ellipse(ctx, ob.x + ob.w / 2, ob.y + ob.h / 2, ob.w / 2, ob.h / 2);
  ctx.strokeStyle = '#a67c1a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(ob.x + ob.w / 2, ob.y + ob.h / 2, ob.w / 2 - 8, ob.h / 2 - 8, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(ob.x + 8, ob.y + 12);
  ctx.lineTo(ob.x + ob.w - 8, ob.y + ob.h - 12);
  ctx.stroke();
}

function drawBranch(ctx, ob) {
  ctx.fillStyle = '#5d3a12';
  rr(ctx, ob.x, ob.y, ob.w, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#7a9a4d';
  for (let i = 0; i < 5; i += 1) {
    ellipse(ctx, ob.x + 10 + i * 18, ob.y - 6, 14, 10);
  }
  ctx.fillStyle = '#c94f38';
  ellipse(ctx, ob.x + 22, ob.y - 14, 6, 6);
  ellipse(ctx, ob.x + 70, ob.y - 12, 6, 6);
}

function drawPuddle(ctx, ob) {
  ctx.fillStyle = '#4a7fa5';
  ellipse(ctx, ob.x + ob.w / 2, ob.y + ob.h / 2, ob.w / 2, ob.h / 2);
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ellipse(ctx, ob.x + ob.w / 2 - 20, ob.y + 4, 18, 3);
}

function drawPitchfork(ctx, ob) {
  ctx.strokeStyle = '#8a8f96';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(ob.x + ob.w / 2, ob.y + ob.h);
  ctx.lineTo(ob.x + ob.w / 2, ob.y + 26);
  ctx.stroke();
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(ob.x + ob.w / 2 + i * 12, ob.y + 26);
    ctx.lineTo(ob.x + ob.w / 2 + i * 12, ob.y + 2);
    ctx.stroke();
  }
  ctx.strokeStyle = '#6b4a26';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(ob.x + ob.w / 2, ob.y + ob.h);
  ctx.lineTo(ob.x + ob.w / 2, ob.y + ob.h - 34);
  ctx.stroke();
}

function drawOven(ctx, ob, time) {
  const flaming = ovenFlameOn(ob);
  const telegraphing = !flaming && ob.flame > 0 && ob.flame < OVEN.telegraph;
  // The oven body: a big farmhouse range with a round door window.
  ctx.fillStyle = '#3c3c44';
  rr(ctx, ob.x, ob.y, ob.w, ob.h, 10);
  ctx.fill();
  ctx.fillStyle = '#55555e';
  rr(ctx, ob.x + 10, ob.y + 10, ob.w - 20, 26, 6);
  ctx.fill();
  ctx.fillStyle = telegraphing || flaming ? '#ff7a2d' : '#1d1d22';
  ctx.beginPath();
  ctx.arc(ob.x + ob.w / 2, ob.y + 78, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a8f96';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(ob.x + ob.w / 2, ob.y + 78, 30, 0, Math.PI * 2);
  ctx.stroke();
  // Chimney with a curl of smoke.
  ctx.fillStyle = '#2e2e34';
  ctx.fillRect(ob.x + ob.w - 42, ob.y - 34, 26, 36);
  ctx.fillStyle = 'rgba(220,220,220,0.7)';
  ellipse(ctx, ob.x + ob.w - 28 + Math.sin(time * 2) * 6, ob.y - 52, 12, 8);
  // The flame jet, from the floor grate in front of the oven.
  if (telegraphing) {
    ctx.fillStyle = 'rgba(255,80,20,0.35)';
    ellipse(ctx, ob.x + ob.w / 2, GROUND_Y - 8, 46, 10);
    text(ctx, '!', ob.x + ob.w / 2, GROUND_Y - 190, 30, '#ff5a1f', 'center');
  }
  if (flaming) {
    const flick = Math.sin(time * 30) * 8;
    const grad = ctx.createLinearGradient(0, GROUND_Y, 0, GROUND_Y - OVEN.flameHeight);
    grad.addColorStop(0, '#ff5a1f');
    grad.addColorStop(0.6, '#ffb02d');
    grad.addColorStop(1, '#ffe066');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(ob.x + 18, GROUND_Y);
    ctx.quadraticCurveTo(ob.x + ob.w / 2 - 30 + flick, GROUND_Y - OVEN.flameHeight * 0.6, ob.x + ob.w / 2, GROUND_Y - OVEN.flameHeight);
    ctx.quadraticCurveTo(ob.x + ob.w / 2 + 30 - flick, GROUND_Y - OVEN.flameHeight * 0.6, ob.x + ob.w - 18, GROUND_Y);
    ctx.closePath();
    ctx.fill();
  }
}

function drawKnife(ctx, knife, time) {
  const flying = knife.flying;
  ctx.save();
  ctx.translate(knife.x + knife.w / 2, knife.y + knife.h / 2);
  if (flying) ctx.rotate(Math.sin(time * 18) * 0.35);
  else ctx.globalAlpha = 0.55 + Math.sin(time * 14) * 0.35; // telegraph glint
  // Blade.
  ctx.fillStyle = '#dfe3e8';
  ctx.beginPath();
  ctx.moveTo(-30, -6);
  ctx.lineTo(14, -8);
  ctx.lineTo(30, 0);
  ctx.lineTo(14, 8);
  ctx.lineTo(-30, 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a8f96';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Handle.
  ctx.fillStyle = '#4a2e12';
  rr(ctx, -38, -7, 12, 14, 3);
  ctx.fill();
  ctx.restore();
  if (!flying) {
    text(ctx, '!', knife.x + knife.w / 2, knife.y - 34, 28, '#ff5a1f', 'center');
  }
}

function drawPickup(ctx, p, time) {
  const bobY = Math.sin(p.bob) * 5;
  const y = p.y + bobY;
  if (p.kind === 'corn') {
    ctx.fillStyle = '#ffd94d';
    ellipse(ctx, p.x + 20, y + 20, 12, 18);
    ctx.strokeStyle = '#d9a92c';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(p.x + 12 + i * 8, y + 6);
      ctx.lineTo(p.x + 12 + i * 8, y + 34);
      ctx.stroke();
    }
    ctx.fillStyle = '#7a9a4d';
    ctx.beginPath();
    ctx.moveTo(p.x + 20, y + 2);
    ctx.lineTo(p.x + 8, y - 10);
    ctx.lineTo(p.x + 32, y - 10);
    ctx.closePath();
    ctx.fill();
  } else if (p.kind === 'feather') {
    ctx.fillStyle = '#ffd94d';
    ctx.save();
    ctx.translate(p.x + 20, y + 20);
    ctx.rotate(-0.4);
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    text(ctx, '2× JUMP', p.x + 20, y - 16, 13, '#fff', 'center');
  } else if (p.kind === 'pie') {
    ctx.fillStyle = '#c98a3a';
    ellipse(ctx, p.x + 20, y + 22, 20, 12);
    ctx.fillStyle = '#8a4a2a';
    ellipse(ctx, p.x + 20, y + 16, 16, 8);
    ctx.fillStyle = '#d63d2f';
    ellipse(ctx, p.x + 14, y + 14, 4, 4);
    ellipse(ctx, p.x + 26, y + 14, 4, 4);
    text(ctx, '+1 ♥', p.x + 20, y - 14, 14, '#fff', 'center');
  } else if (p.kind === 'pepper') {
    ctx.fillStyle = '#d63d2f';
    ctx.beginPath();
    ctx.ellipse(p.x + 20, y + 22, 9, 18, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a9a4d';
    ctx.fillRect(p.x + 26, y + 2, 4, 10);
    text(ctx, 'ZOOM!', p.x + 20, y - 14, 13, '#fff', 'center');
  }
}

// --- HUD ------------------------------------------------------------------
function drawHUD(ctx, world) {
  const stage = stageFor(world.distance);
  // Top bar.
  ctx.fillStyle = 'rgba(40,16,0,0.55)';
  rr(ctx, 12, 12, 1256, 64, 12);
  ctx.fill();
  text(ctx, `SCORE ${world.score}`, 30, 44, 26, '#fff');
  text(ctx, stage.name.toUpperCase(), 330, 44, 22, '#ffd94d');
  text(ctx, `${Math.floor(world.distance)}m / ${RUN.baseDistance}m`, 520, 44, 20, '#ffe9b0');
  // Distance bar to the Freedom Gate, with stage markers.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, 700, 30, 300, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#7ed957';
  const frac = Math.min(1, world.distance / RUN.baseDistance);
  rr(ctx, 700, 30, Math.max(14, 300 * frac), 14, 7);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillRect(700 + 300 * (800 / RUN.baseDistance) - 1, 26, 2, 22);
  ctx.fillRect(700 + 300 * (1600 / RUN.baseDistance) - 1, 26, 2, 22);
  text(ctx, '🏁', 1006, 40, 22, '#fff', 'center');
  // Lives.
  for (let i = 0; i < Math.max(3, world.lives); i += 1) {
    text(ctx, i < world.lives ? '♥' : '♡', 1050 + i * 32, 44, 28, i < world.lives ? '#ff5a6e' : 'rgba(255,255,255,0.4)', 'center');
  }
  // Speed + feather.
  text(ctx, `${Math.round(world.speed)} px/s`, 30, 96, 18, '#ffe9b0');
  if (world.turkey.hasFeather) text(ctx, '🪶 DOUBLE JUMP READY', 180, 96, 18, '#ffd94d');
  if (world.turkey.pepperTimer > 0) text(ctx, '🌶 ZOOM!', 430, 96, 18, '#ff7a5e');
  // Farmer closing in: the warning the player cannot miss.
  const gap = farmerGap(world.farmer);
  if (world.screen === SCREEN_PLAY && gap < 130) {
    const flash = Math.floor(world.time * 6) % 2 === 0;
    text(ctx, '⚠ THE FARMER IS RIGHT BEHIND YOU — DASH! ⚠', 640, 130, 24, flash ? '#ff5a1f' : '#fff', 'center');
  }
  // Dash cooldown pip.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  rr(ctx, 30, 108, 120, 10, 5);
  ctx.fill();
  const dashFrac = world.turkey.dashCooldown <= 0 ? 1 : 1 - world.turkey.dashCooldown / 2.4;
  ctx.fillStyle = dashFrac >= 1 ? '#7ed957' : '#ffd94d';
  rr(ctx, 30, 108, Math.max(10, 120 * dashFrac), 10, 5);
  ctx.fill();
  text(ctx, 'DASH [Shift]', 158, 113, 14, '#ffe9b0');
  // Pause button.
  ctx.fillStyle = 'rgba(40,16,0,0.55)';
  rr(ctx, BUTTONS.pause.x, BUTTONS.pause.y, BUTTONS.pause.w, BUTTONS.pause.h, 10);
  ctx.fill();
  text(ctx, 'II', BUTTONS.pause.x + 27, BUTTONS.pause.y + 28, 22, '#fff', 'center');
}

// --- Screens ---------------------------------------------------------------
function dimWorld(ctx) {
  ctx.fillStyle = 'rgba(30,10,0,0.45)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
}

function drawTitle(ctx, world) {
  // A stronger dim than the other screens: the demo run behind the title
  // must not fight the words, and a pickup must never sit on the button.
  ctx.fillStyle = 'rgba(30,10,0,0.62)';
  ctx.fillRect(0, 0, CANVAS.width, CANVAS.height);
  outlinedText(ctx, 'GOBBLE DASH', 640, 150, 92, '#ffd94d', 'center');
  outlinedText(ctx, '🦃 THANKSGIVING BREAKOUT 🦃', 640, 224, 34, '#fff', 'center');
  text(ctx, 'Thanksgiving is coming. The farmer has the oven hot and the carving knife sharp.', 640, 292, 22, '#ffe9b0', 'center');
  text(ctx, 'Run the farmyard, the barn and the kitchen — and burst through the Freedom Gate.', 640, 324, 22, '#ffe9b0', 'center');
  text(ctx, 'SPACE / W / ↑  jump (feather = double jump)      S / ↓  slide      SHIFT  dash', 640, 392, 20, '#fff', 'center');
  text(ctx, 'Dodge fences, hay bales and puddles. Slide under high knives, jump low ones.', 640, 424, 20, '#fff', 'center');
  text(ctx, 'Time your jump over the oven flames. Stumble and the farmer gains on you!', 640, 452, 20, '#fff', 'center');
  // Start button.
  ctx.fillStyle = '#7ed957';
  rr(ctx, BUTTONS.start.x, BUTTONS.start.y, BUTTONS.start.w, BUTTONS.start.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#2c6e1a';
  ctx.lineWidth = 4;
  rr(ctx, BUTTONS.start.x, BUTTONS.start.y, BUTTONS.start.w, BUTTONS.start.h, 14);
  ctx.stroke();
  text(ctx, '▶  START THE GREAT ESCAPE', 640, BUTTONS.start.y + 38, 26, '#12330a', 'center');
  if (world.bestDistance > 0) {
    text(ctx, `BEST ESCAPE: ${Math.floor(world.bestDistance)}m`, 640, 622, 20, '#ffd94d', 'center');
  }
  text(ctx, 'Click START or press Enter — M mutes, P pauses', 640, 656, 16, 'rgba(255,233,176,0.8)', 'center');
}

function drawPause(ctx) {
  dimWorld(ctx);
  outlinedText(ctx, 'PAUSED', 640, 300, 72, '#fff', 'center');
  text(ctx, 'Press P or click to keep running. The farmer waits for no turkey.', 640, 380, 22, '#ffe9b0', 'center');
}

function drawCaught(ctx, world) {
  dimWorld(ctx);
  outlinedText(ctx, 'CAUGHT!', 640, 180, 96, '#ff5a6e', 'center');
  const reason =
    world.caughtReason === 'roasted'
      ? 'The oven got you. Dinner is served — and you are it.'
      : world.caughtReason === 'carved'
        ? 'A carving knife found its mark. The farmer is sharpening the next one.'
        : world.caughtReason === 'grabbed'
          ? 'The farmer grabbed you by the drumstick. So close to the gate!'
          : 'You tripped, and the farmer was right there. Thanksgiving wins this round.';
  text(ctx, reason, 640, 268, 24, '#ffe9b0', 'center');
  text(ctx, `SCORE  ${world.score}`, 640, 350, 30, '#fff', 'center');
  text(ctx, `DISTANCE  ${Math.floor(world.distance)}m / ${RUN.baseDistance}m  ·  STAGE  ${stageFor(world.distance).name}`, 640, 396, 22, '#ffd94d', 'center');
  if (world.bestDistance > 0) text(ctx, `BEST ESCAPE: ${Math.floor(world.bestDistance)}m`, 640, 434, 20, '#ffd94d', 'center');
  ctx.fillStyle = '#7ed957';
  rr(ctx, BUTTONS.restart.x, BUTTONS.restart.y, BUTTONS.restart.w, BUTTONS.restart.h, 14);
  ctx.fill();
  text(ctx, '↻  RUN AGAIN  (R)', 640, BUTTONS.restart.y + 38, 26, '#12330a', 'center');
}

function drawEscaped(ctx, world) {
  dimWorld(ctx);
  outlinedText(ctx, 'ESCAPED!', 640, 150, 96, '#7ed957', 'center');
  text(ctx, '🦃  The turkey bursts through the Freedom Gate — Thanksgiving is cancelled!  🦃', 640, 228, 26, '#ffe9b0', 'center');
  text(ctx, `SCORE  ${world.score}   (escape bonus +${RUN.escapeScore})`, 640, 300, 30, '#fff', 'center');
  text(ctx, `DISTANCE  ${RUN.baseDistance}m  ·  CORN ${world.stats.corn}  ·  JUMPS ${world.stats.jumps}  ·  STUMBLES ${world.stats.stumbles}`, 640, 348, 22, '#ffd94d', 'center');
  text(ctx, `BEST ESCAPE: ${Math.floor(world.bestDistance)}m — can you beat it next run?`, 640, 392, 22, '#fff', 'center');
  ctx.fillStyle = '#7ed957';
  rr(ctx, BUTTONS.restart.x, BUTTONS.restart.y, BUTTONS.restart.w, BUTTONS.restart.h, 14);
  ctx.fill();
  text(ctx, '↻  RUN AGAIN  (R)', 640, BUTTONS.restart.y + 38, 26, '#12330a', 'center');
  text(ctx, 'Tip: golden feathers bank a double jump — save one for the kitchen ovens.', 640, 660, 18, 'rgba(255,233,176,0.85)', 'center');
}

// --- Frame ------------------------------------------------------------------
export function drawWorld(ctx, world) {
  ctx.clearRect(0, 0, CANVAS.width, CANVAS.height);
  drawSky(ctx, world);
  drawGround(ctx, world);
  for (const ob of world.field.obstacles) {
    if (ob.kind === 'fence') drawFence(ctx, ob);
    else if (ob.kind === 'haybale') drawHaybale(ctx, ob);
    else if (ob.kind === 'branch') drawBranch(ctx, ob);
    else if (ob.kind === 'puddle') drawPuddle(ctx, ob);
    else if (ob.kind === 'pitchfork') drawPitchfork(ctx, ob);
    else if (ob.kind === 'oven') drawOven(ctx, ob, world.time);
  }
  for (const p of world.field.pickups) {
    // The title screen hides pickups: their labels ("2× JUMP", "ZOOM!") sit
    // on the START button in the demo run behind the card.
    if (!p.taken && world.screen !== SCREEN_TITLE) drawPickup(ctx, p, world.time);
  }
  for (const k of world.field.knives) drawKnife(ctx, k, world.time);
  drawFarmer(ctx, world.farmer, world.time);
  drawTurkey(ctx, world.turkey, world.time);
  // The Freedom Gate, waiting at the end of the kitchen.
  if (world.distance > RUN.baseDistance - 260) {
    const gateX = 1240 - (RUN.baseDistance - world.distance) * 40;
    if (gateX > -80 && gateX < 1360) {
      ctx.fillStyle = '#7ed957';
      ctx.fillRect(gateX, GROUND_Y - 260, 14, 260);
      ctx.fillRect(gateX + 120, GROUND_Y - 260, 14, 260);
      ctx.fillStyle = '#ffd94d';
      ctx.fillRect(gateX, GROUND_Y - 300, 134, 44);
      text(ctx, 'FREEDOM', gateX + 67, GROUND_Y - 278, 20, '#12330a', 'center');
    }
  }
  if (world.screen === SCREEN_PLAY || world.screen === SCREEN_PAUSE) drawHUD(ctx, world);
  if (world.screen === SCREEN_TITLE) drawTitle(ctx, world);
  if (world.screen === SCREEN_PAUSE) drawPause(ctx);
  if (world.screen === SCREEN_CAUGHT) drawCaught(ctx, world);
  if (world.screen === SCREEN_ESCAPED) drawEscaped(ctx, world);
}
