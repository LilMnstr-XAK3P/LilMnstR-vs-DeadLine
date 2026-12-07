// Exact game constants & physics specifications for LilMnstR vs. DeadLine

export const TILE_SIZE = 40;
export const VIEW_WIDTH = 1200;
export const VIEW_HEIGHT = 680;

// Exact Player Physics Metrics:
// Walk Speed: 6 tiles/second = 240 px/s
export const WALK_SPEED = 6 * TILE_SIZE; // 240 px/s
export const FAST_GREEN_MULTIPLIER = 1.85; // High-speed boost strip

// Jump Height: Exactly 5 tiles high (200 px + 6 px ledge-clearance margin)
export const GRAVITY = 1500; // px/s^2
export const TARGET_JUMP_HEIGHT = 5 * TILE_SIZE + 6; // 206 px -> cleanly clears a 5-tile ledge
export const JUMP_VELOCITY = -Math.sqrt(2 * GRAVITY * TARGET_JUMP_HEIGHT); // ~ -786.13 px/s
export const BOUNCY_BLUE_VELOCITY = -Math.sqrt(2 * GRAVITY * (8.4 * TILE_SIZE)); // ~ -1004 px/s

// Swimming & Stairs
export const TUX_SWIM_SPEED = 5.4 * TILE_SIZE; // Smooth 360-degree swimming
export const NORMAL_WATER_SPEED = 2.6 * TILE_SIZE;
export const STAIR_CLIMB_SPEED = 4.6 * TILE_SIZE;

// Enemies
export const BUG_WALK_SPEED = 2 * TILE_SIZE; // Exact 2 tiles/second = 80 px/s
export const BOT_WALK_SPEED = 2.4 * TILE_SIZE;

// Power-Ups
export const MAX_COMPUTER_WINDOWS = 3; // Hard limit: max 3 windows
export const LASER_LIFETIME = 2.0; // Vanishes automatically after exactly 2.0 seconds
export const LASER_SPEED = 6.5 * TILE_SIZE; // Slow-moving red laser pointer
export const SLIDING_MOUSE_SPEED = 8.2 * TILE_SIZE;
export const LASSO_RANGE = 4.8 * TILE_SIZE;

// Hazards
export const ERROR_WATER_PULSE_INTERVAL = 10.0; // Error popup/glitch every 10th second
export const ERROR_WATER_DAMAGE_INTERVAL = 1.25; // Slowly hurts LilMnstR without Tux Suit

// Player Hitbox & Sprite Rendering
export const PLAYER_WIDTH = 30;
export const PLAYER_STAND_HEIGHT = 66;
export const PLAYER_CROUCH_HEIGHT = 40;
export const PLAYER_RENDER_SIZE = 84; // Consistent square sprite draw size (bottom-center anchored)
export const MAX_PLAYER_HP = 5;

// Tile Types
export const TILE = {
  EMPTY: 0,
  CARPET: 1,         // Solid textured college carpet terrain
  SEMISOLID: 2,      // Solid from top, passable from below, droppable with Down+Jump
  BOUNCY_BLUE: 3,    // Trampoline tile
  FAST_GREEN: 4,     // High-speed strip tile
  BUGGY_LAVA: 5,     // Instant death bad-code lava
  ERROR_WATER: 6,    // Digital water pool (10s error pulse; Tux Suit immune + 360 swim)
  CYBER_SPIKE: 7,    // Rainbow flashing neon spike
  STAIRS: 8,         // Walkable/climbable stairs connecting floors
  WALL: 9,           // Interior campus brick/concrete pillar wall
  DESK_DECOR: 10,    // Non-solid background computer on desk (or pass-through decor)
};

export const SOLID_TILES = new Set([
  TILE.CARPET,
  TILE.BOUNCY_BLUE,
  TILE.FAST_GREEN,
  TILE.WALL,
]);

