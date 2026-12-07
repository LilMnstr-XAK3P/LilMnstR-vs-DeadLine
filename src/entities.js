import {
  TILE,
  TILE_SIZE,
  GRAVITY,
  BUG_WALK_SPEED,
  BOT_WALK_SPEED,
  LASER_LIFETIME,
  LASER_SPEED,
  SLIDING_MOUSE_SPEED,
  LASSO_RANGE,
} from './constants.js';
import { getTileAt, isSolidTile, moveAndCollide, rectsOverlap, checkTilesInRect } from './physics.js';

// ============================================================================
// ENEMY 1: COMPUTER BUG
// Walks at EXACTLY 2 tiles/s, FALLS OFF LEDGES (no edge turnaround), NO attacks.
// CAN be defeated by jumping/stomping on it OR Computer Mouse power-up.
// ============================================================================
export class ComputerBug {
  constructor(x, y, dir = -1, variant = 0) {
    this.type = 'bug';
    this.variant = variant % 3; // 0 = circuit beetle, 1 = glitch centipede, 2 = data tick
    this.w = 38;
    this.h = 28;
    this.x = x;
    this.y = y - this.h;
    this.vx = dir * BUG_WALK_SPEED; // Exact 2 tiles/s = 80 px/s
    this.vy = 0;
    this.dir = dir;
    this.alive = true;
    this.animTime = Math.random() * 10;
    this.glitchTimer = 0;
  }

  update(dt, game) {
    if (!this.alive) return;
    this.animTime += dt * 10;
    this.glitchTimer += dt;
    this.vx = this.dir * BUG_WALK_SPEED;
    this.vy = Math.min(this.vy + GRAVITY * dt, 850);

    // Moves and intentionally FALLS OFF LEDGES (no cliff-turnaround!)
    const col = moveAndCollide(this, dt, game.level, {
      computerWindows: game.computerWindows,
      elevators: game.elevators,
    });
    if (col.hitWall) {
      this.dir *= -1;
      this.vx = this.dir * BUG_WALK_SPEED;
    }

    // Despawn if falls into Buggy Lava
    if (
      checkTilesInRect(game.level, this.x, this.y, this.w, this.h, (t) => t === TILE.BUGGY_LAVA).length > 0
    ) {
      this.alive = false;
      game.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#22c55e', 8);
    }
  }

  defeat(game, method = 'STOMP') {
    if (!this.alive) return;
    this.alive = false;
    game.score += 100;
    game.audio.playBugStomp();
    game.spawnSpriteEffect(this.x + this.w / 2, this.y + this.h / 2, 'explosion', 0.42);
    game.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#a3e635', 10);
    game.spawnFloatingText(this.x + this.w / 2, this.y - 8, `${method}! +100`, '#a3e635');
  }
}

// ============================================================================
// ENEMY 2: 1960s RETRO-FUTURISTIC AI BOT
// 3 distinct 1960s sci-fi cartoon robot designs.
// Patrols platforms & TURNS AROUND NEAR LEDGES (never walks off cliffs).
// CANNOT be jumped on (stomping hurts LilMnstR).
// Must be defeated with Computer Mouse power-up (sliding mouse or laser).
// ============================================================================
export class RetroBot {
  constructor(x, y, variant = 0, dir = -1) {
    this.type = 'bot';
    this.variants = ['chrome_rosie', 'crt_boxy', 'saucer_tread'];
    this.variant = this.variants[variant % this.variants.length];
    this.w = 38;
    this.h = 52;
    this.x = x;
    this.y = y - this.h;
    this.dir = dir;
    this.vx = dir * BOT_WALK_SPEED;
    this.vy = 0;
    this.alive = true;
    this.animTime = Math.random() * 10;
  }

