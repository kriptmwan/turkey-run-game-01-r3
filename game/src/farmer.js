// The farmer: the chase pressure that makes this a turkey ESCAPE, not a jog.
// He runs behind the turkey in four states — chase, tell, lunge, faceplant —
// and the player reads him at a glance: a "!" tell before every lunge, a flat
// faceplant after a failed one. Pure logic, no drawing, so the playtest can
// drive him in Node.
//
// The chase is a rubber band on the gap: the farmer drifts toward the turkey
// only when the turkey is slow or stumbling, and falls back when it runs clean.
// One stumble is survivable; two in quick succession are dangerous.
import { FARMER, TURKEY_X } from './config.js';

export function makeFarmer() {
  return {
    x: 30, // screen x of the farmer's front foot — a full gap behind the turkey
    state: 'chase', // chase | tell | lunge | faceplant | celebrate
    stateTimer: 0,
    runPhase: 0,
    speed: 330,
  };
}

// How far behind the turkey the farmer is, in pixels. Zero means caught.
export function farmerGap(farmer) {
  return TURKEY_X - farmer.x;
}

export function updateFarmer(farmer, dt, turkeyStumbled, speed, turkeyDashing) {
  farmer.stateTimer -= dt;
  if (farmer.state === 'celebrate') return; // dinner is served; he stays put

  if (farmer.state === 'faceplant') {
    // A failed lunge: he lies flat, then scrambles back to the chase, far behind.
    if (farmer.stateTimer <= 0) {
      farmer.state = 'chase';
      farmer.x = Math.max(FARMER.minX, farmer.x - 60);
    }
    return;
  }

  if (farmer.state === 'tell') {
    // The "!" hangs over his head; he does not move, so the player can react.
    if (farmer.stateTimer <= 0) {
      farmer.state = 'lunge';
      farmer.stateTimer = 0.22;
      farmer.x += FARMER.lungeGain;
    }
    return;
  }

  if (farmer.state === 'lunge') {
    if (farmer.stateTimer <= 0) {
      if (farmerGap(farmer) <= 12) {
        farmer.state = 'celebrate'; // the lunge landed: caught
      } else {
        // The lunge missed: he faceplants and loses ground — the player's reward
        // for baiting him close and dashing away.
        farmer.state = 'faceplant';
        farmer.stateTimer = FARMER.faceplantTime;
      }
    }
    return;
  }

  // Chase: a rubber band on the gap, holding him around FARMER.targetGap.
  // Too far behind and he closes in; too close and he falls back; a stumble
  // lets him gain; a dash throws him back. The caps keep him honest: one
  // stumble costs ~50 px of gap, never the run, and he stays on screen.
  const gap = farmerGap(farmer);
  let gain = (gap - FARMER.targetGap) * 1.2;
  gain -= (speed - 390) * 0.15; // a faster turkey opens the gap a little more
  if (turkeyStumbled) gain += FARMER.stumbleGain;
  if (turkeyDashing) gain -= 260; // the dash is the escape tool
  gain = Math.max(-FARMER.fallBehind, Math.min(FARMER.catchUpCap, gain));
  farmer.x += gain * dt;
  if (farmer.x < FARMER.minX) farmer.x = FARMER.minX;
  if (farmer.x > TURKEY_X - 30) farmer.x = TURKEY_X - 30;

  // Close enough to grab: telegraph the lunge so the player can dash away.
  if (farmerGap(farmer) <= FARMER.lungeRange && farmer.state === 'chase') {
    farmer.state = 'tell';
    farmer.stateTimer = FARMER.lungeTell;
  }
  farmer.runPhase += dt * (speed / 30);
}

// Called by the world when the turkey is caught by a hazard, not by the farmer:
// he closes in for the grab while the turkey is down.
export function farmerCloseIn(farmer, dt) {
  farmer.x += 260 * dt;
  if (farmerGap(farmer) <= 12) farmer.state = 'celebrate';
}
