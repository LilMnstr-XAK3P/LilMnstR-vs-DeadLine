import { TILE, TILE_SIZE } from './constants.js';

function createEmptyGrid(cols, rows) {
  return Array.from({ length: rows }, () => new Array(cols).fill(TILE.EMPTY));
}

function fillRect(grid, c1, r1, c2, r2, tile) {
  const rows = grid.length;
  const cols = grid[0].length;
  for (let r = Math.max(0, r1); r <= Math.min(rows - 1, r2); r++) {
    for (let c = Math.max(0, c1); c <= Math.min(cols - 1, c2); c++) {
      grid[r][c] = tile;
    }
  }
}

function addDesks(grid, floorRow, colsList) {
  for (const c of colsList) {
    if (grid[floorRow - 1] && grid[floorRow - 1][c] === TILE.EMPTY) {
      grid[floorRow - 1][c] = TILE.DESK_DECOR;
    }
  }
}

function addBorderWalls(grid) {
  const rows = grid.length;
  const cols = grid[0].length;
  fillRect(grid, 0, 0, cols - 1, 1, TILE.WALL);
  fillRect(grid, 0, 0, 0, rows - 1, TILE.WALL);
  fillRect(grid, cols - 1, 0, cols - 1, rows - 1, TILE.WALL);
}