  update(dt, game) {
    if (!this.alive) return;
    this.animTime += dt * 7;

    // Edge-turnaround check BEFORE walking off a ledge
    const aheadX = this.dir > 0 ? this.x + this.w + 6 : this.x - 6;
    const footRow = Math.floor((this.y + this.h + 4) / TILE_SIZE);
    const aheadCol = Math.floor(aheadX / TILE_SIZE);
    const tileBelowAhead = getTileAt(game.level, aheadCol, footRow);
    const hasFloorAhead =
      isSolidTile(tileBelowAhead) || tileBelowAhead === TILE.SEMISOLID;

    if (!hasFloorAhead && this.vy === 0) {
      this.dir *= -1;
    }

    this.vx = this.dir * BOT_WALK_SPEED;
    this.vy = Math.min(this.vy + GRAVITY * dt, 850);

    const col = moveAndCollide(this, dt, game.level, {
      computerWindows: game.computerWindows,
      elevators: game.elevators,
    });
    if (col.hitWall) {
      this.dir *= -1;
    }
  }

  defeat(game) {
    if (!this.alive) return;
    this.alive = false;
    game.score += 250;
    game.audio.playBotZap();
    game.addScreenShake(5, 0.16);
    game.spawnSpriteEffect(this.x + this.w / 2, this.y + this.h / 2, 'explosion', 0.48);
    game.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#38bdf8', 14);
    game.spawnFloatingText(this.x + this.w / 2, this.y - 10, 'BOT ZAPPED! +250', '#38bdf8');
  }
}

// ============================================================================
// NON-COMBAT OBSTACLE: PANICKED STUDENTS
// STRICT NON-VIOLENCE: LilMnstR CANNOT fight or hurt students.
// Chase LilMnstR to beg for extensions; latching on slows LilMnstR (no damage).
// Counterplay: Platforming, Distract with Sliding Mouse, or Lasso & Toss safely.
// ============================================================================
const STUDENT_SHOUTS = ['F?!', 'HELP!', 'PAST DUE?!', 'EXTENSION?!', 'MY CODE!!'];
const STUDENT_PALETTES = [
  { skin: '#f3c6a5', hoodie: '#ef4444', hair: '#1e1b4b', pants: '#334155', prop: 'laptop' },
  { skin: '#8d5524', hoodie: '#8b5cf6', hair: '#0f172a', pants: '#1e293b', prop: 'papers' },
  { skin: '#e0ac69', hoodie: '#f59e0b', hair: '#7c2d12', pants: '#374151', prop: 'laptop' },
  { skin: '#f8d5c2', hoodie: '#14b8a6', hair: '#451a03', pants: '#1f2937', prop: 'papers' },
  { skin: '#c68642', hoodie: '#ec4899', hair: '#111827', pants: '#312e81', prop: 'laptop' },
];

export class PanickedStudent {
  constructor(x, y, options = {}) {
    this.type = 'student';
    this.w = 32;
    this.h = 54;
    this.x = x;
    this.y = y - this.h;
    this.vx = 0;
    this.vy = 0;
    this.facing = -1;
    this.speed = options.speed || 105; // Scales from Level 1 -> Level 2 -> Level 3
    this.canClimbStairs = Boolean(options.canClimbStairs);
    this.aggroRange = options.aggroRange || 420;
    this.style = (options.style || 0) % 6; // 0..5 matches all 6 student run-cycle rows!
    this.palette = STUDENT_PALETTES[(options.style || 0) % STUDENT_PALETTES.length];
    this.shout = STUDENT_SHOUTS[(options.style || 0) % STUDENT_SHOUTS.length];

    this.animTime = Math.random() * 10;
    this.state = 'chase'; // 'chase' | 'distracted' | 'tossed' | 'calmed'
    this.calmTimer = 0;
    this.tossedTimer = 0;
    this.latching = false;
    this.shoutTimer = Math.random() * 2;
  }

  tossSafely(dir, game) {
    this.state = 'tossed';
    this.latching = false;
    this.tossedTimer = 0.75;
    this.calmTimer = 3.2;
    this.vx = dir * 320;
    this.vy = -420;
    this.shout = 'WHOA! OKAY!';
    game.spawnFloatingText(this.x + this.w / 2, this.y - 12, 'SAFELY TOSSED!', '#facc15');
    game.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#fde047', 10);
  }

