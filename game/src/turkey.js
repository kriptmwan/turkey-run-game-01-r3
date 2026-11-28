// The turkey: jump, double-jump, slide, dash, stumble. Pure physics — no DOM,
// no drawing — so the headless playtest can run it in Node and prove the moves.
import { GROUND_Y, PHYSICS } from './config.js';

export const TURKEY_W = 74;
export const TURKEY_H = 86;
export const TURKEY_SLIDE_H = 46;

export function makeTurkey() {
  return {
    x: 230, // fixed screen x; the world scrolls
    y: GROUND_Y - TURKEY_H, // top edge of the turkey
    vy: 0,
    onGround: true,
    sliding: false,
    slideTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashing: false,
    jumpsUsed: 0, // 0 on the ground, 1 after the first jump
    hasFeather: false, // a golden feather grants one mid-air jump
    stumbleTimer: 0,
    invulnerableTimer: 0,
    pepperTimer: 0, // chili sprint: fast + invincible
    runPhase: 0, // leg-cycle phase for the running animation
    facing: 1,
  };
}

export function turkeyHeight(turkey) {
  return turkey.sliding ? TURKEY_SLIDE_H : TURKEY_H;
}

// The turkey's hitbox. Forgiving on purpose: the box is smaller than the drawn
// bird (10 px shaved off each side, 6 off the top) so a near miss reads as a
// near miss, not a cheap hit — the review's #1 fairness rule.
export function turkeyHitbox(turkey) {
  const h = turkeyHeight(turkey);
  return {
    x: turkey.x + 10,
    y: turkey.y + (turkey.sliding ? 4 : 6),
    w: TURKEY_W - 20,
    h: h - 6,
  };
}

export function turkeyIsInvincible(turkey) {
  return turkey.invulnerableTimer > 0 || turkey.pepperTimer > 0;
}

// One jump press: on the ground it jumps; in the air with a feather it jumps
// again. Returns true when a jump actually happened (for the sound + puff).
export function turkeyJump(turkey) {
  if (turkey.stumbleTimer > 0) return false;
  if (turkey.onGround) {
    turkey.vy = PHYSICS.jumpVelocity;
    turkey.onGround = false;
    turkey.jumpsUsed = 1;
    turkey.sliding = false;
    return true;
  }
  if (turkey.hasFeather && turkey.jumpsUsed === 1) {
    turkey.vy = PHYSICS.doubleJumpVelocity;
    turkey.jumpsUsed = 2;
    turkey.hasFeather = false;
    return true;
  }
  return false;
}

export function turkeySlide(turkey) {
  if (!turkey.onGround || turkey.stumbleTimer > 0) return false;
  turkey.sliding = true;
  turkey.slideTimer = PHYSICS.slideTime;
  return true;
}

export function turkeyDash(turkey) {
  if (turkey.dashCooldown > 0 || turkey.stumbleTimer > 0) return false;
  turkey.dashTimer = PHYSICS.dashTime;
  turkey.dashCooldown = PHYSICS.dashCooldown;
  turkey.dashing = true;
  return true;
}

// A hit lands: the turkey stumbles, loses its slide, and gets a short window of
// mercy. Returns false when the turkey was invincible and the hit bounces off.
export function turkeyTakeHit(turkey) {
  if (turkeyIsInvincible(turkey)) return false;
  turkey.stumbleTimer = PHYSICS.stumbleTime;
  turkey.invulnerableTimer = PHYSICS.invulnerableTime;
  turkey.sliding = false;
  turkey.vy = Math.min(turkey.vy, -260); // knocked a little upward
  if (turkey.onGround) turkey.onGround = false;
  return true;
}

export function updateTurkey(turkey, dt, speed) {
  if (turkey.slideTimer > 0) {
    turkey.slideTimer -= dt;
    if (turkey.slideTimer <= 0) turkey.sliding = false;
  }
  if (turkey.dashTimer > 0) {
    turkey.dashTimer -= dt;
    if (turkey.dashTimer <= 0) turkey.dashing = false;
  }
  if (turkey.dashCooldown > 0) turkey.dashCooldown -= dt;
  if (turkey.stumbleTimer > 0) turkey.stumbleTimer -= dt;
  if (turkey.invulnerableTimer > 0) turkey.invulnerableTimer -= dt;
  if (turkey.pepperTimer > 0) turkey.pepperTimer -= dt;

  turkey.vy += PHYSICS.gravity * dt;
  turkey.y += turkey.vy * dt;
  const floor = GROUND_Y - turkeyHeight(turkey);
  if (turkey.y >= floor) {
    turkey.y = floor;
    turkey.vy = 0;
    if (!turkey.onGround) turkey.jumpsUsed = 0;
    turkey.onGround = true;
  }
  turkey.runPhase += dt * (speed / 38);
}
