// Gobble Dash — tuning constants. One place for every number the game balances on,
// so a playtest can retune the run without touching the rules.
export const CANVAS = { width: 1280, height: 720 };
export const GROUND_Y = 620; // top edge of the ground strip the turkey runs on
export const TURKEY_X = 230; // turkey's fixed screen x; the world scrolls past it

export const PHYSICS = {
  gravity: 2600, // px/s^2, pulls the turkey back down after a jump
  jumpVelocity: -1020, // px/s, first jump
  doubleJumpVelocity: -940, // px/s, feather jump in mid-air
  slideTime: 0.75, // seconds the turkey stays low — long enough for a branch
  // to pass fully overhead (the playtest caught the slide ending mid-branch)
  dashTime: 0.28, // seconds a dash lasts
  dashCooldown: 2.4, // seconds before the next dash
  dashMultiplier: 1.75, // speed multiplier while dashing
  stumbleTime: 0.7, // seconds the turkey wobbles after a hit
  invulnerableTime: 1.4, // seconds of mercy after a hit
  pepperTime: 3.0, // seconds a chili pepper's invincible sprint lasts
};

export const RUN = {
  startSpeed: 390, // px/s at the farmyard gate
  maxSpeed: 760, // px/s in the kitchen, at full tilt
  speedRamp: 0.15, // px/s gained per metre run, until maxSpeed
  baseDistance: 2400, // metres from the farmyard gate to the Freedom Gate
  lives: 3,
  cornScore: 100,
  stageScore: 500, // bonus for clearing a stage
  escapeScore: 1000, // bonus for bursting through the Freedom Gate
};

// Stages of one run: the farmyard, the barn, then the kitchen. Each stage changes
// the palette, the hazards on the table and how fast the farmer runs.
export const STAGES = [
  {
    name: 'Farmyard',
    from: 0,
    to: 800,
    sky: ['#ffd9a0', '#ff9e5e', '#e86a4a'],
    ground: '#7a9a4d',
    groundDark: '#5d7a38',
    farmerSpeed: 330,
    hazards: ['fence', 'haybale', 'branch', 'puddle', 'knifeHigh'],
    spawnGap: [420, 760],
  },
  {
    name: 'Barn',
    from: 800,
    to: 1600,
    sky: ['#f7c873', '#d98a4b', '#8a4a3a'],
    ground: '#a9803e',
    groundDark: '#7d5c2a',
    farmerSpeed: 375,
    hazards: ['fence', 'haybale', 'branch', 'pitchfork', 'knifeLow', 'knifeHigh'],
    spawnGap: [380, 680],
  },
  {
    name: 'Kitchen',
    from: 1600,
    to: 2400,
    sky: ['#ffe9b0', '#f2a65a', '#b3543f'],
    ground: '#8a5a3b',
    groundDark: '#6b4229',
    farmerSpeed: 420,
    hazards: ['fence', 'branch', 'pitchfork', 'oven', 'knifeLow', 'knifeHigh'],
    spawnGap: [340, 620],
  },
];

export const FARMER = {
  minX: 36, // how far back the farmer drifts when the turkey runs clean
  targetGap: 200, // px: the gap the rubber band holds him around — close enough to threaten, far enough to survive
  lungeRange: 70, // px: inside this the farmer telegraphs a lunge
  lungeTell: 0.5, // seconds of "!" before the lunge lands
  lungeGain: 40, // px the lunge closes — small enough that a lunge from the
    // edge of range misses (the dash is the counter), big enough that a lunge
    // at point-blank range catches
  stumbleGain: 70, // px/s extra the farmer gains while the turkey stumbles
  catchUpCap: 150, // px/s: the fastest he ever closes the gap
  fallBehind: 90, // px/s: the fastest he ever falls back
  faceplantTime: 0.9, // seconds the farmer lies flat after a failed lunge
};

export const KNIFE = {
  telegraph: 0.6, // seconds of glint + whistle before the knife flies
  speed: 620, // px/s across the screen
  highY: 470, // head height: slide under it
  lowY: 560, // ankle height: jump over it
};

export const OVEN = {
  telegraph: 0.55, // seconds the grate glows before the flame jet
  flameTime: 0.85, // seconds the jet burns
  flameHeight: 150, // px the jet reaches — under the jump's 200 px apex, so a
  // well-timed jump clears it; the visual jet matches the hitbox exactly
};