  shakeOff(playerX) {
    this.latching = false;
    this.state = 'calmed';
    this.calmTimer = 2.0;
    const pushDir = this.x >= playerX ? 1 : -1;
    this.vx = pushDir * 190;
    this.vy = -210;
    this.shout = 'OH! SORRY!';
  }

  update(dt, game) {
    this.animTime += dt * 9;
    this.shoutTimer += dt;
    const player = game.player;

    // 1. Tossed gently through air (non-violent!)
    if (this.state === 'tossed') {
      this.tossedTimer -= dt;
      this.vy = Math.min(this.vy + GRAVITY * dt, 760);
      const col = moveAndCollide(this, dt, game.level, {
        computerWindows: game.computerWindows,
        elevators: game.elevators,
      });
      if (col.onGround || this.tossedTimer <= 0) {
        this.state = 'calmed';
        this.vx *= 0.4;
      }
      return;
    }

    // 2. Calmed down briefly after lasso toss or shake-off
    if (this.state === 'calmed') {
      this.calmTimer -= dt;
      this.vx *= Math.pow(0.08, dt);
      this.vy = Math.min(this.vy + GRAVITY * dt, 800);
      moveAndCollide(this, dt, game.level, {
        computerWindows: game.computerWindows,
        elevators: game.elevators,
      });
      if (this.calmTimer <= 0) {
        this.state = 'chase';
        this.shout = STUDENT_SHOUTS[Math.floor(Math.random() * STUDENT_SHOUTS.length)];
      }
      return;
    }

    // 3. Check for nearby Sliding Computer Mouse distraction!
    let targetX = player.x + player.w / 2;
    let targetY = player.y + player.h / 2;
    let distractedMouse = null;
    let closestMouseDist = 360;
    for (const m of game.slidingMice) {
      if (!m.alive) continue;
      const d = Math.hypot(m.x - this.x, m.y - this.y);
      if (d < closestMouseDist) {
        closestMouseDist = d;
        distractedMouse = m;
      }
    }

    if (distractedMouse) {
      this.state = 'distracted';
      this.latching = false;
      targetX = distractedMouse.x + distractedMouse.w / 2;
      targetY = distractedMouse.y;
      this.shout = 'OOH! MOUSE?!';
    } else {
      this.state = 'chase';
      if (this.shoutTimer > 3.2) {
        this.shoutTimer = 0;
        this.shout = STUDENT_SHOUTS[Math.floor(Math.random() * STUDENT_SHOUTS.length)];
      }
    }

    const dx = targetX - (this.x + this.w / 2);
    const dy = targetY - (this.y + this.h / 2);
    const dist = Math.hypot(dx, dy);

    // Check if student is on stairs and allowed to pursue vertically (Level 2/3)
    const onStairs =
      this.canClimbStairs &&
      checkTilesInRect(game.level, this.x + 4, this.y + 4, this.w - 8, this.h - 4, (t) => t === TILE.STAIRS).length > 0;

    if (distractedMouse || dist < this.aggroRange) {
      const dir = dx >= 0 ? 1 : -1;
      this.facing = dir;

      // Avoid walking straight into Buggy Lava or Cyber Spikes
      const aheadX = dir > 0 ? this.x + this.w + 8 : this.x - 8;
      const aheadCol = Math.floor(aheadX / TILE_SIZE);
      const footRow = Math.floor((this.y + this.h + 4) / TILE_SIZE);
      const midRow = Math.floor((this.y + this.h / 2) / TILE_SIZE);
      const tileBelow = getTileAt(game.level, aheadCol, footRow);
      const tileMid = getTileAt(game.level, aheadCol, midRow);
      const hazardAhead =
        tileBelow === TILE.BUGGY_LAVA ||
        tileBelow === TILE.CYBER_SPIKE ||
        tileMid === TILE.CYBER_SPIKE;

      if (hazardAhead && !distractedMouse) {
        this.vx = 0;
      } else {
        const chaseSpeed = distractedMouse ? this.speed * 1.15 : this.speed;
        this.vx = dir * chaseSpeed;
      }

      if (onStairs && Math.abs(dy) > 26) {
        this.vy = Math.sign(dy) * (this.speed * 0.85);
      } else {
        this.vy = Math.min(this.vy + GRAVITY * dt, 850);
      }
    } else {
      this.vx *= Math.pow(0.05, dt);
      this.vy = Math.min(this.vy + GRAVITY * dt, 850);
    }

    const col = moveAndCollide(this, dt, game.level, {
      computerWindows: game.computerWindows,
      elevators: game.elevators,
    });

    // Small hop if chasing & hits a 1-tile step in Finals/Midterms
    if (col.hitWall && col.onGround && !distractedMouse && this.canClimbStairs) {
      this.vy = -440;
    }

    // Latch-on slowdown check (non-violent!)
    if (!distractedMouse && !player.dying && rectsOverlap(this, player)) {
      this.latching = true;
    } else {
      this.latching = false;
    }
  }
}