export const ASSET_MANIFEST = {
  run: [
    'assets/running-frames/01-stride.png',
    'assets/running-frames/02-compression.png',
    'assets/running-frames/03-passing.png',
    'assets/running-frames/04-opposite-stride.png',
    'assets/running-frames/05-opposite-compression.png',
    'assets/running-frames/06-opposite-passing.png',
  ],
  idle: [
    'assets/idle-poses/01-standing.png',
    'assets/idle-poses/02-relaxed.png',
    'assets/idle-poses/03-weight-shift.png',
    'assets/idle-poses/04-looking-around.png',
    'assets/idle-poses/05-checking-wrist.png',
    'assets/idle-poses/06-bored-waiting.png',
  ],
  jump: [
    'assets/jump-landing-animation/01-standing.png',
    'assets/jump-landing-animation/02-anticipation.png',
    'assets/jump-landing-animation/03-takeoff.png',
    'assets/jump-landing-animation/04-rising.png',
    'assets/jump-landing-animation/05-apex.png',
    'assets/jump-landing-animation/06-descending.png',
    'assets/jump-landing-animation/07-touchdown.png',
    'assets/jump-landing-animation/08-landing-compression.png',
    'assets/jump-landing-animation/09-recovery.png',
  ],
  crouch: [
    'assets/crouch-duck-animation/01-standing.png',
    'assets/crouch-duck-animation/02-start-lowering.png',
    'assets/crouch-duck-animation/03-half-crouch.png',
    'assets/crouch-duck-animation/04-crouch.png',
    'assets/crouch-duck-animation/05-start-duck.png',
    'assets/crouch-duck-animation/06-duck.png',
    'assets/crouch-duck-animation/07-release-duck.png',
    'assets/crouch-duck-animation/08-rising.png',
  ],
  fight: [
    'assets/fighting-poses/01-ready-guard.png',
    'assets/fighting-poses/02-jab.png',
    'assets/fighting-poses/03-cross.png',
    'assets/fighting-poses/04-front-kick.png',
    'assets/fighting-poses/05-block.png',
    'assets/fighting-poses/06-dodge.png',
  ],
  linuxPowerUp: [
    'assets/linux-power-up/01-linux-pickup.png',
    'assets/linux-power-up/02-tux-transformation.png',
  ],
  penguinIdle: ['assets/penguin-animations/frames/idle.png'],
  penguinWalk: [
    'assets/penguin-animations/frames/walk-01.png',
    'assets/penguin-animations/frames/walk-02.png',
  ],
  penguinJump: [
    'assets/penguin-animations/frames/jump-01.png',
    'assets/penguin-animations/frames/jump-02.png',
    'assets/penguin-animations/frames/jump-03.png',
  ],
  penguinDuck: [
    'assets/penguin-animations/frames/duck-01.png',
    'assets/penguin-animations/frames/duck-02.png',
  ],
  penguinSwim: [
    'assets/penguin-animations/frames/swim-01.png',
    'assets/penguin-animations/frames/swim-02.png',
    'assets/penguin-animations/frames/swim-03.png',
  ],
  penguinDive: [
    'assets/penguin-animations/frames/dive-01.png',
    'assets/penguin-animations/frames/dive-02.png',
  ],
  death: [
    'assets/death-blue-screen/01-hit-reaction.png',
    'assets/death-blue-screen/02-stagger.png',
    'assets/death-blue-screen/03-collapse.png',
    'assets/death-blue-screen/04-fallen.png',
    'assets/death-blue-screen/05-glitch-out.png',
  ],
  bsod: ['assets/death-blue-screen/06-blue-screen.png'],
  pointing: [
    'assets/pointing-talking/01-point-left.png',
    'assets/pointing-talking/02-point-right.png',
    'assets/pointing-talking/03-point-up.png',
    'assets/pointing-talking/04-point-down.png',
    'assets/pointing-talking/05-talking-welcome.png',
    'assets/pointing-talking/06-talking-explain.png',
  ],
  mouth: [
    'assets/talking-mouth-frames/00-original-smile.png',
    'assets/talking-mouth-frames/01-closed-MBP.png',
    'assets/talking-mouth-frames/02-open-AH.png',
    'assets/talking-mouth-frames/03-wide-EE.png',
    'assets/talking-mouth-frames/04-round-OH.png',
    'assets/talking-mouth-frames/05-small-OO.png',
    'assets/talking-mouth-frames/06-teeth-FV.png',
  ],
  // Uploaded Retro Enemy, Student, Boss & Campus Pack
  bugBeetle: [
    'assets/retro/bugs/beetle/walk-01.png',
    'assets/retro/bugs/beetle/walk-02.png',
    'assets/retro/bugs/beetle/walk-03.png',
    'assets/retro/bugs/beetle/walk-04.png',
  ],
  bugCentipede: [
    'assets/retro/bugs/centipede/walk-01.png',
    'assets/retro/bugs/centipede/walk-02.png',
    'assets/retro/bugs/centipede/walk-03.png',
    'assets/retro/bugs/centipede/walk-04.png',
  ],
  bugTick: [
    'assets/retro/bugs/tick/walk-01.png',
    'assets/retro/bugs/tick/walk-02.png',
    'assets/retro/bugs/tick/walk-03.png',
    'assets/retro/bugs/tick/walk-04.png',
  ],
  botChrome: [
    'assets/retro/bots/chrome_rosie/walk-01.png',
    'assets/retro/bots/chrome_rosie/walk-02.png',
    'assets/retro/bots/chrome_rosie/walk-03.png',
    'assets/retro/bots/chrome_rosie/walk-04.png',
  ],
  botCrt: [
    'assets/retro/bots/crt_boxy/walk-01.png',
    'assets/retro/bots/crt_boxy/walk-02.png',
    'assets/retro/bots/crt_boxy/walk-03.png',
    'assets/retro/bots/crt_boxy/walk-04.png',
  ],
  botSaucer: [
    'assets/retro/bots/saucer_tread/walk-01.png',
    'assets/retro/bots/saucer_tread/walk-02.png',
    'assets/retro/bots/saucer_tread/walk-03.png',
    'assets/retro/bots/saucer_tread/walk-04.png',
  ],
  student0: [
    'assets/retro/students/s0/run-01.png',
    'assets/retro/students/s0/run-02.png',
    'assets/retro/students/s0/run-03.png',
    'assets/retro/students/s0/run-04.png',
  ],
  student1: [
    'assets/retro/students/s1/run-01.png',
    'assets/retro/students/s1/run-02.png',
    'assets/retro/students/s1/run-03.png',
    'assets/retro/students/s1/run-04.png',
  ],
  student2: [
    'assets/retro/students/s2/run-01.png',
    'assets/retro/students/s2/run-02.png',
    'assets/retro/students/s2/run-03.png',
    'assets/retro/students/s2/run-04.png',
  ],
  student3: [
    'assets/retro/students/s3/run-01.png',
    'assets/retro/students/s3/run-02.png',
    'assets/retro/students/s3/run-03.png',
    'assets/retro/students/s3/run-04.png',
  ],
  student4: [
    'assets/retro/students/s4/run-01.png',
    'assets/retro/students/s4/run-02.png',
    'assets/retro/students/s4/run-03.png',
    'assets/retro/students/s4/run-04.png',
  ],
  student5: [
    'assets/retro/students/s5/run-01.png',
    'assets/retro/students/s5/run-02.png',
    'assets/retro/students/s5/run-03.png',
    'assets/retro/students/s5/run-04.png',
  ],
  bossWalk: [
    'assets/retro/boss/walk-01.png',
    'assets/retro/boss/walk-02.png',
    'assets/retro/boss/walk-03.png',
    'assets/retro/boss/walk-04.png',
  ],
  bossRun: [
    'assets/retro/boss/run-01.png',
    'assets/retro/boss/run-02.png',
    'assets/retro/boss/run-03.png',
    'assets/retro/boss/run-04.png',
  ],
  bossPoses: [
    'assets/retro/boss/pose-idle.png',
    'assets/retro/boss/pose-hop.png',
    'assets/retro/boss/pose-cast.png',
    'assets/retro/boss/pose-defeat.png',
  ],
  props: [
    'assets/retro/props/lockers.png',
    'assets/retro/props/bulletin.png',
    'assets/retro/props/classroom-door.png',
    'assets/retro/props/computer-desk.png',
    'assets/retro/props/stairs.png',
    'assets/retro/props/elevator.png',
  ],
  retroTiles: [
    'assets/retro/tiles/lava.png',
    'assets/retro/tiles/error-water.png',
    'assets/retro/tiles/cyber-spikes.png',
    'assets/retro/tiles/carpet.png',
    'assets/retro/tiles/trampoline.png',
    'assets/retro/tiles/trampoline-compressed.png',
    'assets/retro/tiles/fast-green.png',
    'assets/retro/tiles/semisolid.png',
    'assets/retro/tiles/computer-window.png',
    'assets/retro/tiles/error-popup.png',
    'assets/retro/tiles/splash.png',
    'assets/retro/tiles/code-explosion.png',
  ],
  retroItems: [
    'assets/retro/items/mouse-pickup.png',
    'assets/retro/items/sliding-mouse.png',
    'assets/retro/items/laser.png',
    'assets/retro/items/cord-lasso.png',
    'assets/retro/items/tux-emblem.png',
    'assets/retro/items/heart-full.png',
    'assets/retro/items/heart-empty.png',
    'assets/retro/items/checkpoint.png',
    'assets/retro/items/proj-date-blank.png',
    'assets/retro/items/proj-month-blank.png',
    'assets/retro/items/goal-restored.png',
    'assets/retro/items/powerup-station.png',
  ],
};