// ============================================================================
// LEVEL 1: BEGINNING OF THE SEMESTER
// ============================================================================
function buildLevel1() {
  const cols = 116;
  const rows = 24;
  const grid = createEmptyGrid(cols, rows);
  addBorderWalls(grid);

  // Base floor (Floor 1 = row 21)
  fillRect(grid, 1, 21, 34, 23, TILE.CARPET);
  // Error Water basin (cols 35..45)
  fillRect(grid, 35, 20, 45, 22, TILE.ERROR_WATER);
  fillRect(grid, 35, 23, 45, 23, TILE.CARPET);
  // Island after Error Water
  fillRect(grid, 46, 21, 50, 23, TILE.CARPET);
  // Buggy Lava gap (cols 51..58) -> bridge with Tux Computer Windows or jump upper semisolids!
  fillRect(grid, 51, 22, 58, 23, TILE.BUGGY_LAVA);
  // Robotics Wing Floor 1 (cols 59..93)
  fillRect(grid, 59, 21, 93, 23, TILE.CARPET);
  // Small Buggy Lava gap before Goal (cols 94..98)
  fillRect(grid, 94, 22, 98, 23, TILE.BUGGY_LAVA);
  // Final Goal Platform (cols 99..114)
  fillRect(grid, 99, 21, 114, 23, TILE.CARPET);

  // Zone 1 features: 3-tile & 5-tile jump demo ledges, Semisolids, Fast Green, Bouncy Blue
  fillRect(grid, 9, 18, 12, 18, TILE.SEMISOLID);
  fillRect(grid, 14, 21, 18, 21, TILE.FAST_GREEN); // High-speed boost strip!
  grid[21][21] = TILE.BOUNCY_BLUE; // Trampoline launches to Floor 2!

  // Floor 2 Hallway (row 13, cols 20..36)
  fillRect(grid, 22, 13, 35, 14, TILE.CARPET);
  // Stairs connecting Floor 1 <-> Floor 2 at col 26
  fillRect(grid, 26, 13, 27, 20, TILE.STAIRS);

  // Overhead semisolid bridge above Error Water & Buggy Lava (optional upper path)
  fillRect(grid, 39, 14, 44, 14, TILE.SEMISOLID);
  grid[21][49] = TILE.BOUNCY_BLUE;
  fillRect(grid, 53, 15, 56, 15, TILE.SEMISOLID);

  // Zone 3: Multi-floor Robotics Wing (Elevator + Linked Doors + Cyber Spikes)
  // Floor 2 wing (cols 66..93, row 13)
  fillRect(grid, 66, 13, 73, 14, TILE.CARPET);
  // Divider wall with Cyber Spikes at col 81 -> use Door A -> Door B or jump over!
  fillRect(grid, 81, 13, 81, 20, TILE.WALL);
  fillRect(grid, 82, 20, 83, 20, TILE.CYBER_SPIKE);
  fillRect(grid, 78, 13, 80, 14, TILE.CARPET);
  fillRect(grid, 84, 13, 92, 14, TILE.CARPET);
  // Stairs down from Door B landing
  fillRect(grid, 90, 13, 91, 20, TILE.STAIRS);

  // Fast Green runway before final Bouncy Blue vault
  fillRect(grid, 87, 21, 91, 21, TILE.FAST_GREEN);
  grid[21][93] = TILE.BOUNCY_BLUE;

  // Computers on Desks decor
  addDesks(grid, 21, [6, 11, 29, 63, 71, 102, 105]);
  addDesks(grid, 13, [24, 31, 69, 87]);

  return {
    index: 0,
    name: 'Level 1: Beginning of the Semester',
    subtitle: 'Campus Hallways — Master the Basics, Tux Suit & Computer Mouse',
    theme: 'semester_start',
    cols,
    rows,
    grid,
    spawn: { x: 3 * TILE_SIZE, y: 21 * TILE_SIZE },
    goal: { x: 109 * TILE_SIZE, y: 21 * TILE_SIZE - 76, w: 54, h: 76, active: true },
    introDialogue: {
      text: "Welcome to Semester Start! DeadLine flipped all assignments to PAST DUE! Jump over hazards, stomp Bugs, and watch out for panicked students!",
      pose: 'welcome',
    },
    powerUps: [
      { x: 32 * TILE_SIZE, y: 20 * TILE_SIZE - 8, kind: 'tux', respawnable: true },
      { x: 61 * TILE_SIZE, y: 20 * TILE_SIZE - 8, kind: 'mouse', respawnable: true },
    ],
    checkpoints: [
      { x: 47 * TILE_SIZE, y: 21 * TILE_SIZE },
      { x: 85 * TILE_SIZE, y: 13 * TILE_SIZE },
    ],
    elevators: [
      // Connects Robotics Wing Floor 1 (row 21) <-> Floor 2 (row 13)
      { x: 74.5 * TILE_SIZE, topY: 13 * TILE_SIZE, bottomY: 20.5 * TILE_SIZE, w: TILE_SIZE * 2.5, speed: 115 },
    ],
    doors: [
      { id: 'L1_A', targetId: 'L1_B', x: 78.5 * TILE_SIZE, y: 13 * TILE_SIZE - 68, w: 44, h: 68, label: 'CS-101' },
      { id: 'L1_B', targetId: 'L1_A', x: 85.5 * TILE_SIZE, y: 13 * TILE_SIZE - 68, w: 44, h: 68, label: 'LAB-B' },
    ],
    enemies: [
      // Bugs (2 tiles/s, fall off ledges, stompable! All 3 species: beetle, centipede, tick!)
      { type: 'bug', x: 17 * TILE_SIZE, y: 21 * TILE_SIZE, dir: -1, variant: 0 },
      { type: 'bug', x: 30 * TILE_SIZE, y: 13 * TILE_SIZE, dir: -1, variant: 1 },
      { type: 'bug', x: 88 * TILE_SIZE, y: 13 * TILE_SIZE, dir: -1, variant: 2 },
      // 1960s Retro Bots (turn at ledges, CANNOT be stomped, beat with Computer Mouse!)
      { type: 'bot', x: 69 * TILE_SIZE, y: 21 * TILE_SIZE, variant: 0, dir: -1 },
      { type: 'bot', x: 70 * TILE_SIZE, y: 13 * TILE_SIZE, variant: 1, dir: 1 },
      { type: 'bot', x: 103 * TILE_SIZE, y: 21 * TILE_SIZE, variant: 2, dir: -1 },
    ],
    students: [
      // Level 1 Students: slow & easy to outrun
      { x: 25 * TILE_SIZE, y: 21 * TILE_SIZE, speed: 88, canClimbStairs: false, aggroRange: 340, style: 0 },
      { x: 67 * TILE_SIZE, y: 21 * TILE_SIZE, speed: 92, canClimbStairs: false, aggroRange: 350, style: 1 },
      { x: 101 * TILE_SIZE, y: 21 * TILE_SIZE, speed: 95, canClimbStairs: false, aggroRange: 340, style: 2 },
    ],
    triggers: [
      {
        x: 31 * TILE_SIZE,
        w: 120,
        once: true,
        text: 'Grab that green Tux Suit medallion! Tux swims safely through Error Water and spawns Computer Windows (Z/J) to cross Buggy Lava!',
        pose: 'pointDown',
      },
      {
        x: 60 * TILE_SIZE,
        w: 120,
        once: true,
        text: 'Careful! That 1960s AI Bot is armored — do NOT stomp it! Grab the Computer Mouse and hit Z/J or X/K to zap it!',
        pose: 'pointRight',
      },
    ],
  };
}