// ============================================================================
// FINAL BOSS: DEADLINE
// Tall, menacing VERTICAL LINE body, X eyes, tongue sticking out ("living dead"),
// animated stick-figure legs walking, lunging & hopping around the Boss Arena.
// Shoots text-box projectiles with month names & dates+times.
// ============================================================================
const MONTH_NAMES = [
  'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE',
  'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER',
];
const DATE_TIMES = [
  'OCT 31 11:59 PM',
  'DEC 15 11:59 PM',
  'DUE: 12:00 AM',
  'NOV 18 11:59 PM',
  'PAST DUE: 00:01',
  'FINALS: 8:00 AM',
  'MAY 05 11:59 PM',
];

export class DeadLineBoss {
  constructor(x, y, arenaBounds) {
    this.w = 42;
    this.h = 152; // Tall menacing vertical line body + stick legs
    this.x = x;
    this.y = y - this.h;
    this.vx = 0;
    this.vy = 0;
    this.facing = -1;
    this.arena = arenaBounds; // { minX, maxX, floorY }

    this.maxHp = 18;
    this.hp = 18;
    this.alive = true;
    this.active = false;
    this.defeatTriggered = false;

    this.animTime = 0;
    this.state = 'patrol'; // 'patrol' | 'lunge' | 'hop' | 'shoot'
    this.stateTimer = 1.6;
    this.shootCooldown = 1.5;
    this.castTimer = 0;
    this.defeatedTimer = 0;
    this.hitFlash = 0;
  }

  takeDamage(amount, game) {
    if (!this.alive) return;
    this.hp = Math.max(0, this.hp - amount);
    this.hitFlash = 0.22;
    game.audio.playDeadlineHit();
    game.addScreenShake(8, 0.22);
    game.spawnSpriteEffect(this.x + this.w / 2, this.y + this.h * 0.4, 'explosion', 0.45);
    game.spawnParticles(this.x + this.w / 2, this.y + this.h * 0.4, '#4ade80', 12);
    game.spawnFloatingText(this.x + this.w / 2, this.y - 12, `DEADLINE -${amount}!`, '#facc15');

    if (this.hp <= 0) {
      this.alive = false;
      this.defeatTriggered = true;
      this.defeatedTimer = 3.5;
      game.score += 2000;
      game.onBossDefeated(this);
    }
  }

  update(dt, game) {
    if (!this.alive) {
      if (this.defeatedTimer > 0) this.defeatedTimer = Math.max(0, this.defeatedTimer - dt);
      return;
    }
    if (!this.active) return;
    this.animTime += dt * 7;
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.castTimer > 0) this.castTimer = Math.max(0, this.castTimer - dt);

    const player = game.player;
    const enraged = this.hp <= this.maxHp * 0.5;
    const speedScale = enraged ? 1.38 : 1.0;

    this.facing = player.x + player.w / 2 < this.x + this.w / 2 ? -1 : 1;
    this.stateTimer -= dt;
    this.shootCooldown -= dt;

    if (this.stateTimer <= 0) {
      const roll = Math.random();
      if (roll < 0.34) {
        this.state = 'patrol';
        this.stateTimer = enraged ? 1.2 : 1.7;
      } else if (roll < 0.68) {
        this.state = 'lunge';
        this.stateTimer = 0.85;
        this.vx = this.facing * 290 * speedScale;
      } else {
        this.state = 'hop';
        this.stateTimer = 1.1;
        this.vy = -640;
        this.vx = this.facing * 200 * speedScale;
        game.audio.playBounce();
      }
    }

    if (this.state === 'patrol') {
      const desired = this.facing * 135 * speedScale;
      this.vx += (desired - this.vx) * Math.min(1, dt * 6);
    } else if (this.state === 'lunge') {
      this.vx *= Math.pow(0.4, dt);
    }

    // Shoot month names & dates + times text-box projectiles
    if (this.shootCooldown <= 0) {
      this.shootCooldown = enraged ? 1.25 : 1.85;
      this._fireCalendarAttack(game, enraged);
    }

    this.vy = Math.min(this.vy + GRAVITY * dt, 900);
    moveAndCollide(this, dt, game.level, {});

    // Keep inside arena bounds
    if (this.x < this.arena.minX) {
      this.x = this.arena.minX;
      this.vx = Math.abs(this.vx);
    } else if (this.x + this.w > this.arena.maxX) {
      this.x = this.arena.maxX - this.w;
      this.vx = -Math.abs(this.vx);
    }
  }

  _fireCalendarAttack(game, enraged) {
    game.audio.playDeadlineShoot();
    this.castTimer = 0.36;
    const isDateTime = Math.random() < 0.5;
    const label = isDateTime
      ? DATE_TIMES[Math.floor(Math.random() * DATE_TIMES.length)]
      : MONTH_NAMES[Math.floor(Math.random() * MONTH_NAMES.length)];

    const originX = this.x + this.w / 2;
    const originY = this.y + 52;
    const targetX = game.player.x + game.player.w / 2;
    const targetY = game.player.y + game.player.h / 2;
    const angle = Math.atan2(targetY - originY, targetX - originX);
    const speed = enraged ? 275 : 220;

    game.bossProjectiles.push(
      new BossTextProjectile(
        originX,
        originY,
        Math.cos(angle) * speed,
        Math.sin(angle) * speed,
        label,
        isDateTime
      )
    );

    if (enraged) {
      // Second angled spread shot when below 50% HP
      const secondLabel = MONTH_NAMES[Math.floor(Math.random() * MONTH_NAMES.length)];
      const spreadAngle = angle + (Math.random() < 0.5 ? 0.24 : -0.24);
      game.bossProjectiles.push(
        new BossTextProjectile(
          originX,
          originY + 24,
          Math.cos(spreadAngle) * (speed * 0.9),
          Math.sin(spreadAngle) * (speed * 0.9),
          secondLabel,
          false
        )
      );
    }
  }
}

export class BossTextProjectile {
  constructor(x, y, vx, vy, label, isDateTime) {
    this.label = label;
    this.isDateTime = isDateTime;
    this.w = Math.max(88, label.length * 8.6 + 18);
    this.h = 26;
    this.x = x - this.w / 2;
    this.y = y - this.h / 2;
    this.vx = vx;
    this.vy = vy;
    this.life = 5.5;
    this.alive = true;
  }

  update(dt, game) {
    this.life -= dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.life <= 0) {
      this.alive = false;
      return;
    }
    const wallHits = checkTilesInRect(game.level, this.x, this.y, this.w, this.h, isSolidTile);
    if (wallHits.length > 0) {
      this.alive = false;
      game.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#ef4444', 6);
    }
  }
}