// ============================================================================
// LEVEL 2: MIDTERMS
// ============================================================================
function buildLevel2() {
  const cols = 134;
  const rows = 24;
  const grid = createEmptyGrid(cols, rows);
  addBorderWalls(grid);

  // Floor 1 (row 21)
  fillRect(grid, 1, 21, 41, 23, TILE.CARPET);
  // Deep Error Water Basin (cols 42..62, rows 15..22)
  fillRect(grid, 42, 15, 62, 22, TILE.ERROR_WATER);
  fillRect(grid, 42, 23, 62, 23, TILE.CARPET);
  // Underwater diving divider walls (Tux swims smoothly under & over!)
  fillRect(grid, 48, 13, 49, 18, TILE.WALL);
  fillRect(grid, 55, 18, 56, 22, TILE.WALL);
  // Post-water landing (cols 63..74)
  fillRect(grid, 63, 21, 74, 23, TILE.CARPET);
  // Long Buggy Lava Chasm (cols 75..96) -> Tux 3-Window cycling + mid pillars!
  fillRect(grid, 75, 22, 96, 23, TILE.BUGGY_LAVA);
  fillRect(grid, 83, 18, 84, 22, TILE.WALL); // Mid-chasm pillar
  fillRect(grid, 90, 17, 91, 22, TILE.WALL); // Second pillar
  // Final Wing Floor 1 (cols 97..132)
  fillRect(grid, 97, 21, 132, 23, TILE.CARPET);

  // Floor 2 (row 14)
  fillRect(grid, 11, 14, 25, 15, TILE.CARPET);
  fillRect(grid, 30, 14, 41, 15, TILE.CARPET);
  fillRect(grid, 63, 14, 73, 15, TILE.CARPET);
  fillRect(grid, 99, 14, 114, 15, TILE.CARPET);
  fillRect(grid, 118, 14, 132, 15, TILE.CARPET);

  // Floor 3 (row 7)
  fillRect(grid, 15, 7, 37, 8, TILE.CARPET);
  fillRect(grid, 70, 7, 80, 8, TILE.CARPET);
  fillRect(grid, 84, 9, 89, 9, TILE.SEMISOLID);
  fillRect(grid, 93, 9, 98, 9, TILE.SEMISOLID);

  // Stairs connecting floors
  fillRect(grid, 16, 14, 17, 20, TILE.STAIRS);
  fillRect(grid, 34, 7, 35, 13, TILE.STAIRS);
  fillRect(grid, 68, 14, 69, 20, TILE.STAIRS);
  fillRect(grid, 102, 14, 103, 20, TILE.STAIRS);

  // Semisolid shelves & Bouncy Blue / Fast Green combos
  fillRect(grid, 8, 18, 10, 18, TILE.SEMISOLID);
  fillRect(grid, 45, 12, 52, 12, TILE.SEMISOLID);
  fillRect(grid, 55, 12, 61, 12, TILE.SEMISOLID);
  fillRect(grid, 19, 21, 24, 21, TILE.FAST_GREEN);
  grid[21][26] = TILE.BOUNCY_BLUE;
  grid[21][73] = TILE.BOUNCY_BLUE;
  fillRect(grid, 106, 21, 111, 21, TILE.FAST_GREEN);
  grid[21][114] = TILE.BOUNCY_BLUE;

  // Cyber Spikes (flashing rainbow neon!)
  fillRect(grid, 13, 20, 14, 20, TILE.CYBER_SPIKE);
  fillRect(grid, 31, 20, 32, 20, TILE.CYBER_SPIKE);
  grid[13][22] = TILE.CYBER_SPIKE;
  fillRect(grid, 108, 13, 109, 13, TILE.CYBER_SPIKE);
  fillRect(grid, 116, 20, 118, 20, TILE.CYBER_SPIKE);

  // Computers on Desks decor
  addDesks(grid, 21, [4, 28, 37, 65, 99, 121]);
  addDesks(grid, 14, [13, 32, 65, 105, 123]);
  addDesks(grid, 7, [20, 29, 75]);

  return {
    index: 1,
    name: 'Level 2: Midterms',
    subtitle: 'Multi-Floor Labs — Deep Error Water, Cyber Spikes & Faster Students',
    theme: 'midterms',
    cols,
    rows,
    grid,
    spawn: { x: 3 * TILE_SIZE, y: 21 * TILE_SIZE },
    goal: { x: 127 * TILE_SIZE, y: 14 * TILE_SIZE - 76, w: 54, h: 76, active: true },
    introDialogue: {
      text: 'Midterms are hitting hard! Students are faster across floors — press 1 for Tux Suit and 2 for Computer Mouse. Distract or lasso students safely!',
      pose: 'explain',
    },
    powerUps: [
      { x: 6 * TILE_SIZE, y: 20 * TILE_SIZE - 8, kind: 'tux', respawnable: true },
      { x: 9 * TILE_SIZE, y: 20 * TILE_SIZE - 8, kind: 'mouse', respawnable: true },
      { x: 39 * TILE_SIZE, y: 20 * TILE_SIZE - 8, kind: 'tux', respawnable: true },
      { x: 72 * TILE_SIZE, y: 6 * TILE_SIZE - 8, kind: 'mouse', respawnable: true },
    ],
    checkpoints: [
      { x: 38 * TILE_SIZE, y: 21 * TILE_SIZE },
      { x: 72 * TILE_SIZE, y: 14 * TILE_SIZE },
      { x: 100 * TILE_SIZE, y: 21 * TILE_SIZE },
    ],
    elevators: [
      { x: 26.8 * TILE_SIZE, topY: 7 * TILE_SIZE, bottomY: 14 * TILE_SIZE, w: TILE_SIZE * 2.5, speed: 120 },
      { x: 114.8 * TILE_SIZE, topY: 14 * TILE_SIZE, bottomY: 20.5 * TILE_SIZE, w: TILE_SIZE * 2.5, speed: 125 },
    ],
    doors: [
      { id: 'L2_A', targetId: 'L2_B', x: 65 * TILE_SIZE, y: 14 * TILE_SIZE - 68, w: 44, h: 68, label: 'LAB-204' },
      { id: 'L2_B', targetId: 'L2_A', x: 71 * TILE_SIZE, y: 7 * TILE_SIZE - 68, w: 44, h: 68, label: 'ROOF-3F' },
    ],
    enemies: [
      // Bugs (2 tiles/s, fall off ledges)
      { type: 'bug', x: 20 * TILE_SIZE, y: 14 * TILE_SIZE, dir: -1, variant: 0 },
      { type: 'bug', x: 24 * TILE_SIZE, y: 7 * TILE_SIZE, dir: 1, variant: 1 },
      { type: 'bug', x: 76 * TILE_SIZE, y: 7 * TILE_SIZE, dir: -1, variant: 2 },
      { type: 'bug', x: 108 * TILE_SIZE, y: 21 * TILE_SIZE, dir: -1, variant: 1 },
      // 1960s Retro Bots (all 3 visual designs!)
      { type: 'bot', x: 22 * TILE_SIZE, y: 21 * TILE_SIZE, variant: 0, dir: -1 },
      { type: 'bot', x: 35 * TILE_SIZE, y: 14 * TILE_SIZE, variant: 1, dir: -1 },
      { type: 'bot', x: 30 * TILE_SIZE, y: 7 * TILE_SIZE, variant: 2, dir: -1 },
      { type: 'bot', x: 67 * TILE_SIZE, y: 21 * TILE_SIZE, variant: 0, dir: 1 },
      { type: 'bot', x: 105 * TILE_SIZE, y: 14 * TILE_SIZE, variant: 1, dir: -1 },
      { type: 'bot', x: 122 * TILE_SIZE, y: 14 * TILE_SIZE, variant: 2, dir: -1 },
    ],
    students: [
      // Faster & more persistent across floors (all 6 diverse college students!)
      { x: 18 * TILE_SIZE, y: 21 * TILE_SIZE, speed: 128, canClimbStairs: true, aggroRange: 440, style: 0 },
      { x: 33 * TILE_SIZE, y: 14 * TILE_SIZE, speed: 132, canClimbStairs: true, aggroRange: 460, style: 2 },
      { x: 66 * TILE_SIZE, y: 14 * TILE_SIZE, speed: 134, canClimbStairs: true, aggroRange: 460, style: 3 },
      { x: 104 * TILE_SIZE, y: 21 * TILE_SIZE, speed: 138, canClimbStairs: true, aggroRange: 480, style: 4 },
      { x: 121 * TILE_SIZE, y: 14 * TILE_SIZE, speed: 136, canClimbStairs: true, aggroRange: 460, style: 5 },
    ],
    triggers: [
      {
        x: 40 * TILE_SIZE,
        w: 100,
        once: true,
        text: 'Deep Error Water ahead! Switch to Tux Suit (1) for smooth 360° underwater swimming — remember, Error Water pulses every 10 seconds!',
        pose: 'pointRight',
      },
      {
        x: 73 * TILE_SIZE,
        w: 110,
        once: true,
        text: 'Massive Buggy Lava chasm! Remember: max 3 Computer Windows at once — placing a 4th closes the oldest one!',
        pose: 'pointUp',
      },
    ],
  };
}