// ============================================================================
// POWER-UP OBJECTS: ComputerWindow (max 3), SlidingMouse, SlowLaser (2.0s), WireLasso
// ============================================================================
export class ComputerWindow {
  constructor(x, y, w, h, id) {
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.id = id;
    this.age = 0;
    const titles = ['term.sh', 'tux_win.exe', 'gradebook.os', 'linux_pad.sh'];
    this.title = titles[id % titles.length];
  }

  update(dt) {
    this.age += dt;
  }
}

export class SlidingMouse {
  constructor(x, y, dir) {
    this.w = 24;
    this.h = 16;
    this.x = x;
    this.y = y;
    this.dir = dir;
    this.vx = dir * SLIDING_MOUSE_SPEED;
    this.vy = -90;
    this.alive = true;
    this.life = 4.5;
    this.cordWave = 0;
  }

  update(dt, game) {
    if (!this.alive) return;
    this.life -= dt;
    this.cordWave += dt * 16;
    if (this.life <= 0) {
      this.alive = false;
      return;
    }

    this.vx = this.dir * SLIDING_MOUSE_SPEED;
    this.vy = Math.min(this.vy + GRAVITY * dt, 780);
    const col = moveAndCollide(this, dt, game.level, {
      computerWindows: game.computerWindows,
      elevators: game.elevators,
    });

    // Wall collision -> disappears!
    if (col.hitWall) {
      this.alive = false;
      game.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#e2e8f0', 8);
      return;
    }

    // Bug / Bot collision -> disappears and defeats enemy!
    for (const enemy of game.enemies) {
      if (!enemy.alive) continue;
      if (rectsOverlap(this, enemy)) {
        enemy.defeat(game, 'MOUSE HIT');
        this.alive = false;
        return;
      }
    }

    // DeadLine Boss collision -> disappears and damages boss!
    if (game.boss && game.boss.alive && game.boss.active && rectsOverlap(this, game.boss)) {
      game.boss.takeDamage(2, game);
      this.alive = false;
    }
  }
}

export class SlowLaser {
  constructor(x, y, dir) {
    this.w = 28;
    this.h = 8;
    this.x = x;
    this.y = y;
    this.dir = dir;
    this.vx = dir * LASER_SPEED;
    this.life = LASER_LIFETIME; // Exact 2.0 seconds!
    this.maxLife = LASER_LIFETIME;
    this.alive = true;
  }

  update(dt, game) {
    if (!this.alive) return;
    this.life -= dt;
    if (this.life <= 0) {
      this.alive = false;
      return;
    }

    this.x += this.vx * dt;

    // Wall hit
    const wallHits = checkTilesInRect(game.level, this.x, this.y, this.w, this.h, isSolidTile);
    if (wallHits.length > 0) {
      this.alive = false;
      game.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#ef4444', 7);
      return;
    }

    // Enemy hit (Bugs & Bots)
    for (const enemy of game.enemies) {
      if (!enemy.alive) continue;
      if (rectsOverlap(this, enemy)) {
        enemy.defeat(game, 'LASER ZAP');
        this.alive = false;
        return;
      }
    }

    // DeadLine Boss hit
    if (game.boss && game.boss.alive && game.boss.active && rectsOverlap(this, game.boss)) {
      game.boss.takeDamage(1, game);
      this.alive = false;
    }
  }
}

export class WireLasso {
  constructor(player) {
    this.player = player;
    this.dir = player.facing;
    this.duration = 0.34;
    this.timer = 0;
    this.maxReach = LASSO_RANGE;
    this.alive = true;
    this.caughtStudent = null;
  }