// ============================================================================
// LEVEL 3: FINALS (+ DEADLINE BOSS ARENA)
// ============================================================================
function buildLevel3() {
  const cols = 152;
  const rows = 24;
  const grid = createEmptyGrid(cols, rows);
  addBorderWalls(grid);

  // Zone 1: Finals Week Chaos Hallways (cols 1..44)
  fillRect(grid, 1, 21, 44, 23, TILE.CARPET);
  fillRect(grid, 10, 14, 26, 15, TILE.CARPET);
  fillRect(grid, 31, 14, 44, 15, TILE.CARPET);
  fillRect(grid, 14, 7, 39, 8, TILE.CARPET);

  // Multi-direction stairs so students converge from EVERY floor!
  fillRect(grid, 14, 14, 15, 20, TILE.STAIRS);
  fillRect(grid, 24, 7, 25, 13, TILE.STAIRS);
  fillRect(grid, 37, 14, 38, 20, TILE.STAIRS);

  // Fast Green sprints + Bouncy Blue vaults + Cyber Spikes
  fillRect(grid, 17, 21, 22, 21, TILE.FAST_GREEN);
  grid[21][25] = TILE.BOUNCY_BLUE;
  fillRect(grid, 20, 13, 21, 13, TILE.CYBER_SPIKE);
  fillRect(grid, 33, 20, 34, 20, TILE.CYBER_SPIKE);

  // Zone 2: Corrupted Error Water Flood (cols 45..60) + Buggy Lava Gauntlet (cols 64..79)
  fillRect(grid, 45, 16, 60, 22, TILE.ERROR_WATER);
  fillRect(grid, 45, 23, 60, 23, TILE.CARPET);
  fillRect(grid, 51, 14, 52, 19, TILE.WALL);
  grid[15][55] = TILE.CYBER_SPIKE;
  fillRect(grid, 47, 11, 58, 11, TILE.SEMISOLID);

  // Mid island (cols 61..63)
  fillRect(grid, 61, 21, 63, 23, TILE.CARPET);
  grid[21][62] = TILE.BOUNCY_BLUE;

  // Buggy Lava Gauntlet (cols 64..79)
  fillRect(grid, 64, 22, 79, 23, TILE.BUGGY_LAVA);
  fillRect(grid, 69, 17, 71, 17, TILE.SEMISOLID);
  fillRect(grid, 74, 15, 76, 15, TILE.SEMISOLID);
  grid[17][70] = TILE.BOUNCY_BLUE;

  // Zone 3: Final Sprint to BOSS DOOR (cols 80..112)
  fillRect(grid, 80, 21, 112, 23, TILE.CARPET);
  fillRect(grid, 88, 14, 111, 15, TILE.CARPET);
  fillRect(grid, 89, 14, 90, 20, TILE.STAIRS);
  fillRect(grid, 83, 21, 87, 21, TILE.FAST_GREEN);
  grid[21][95] = TILE.BOUNCY_BLUE;
  fillRect(grid, 97, 20, 99, 20, TILE.CYBER_SPIKE);
  fillRect(grid, 101, 21, 105, 21, TILE.FAST_GREEN);
  grid[21][107] = TILE.BOUNCY_BLUE;

  // Thick separation wall between Campus & DeadLine's Boss Arena (cols 113..115)
  fillRect(grid, 113, 2, 115, 23, TILE.WALL);

  // Zone 4: DEADLINE'S BOSS ARENA (cols 116..150)
  fillRect(grid, 116, 21, 150, 23, TILE.CARPET);
  // Two Semisolid dodge balconies
  fillRect(grid, 121, 16, 127, 16, TILE.SEMISOLID);
  fillRect(grid, 138, 16, 144, 16, TILE.SEMISOLID);
  fillRect(grid, 130, 12, 136, 12, TILE.SEMISOLID);
  // Two Bouncy Blue edge escape pads
  grid[21][119] = TILE.BOUNCY_BLUE;
  grid[21][147] = TILE.BOUNCY_BLUE;

  // Computers on Desks decor
  addDesks(grid, 21, [5, 30, 82, 103]);
  addDesks(grid, 14, [12, 34, 93, 100]);
  addDesks(grid, 7, [18, 31]);

  return {
    index: 2,
    name: 'Level 3: Finals Week',
    subtitle: 'Campus Chaos & DeadLine Boss Arena — Restore All Due Dates!',
    theme: 'finals',
    cols,
    rows,
    grid,
    spawn: { x: 3 * TILE_SIZE, y: 21 * TILE_SIZE },
    // Goal Tile unlocks & appears in the Boss Arena center ONLY after defeating DeadLine!
    goal: { x: 132 * TILE_SIZE, y: 21 * TILE_SIZE - 76, w: 54, h: 76, active: false },
    introDialogue: {
      text: 'FINALS WEEK! Everyone is panicking from every direction! Sprint past the gauntlet, enter the Boss Door, and defeat DeadLine to restore the due dates!',
      pose: 'pointRight',
    },
    powerUps: [
      { x: 5 * TILE_SIZE, y: 20 * TILE_SIZE - 8, kind: 'tux', respawnable: true },
      { x: 8 * TILE_SIZE, y: 20 * TILE_SIZE - 8, kind: 'mouse', respawnable: true },
      { x: 43 * TILE_SIZE, y: 20 * TILE_SIZE - 8, kind: 'tux', respawnable: true },
      // Boss Arena safety stations (respawnable so player always has both!)
      { x: 122 * TILE_SIZE, y: 15 * TILE_SIZE - 8, kind: 'mouse', respawnable: true },
      { x: 143 * TILE_SIZE, y: 15 * TILE_SIZE - 8, kind: 'tux', respawnable: true },
    ],
    checkpoints: [
      { x: 42 * TILE_SIZE, y: 21 * TILE_SIZE },
      { x: 82 * TILE_SIZE, y: 21 * TILE_SIZE },
      { x: 121 * TILE_SIZE, y: 21 * TILE_SIZE },
    ],
    elevators: [
      { x: 27.5 * TILE_SIZE, topY: 7 * TILE_SIZE, bottomY: 20.5 * TILE_SIZE, w: TILE_SIZE * 2.5, speed: 135 },
    ],
    doors: [
      {
        id: 'BOSS_DOOR',
        targetId: 'BOSS_ARENA',
        x: 106 * TILE_SIZE,
        y: 14 * TILE_SIZE - 74,
        w: 50,
        h: 74,
        label: 'BOSS',
        isBossDoor: true,
      },
      {
        id: 'BOSS_ARENA',
        targetId: 'BOSS_DOOR',
        x: 117 * TILE_SIZE,
        y: 21 * TILE_SIZE - 74,
        w: 50,
        h: 74,
        label: 'ARENA',
      },
    ],
    enemies: [
      // Bugs
      { type: 'bug', x: 20 * TILE_SIZE, y: 7 * TILE_SIZE, dir: -1, variant: 0 },
      { type: 'bug', x: 36 * TILE_SIZE, y: 14 * TILE_SIZE, dir: -1, variant: 1 },
      { type: 'bug', x: 96 * TILE_SIZE, y: 14 * TILE_SIZE, dir: -1, variant: 2 },
      // 1960s Retro Bots (dense Finals patrol)
      { type: 'bot', x: 21 * TILE_SIZE, y: 21 * TILE_SIZE, variant: 0, dir: -1 },
      { type: 'bot', x: 16 * TILE_SIZE, y: 14 * TILE_SIZE, variant: 1, dir: 1 },
      { type: 'bot', x: 32 * TILE_SIZE, y: 7 * TILE_SIZE, variant: 2, dir: -1 },
      { type: 'bot', x: 86 * TILE_SIZE, y: 21 * TILE_SIZE, variant: 0, dir: -1 },
      { type: 'bot', x: 99 * TILE_SIZE, y: 14 * TILE_SIZE, variant: 1, dir: -1 },
      { type: 'bot', x: 103 * TILE_SIZE, y: 21 * TILE_SIZE, variant: 2, dir: -1 },
    ],
    students: [
      // Super active Finals Students converging from ALL directions (all 6 characters!)
      { x: 13 * TILE_SIZE, y: 21 * TILE_SIZE, speed: 155, canClimbStairs: true, aggroRange: 640, style: 0 },
      { x: 23 * TILE_SIZE, y: 14 * TILE_SIZE, speed: 158, canClimbStairs: true, aggroRange: 660, style: 1 },
      { x: 33 * TILE_SIZE, y: 7 * TILE_SIZE, speed: 160, canClimbStairs: true, aggroRange: 680, style: 2 },
      { x: 39 * TILE_SIZE, y: 21 * TILE_SIZE, speed: 162, canClimbStairs: true, aggroRange: 660, style: 3 },
      { x: 91 * TILE_SIZE, y: 14 * TILE_SIZE, speed: 160, canClimbStairs: true, aggroRange: 640, style: 4 },
      { x: 94 * TILE_SIZE, y: 21 * TILE_SIZE, speed: 158, canClimbStairs: true, aggroRange: 640, style: 5 },
    ],
    boss: {
      x: 141 * TILE_SIZE,
      y: 21 * TILE_SIZE,
      arena: {
        minX: 116.5 * TILE_SIZE,
        maxX: 149.5 * TILE_SIZE,
        floorY: 21 * TILE_SIZE,
      },
    },
    triggers: [
      {
        x: 103 * TILE_SIZE,
        w: 140,
        once: true,
        text: "There's the BOSS DOOR! Make sure you have your Computer Mouse ready — press E or ↑ to face DeadLine!",
        pose: 'pointUp',
      },
    ],
  };
}

export function buildAllLevels() {
  return [buildLevel1(), buildLevel2(), buildLevel3()];
}