  update(dt, game) {
    this.timer += dt;
    const progress = this.timer / this.duration;
    if (progress >= 1) {
      this.alive = false;
      return;
    }

    const extend = progress < 0.5 ? progress * 2 : (1 - progress) * 2;
    const reach = this.maxReach * extend;
    const startX = this.player.x + this.player.w / 2;
    const startY = this.player.y + this.player.h * 0.45;
    const tipX = startX + this.dir * reach;
    const tipY = startY;

    this.startX = startX;
    this.startY = startY;
    this.tipX = tipX;
    this.tipY = tipY;

    if (!this.caughtStudent) {
      const box = {
        x: Math.min(startX, tipX) - 18,
        y: startY - 34,
        w: Math.abs(tipX - startX) + 36,
        h: 68,
      };
      for (const s of game.students) {
        if (s.state === 'tossed') continue;
        if (rectsOverlap(box, s)) {
          this.caughtStudent = s;
          // Gently toss the student away in facing direction without hurting them!
          s.tossSafely(this.dir, game);
          break;
        }
      }
    }
  }
}

// ============================================================================
// INTERACTIVE WORLD OBJECTS: Elevator, Pickup, Checkpoint, FloatingText, Particle
// ============================================================================
export class Elevator {
  constructor(x, topY, bottomY, w = TILE_SIZE * 2.5, speed = 115) {
    this.x = x;
    this.topY = topY;
    this.bottomY = bottomY;
    this.y = bottomY;
    this.w = w;
    this.h = 18;
    this.speed = speed;
    this.targetY = topY;
    this.pauseTimer = 0.8;
    this.dx = 0;
    this.dy = 0;
    this.autoLoop = true;
  }

  trigger(audio) {
    this.targetY = Math.abs(this.y - this.topY) < 20 ? this.bottomY : this.topY;
    this.pauseTimer = 0;
    if (audio) audio.playElevatorDing();
  }

  update(dt, audio) {
    const prevY = this.y;
    if (this.pauseTimer > 0) {
      this.pauseTimer -= dt;
      this.dy = 0;
      return;
    }
    const diff = this.targetY - this.y;
    if (Math.abs(diff) <= this.speed * dt) {
      this.y = this.targetY;
      this.pauseTimer = 1.6;
      if (this.autoLoop) {
        this.targetY = this.targetY === this.topY ? this.bottomY : this.topY;
      }
      if (audio) audio.playElevatorDing();
    } else {
      this.y += Math.sign(diff) * this.speed * dt;
    }
    this.dy = this.y - prevY;
  }
}

export class PowerUpPickup {
  constructor(x, y, kind, respawnable = false) {
    this.x = x;
    this.y = y;
    this.w = 42;
    this.h = 42;
    this.kind = kind; // 'tux' | 'mouse'
    this.collected = false;
    this.respawnable = respawnable;
    this.respawnTimer = 0;
    this.bobTime = Math.random() * Math.PI * 2;
  }

  update(dt) {
    this.bobTime += dt * 3.5;
    if (this.collected && this.respawnable) {
      this.respawnTimer -= dt;
      if (this.respawnTimer <= 0) this.collected = false;
    }
  }
}

export class Checkpoint {
  constructor(x, y) {
    this.x = x;
    this.y = y - 64;
    this.w = 34;
    this.h = 64;
    this.activated = false;
  }
}

export class FloatingText {
  constructor(x, y, text, color = '#ffffff') {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.life = 1.15;
    this.maxLife = 1.15;
  }

  update(dt) {
    this.life -= dt;
    this.y -= 42 * dt;
  }
}

export class Particle {
  constructor(x, y, vx, vy, color, size = 4, life = 0.5) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.color = color;
    this.size = size;
    this.life = life;
    this.maxLife = life;
  }

  update(dt) {
    this.life -= dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vy += 420 * dt;
  }
}

export class ErrorPopup {
  constructor(x, y, message = 'ERROR 0x0A: WATER_FAULT') {
    this.x = x;
    this.y = y;
    this.message = message;
    this.life = 2.4;
    this.maxLife = 2.4;
  }

  update(dt) {
    this.life -= dt;
    this.y -= 18 * dt;
  }
}

export class SpriteEffect {
  constructor(x, y, kind = 'explosion', life = 0.42) {
    this.x = x;
    this.y = y;
    this.kind = kind; // 'explosion' | 'splash'
    this.life = life;
    this.maxLife = life;
  }

  update(dt) {
    this.life -= dt;
  }
}
