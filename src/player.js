import {
  TILE,
  TILE_SIZE,
  WALK_SPEED,
  FAST_GREEN_MULTIPLIER,
  GRAVITY,
  JUMP_VELOCITY,
  BOUNCY_BLUE_VELOCITY,
  TUX_SWIM_SPEED,
  NORMAL_WATER_SPEED,
  STAIR_CLIMB_SPEED,
  PLAYER_WIDTH,
  PLAYER_STAND_HEIGHT,
  PLAYER_CROUCH_HEIGHT,
  MAX_PLAYER_HP,
  MAX_COMPUTER_WINDOWS,
  ERROR_WATER_DAMAGE_INTERVAL,
} from './constants.js';
import { checkTilesInRect, moveAndCollide, rectsOverlap } from './physics.js';

export class Player {
  constructor(x, y) {
    this.w = PLAYER_WIDTH;
    this.h = PLAYER_STAND_HEIGHT;
    this.x = x;
    this.y = y - this.h;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1; // 1 = right, -1 = left

    // Health & Invulnerability
    this.hp = MAX_PLAYER_HP;
    this.maxHp = MAX_PLAYER_HP;
    this.invulnTimer = 0;
    this.hurtFlashTimer = 0;

    // Ground & Jump Feel
    this.onGround = false;
    this.wasOnGround = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.dropThroughTimer = 0;
    this.onFastGreen = false;
    this.fastGreenSfxCooldown = 0;

    // Stairs, Swimming, Crouching
    this.onStairs = false;
    this.climbingStairs = false;
    this.inWater = false;
    this.wasInWater = false;
    this.errorWaterDamageTimer = 0;
    this.isCrouching = false;
    this.crouchTimer = 0;
    this.crouchReleaseTimer = 0;

    // Power-Ups
    this.hasTuxSuit = false;
    this.hasMouse = false;
    this.equippedPower = null; // 'tux' | 'mouse' | null
    this.transformTimer = 0; // plays linux-power-up 01 -> 02 animation
    this.actionCooldown = 0;
    this.laserCooldown = 0;
    this.lassoCooldown = 0;

    // Action / Fighting Pose Overlay
    this.fightPoseTimer = 0;
    this.fightPoseIndex = 0;

    // Animation State Machine
    this.idleTimer = 0;
    this.runAnimTime = 0;
    this.swimAnimTime = 0;
    this.landingTimer = 0; // plays 07 touchdown -> 08 compression -> 09 recovery
    this.takeoffTimer = 0; // plays 02 anticipation -> 03 takeoff
    this.squashX = 1;
    this.squashY = 1;

    // Death Sequence (01-hit -> 05-glitch -> BSOD)
    this.dying = false;
    this.deathTimer = 0;
    this.deathComplete = false;

    // Panicked Students Slowdown (Non-violent latch-on)
    this.grabbedByStudents = 0;
    this.slowdownMeter = 0; // 0..1 visual meter
    this.shakeCounter = 0;
    this.shakeDecayTimer = 0;
    this.lastMoveDir = 0;

    // Elevator & Door interaction
    this.doorCooldown = 0;
    this.ridingElevator = null;
  }

  get isTuxActive() {
    return this.hasTuxSuit && this.equippedPower === 'tux' && this.transformTimer <= 0;
  }

  get isMouseActive() {
    return this.hasMouse && this.equippedPower === 'mouse';
  }

  resetForCheckpoint(x, y, keepPowerUps = true) {
    this.h = PLAYER_STAND_HEIGHT;
    this.x = x;
    this.y = y - this.h;
    this.vx = 0;
    this.vy = 0;
    this.hp = this.maxHp;
    this.invulnTimer = 1.2;
    this.dying = false;
    this.deathTimer = 0;
    this.deathComplete = false;
    this.isCrouching = false;
    this.climbingStairs = false;
    this.inWater = false;
    this.grabbedByStudents = 0;
    this.slowdownMeter = 0;
    this.errorWaterDamageTimer = 0;
    if (!keepPowerUps) {
      this.hasTuxSuit = false;
      this.hasMouse = false;
      this.equippedPower = null;
    }
  }

  grantTuxSuit(game) {
    const firstTime = !this.hasTuxSuit;
    this.hasTuxSuit = true;
    this.equippedPower = 'tux';
    this.transformTimer = 0.72;
    game.audio.playTuxTransform();
    game.spawnFloatingText(this.x + this.w / 2, this.y - 16, 'TUX SUIT EQUIPPED!', '#4ade80');
    game.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#4ade80', 18);
    if (firstTime) {
      game.dialogue.show(
        'Tux Suit online! I can swim 360° through Error Water safely and press Z/J to spawn up to 3 Computer Window platforms!',
        'explain'
      );
    }
  }

  grantComputerMouse(game) {
    const firstTime = !this.hasMouse;
    this.hasMouse = true;
    this.equippedPower = 'mouse';
    game.audio.playPowerPickup();
    game.spawnFloatingText(this.x + this.w / 2, this.y - 16, 'COMPUTER MOUSE!', '#38bdf8');
    game.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#38bdf8', 18);
    if (firstTime) {
      game.dialogue.show(
        'Computer Mouse acquired! Z/J slides a mouse to distract Students or zap Bots, X/K fires a 2s Laser, and C/L lassos Students safely aside!',
        'pointRight'
      );
    }
  }

  takeDamage(amount, game, knockbackDir = 0, instant = false, reason = '') {
    if (this.dying) return;
    if (!instant && this.invulnTimer > 0) return;

    if (instant) {
      this.hp = 0;
    } else {
      this.hp = Math.max(0, this.hp - amount);
    }

    this.invulnTimer = 1.25;
    this.hurtFlashTimer = 0.35;
    game.addScreenShake(instant ? 12 : 7, 0.25);

    if (reason) {
      game.spawnFloatingText(this.x + this.w / 2, this.y - 12, reason, '#fb7185');
    }

    if (this.hp <= 0) {
      this.startDeath(game);
    } else {
      game.audio.playHurt();
      if (knockbackDir !== 0) {
        this.vx = knockbackDir * 240;
      }
      this.vy = -340;
    }
  }

  startDeath(game) {
    if (this.dying) return;
    this.dying = true;
    this.deathTimer = 0;
    this.deathComplete = false;
    this.vx = 0;
    this.vy = -180;
    game.audio.playDeathGlitch();
    game.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#38bdf8', 24);
  }

  update(dt, input, game) {
    // Death animation sequence (01-hit -> 05-glitch -> BSOD)
    if (this.dying) {
      this.deathTimer += dt;
      this.vy = Math.min(this.vy + GRAVITY * dt, 700);
      moveAndCollide(this, dt, game.level, {
        computerWindows: game.computerWindows,
        elevators: game.elevators,
      });
      if (this.deathTimer >= 1.55) {
        this.deathComplete = true;
      }
      return;
    }

    // Cooldowns & timers
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.hurtFlashTimer > 0) this.hurtFlashTimer = Math.max(0, this.hurtFlashTimer - dt);
    if (this.actionCooldown > 0) this.actionCooldown = Math.max(0, this.actionCooldown - dt);
    if (this.laserCooldown > 0) this.laserCooldown = Math.max(0, this.laserCooldown - dt);
    if (this.lassoCooldown > 0) this.lassoCooldown = Math.max(0, this.lassoCooldown - dt);
    if (this.fightPoseTimer > 0) this.fightPoseTimer = Math.max(0, this.fightPoseTimer - dt);
    if (this.dropThroughTimer > 0) this.dropThroughTimer = Math.max(0, this.dropThroughTimer - dt);
    if (this.doorCooldown > 0) this.doorCooldown = Math.max(0, this.doorCooldown - dt);
    if (this.fastGreenSfxCooldown > 0) this.fastGreenSfxCooldown = Math.max(0, this.fastGreenSfxCooldown - dt);
    if (this.landingTimer > 0) this.landingTimer = Math.max(0, this.landingTimer - dt);
    if (this.takeoffTimer > 0) this.takeoffTimer = Math.max(0, this.takeoffTimer - dt);
    if (this.crouchReleaseTimer > 0) this.crouchReleaseTimer = Math.max(0, this.crouchReleaseTimer - dt);

    // Relax squash & stretch smoothly
    this.squashX += (1 - this.squashX) * Math.min(1, dt * 14);
    this.squashY += (1 - this.squashY) * Math.min(1, dt * 14);

    // Transformation freeze-beat
    if (this.transformTimer > 0) {
      this.transformTimer = Math.max(0, this.transformTimer - dt);
      return;
    }

    // Power-up switching (1 = Tux Suit, 2 = Computer Mouse)
    if (input.selectTux && this.hasTuxSuit && this.equippedPower !== 'tux') {
      this.equippedPower = 'tux';
      this.transformTimer = 0.42;
      game.audio.playTuxTransform();
      game.spawnFloatingText(this.x + this.w / 2, this.y - 12, 'TUX SUIT!', '#4ade80');
    } else if (input.selectMouse && this.hasMouse && this.equippedPower !== 'mouse') {
      this.equippedPower = 'mouse';
      game.audio.playPowerPickup();
      game.spawnFloatingText(this.x + this.w / 2, this.y - 12, 'MOUSE EQUIPPED!', '#38bdf8');
    }

    // Check water & stairs overlap
    const waterHits = checkTilesInRect(
      game.level,
      this.x + 4,
      this.y + 8,
      this.w - 8,
      this.h - 12,
      (t) => t === TILE.ERROR_WATER
    );
    this.wasInWater = this.inWater;
    this.inWater = waterHits.length > 0;
    if (this.inWater && !this.wasInWater) {
      game.audio.playSplash();
      game.spawnSpriteEffect(this.x + this.w / 2, this.y + this.h - 14, 'splash', 0.44);
      game.spawnParticles(this.x + this.w / 2, this.y + this.h - 10, '#38bdf8', 10);
      if (!this.isTuxActive) {
        game.spawnErrorPopup(this.x + this.w / 2, this.y - 24, 'ERROR: NO TUX SUIT!');
        game.audio.playErrorBeep();
      }
    }

    const stairHits = checkTilesInRect(
      game.level,
      this.x + 4,
      this.y + 6,
      this.w - 8,
      this.h - 6,
      (t) => t === TILE.STAIRS
    );
    this.onStairs = stairHits.length > 0;

    // Student slowdown & shake-free calculation
    const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (this.grabbedByStudents > 0) {
      this.slowdownMeter = Math.min(1, 0.35 + this.grabbedByStudents * 0.28);
      if (moveDir !== 0 && moveDir !== this.lastMoveDir) {
        this.shakeCounter++;
        this.shakeDecayTimer = 0.6;
      }
      if (input.jumpPressed) {
        this.shakeCounter += 2;
        this.shakeDecayTimer = 0.6;
      }
      this.shakeDecayTimer = Math.max(0, this.shakeDecayTimer - dt);
      if (this.shakeDecayTimer <= 0) this.shakeCounter = 0;

      if (this.shakeCounter >= 5) {
        // Shake free from students!
        this.shakeCounter = 0;
        game.shakeStudentsOffPlayer();
        game.spawnFloatingText(this.x + this.w / 2, this.y - 16, 'OFFICE HOURS LATER!', '#facc15');
        game.audio.playJump();
      }
    } else {
      this.slowdownMeter = Math.max(0, this.slowdownMeter - dt * 3.5);
      this.shakeCounter = 0;
    }
    if (moveDir !== 0) this.lastMoveDir = moveDir;

    const studentSpeedFactor =
      this.grabbedByStudents > 0
        ? Math.max(0.32, 1 - this.grabbedByStudents * 0.28)
        : 1.0;

    // Facing direction
    if (moveDir !== 0) {
      this.facing = moveDir;
    }

    // Power-Up Actions (Z/J, X/K, C/L)
    this._handlePowerUpActions(input, game);

    // Door & Elevator interaction
    if (input.interactPressed && this.doorCooldown <= 0) {
      if (this._tryEnterDoor(game)) {
        return;
      }
      this._tryTriggerElevator(game);
    }

    // Movement modes: 1) Tux 360 Swimming, 2) Stairs Climbing, 3) Normal Platforming
    if (this.inWater && this.isTuxActive) {
      this._updateTuxSwimming(dt, input, game, studentSpeedFactor);
    } else if (this.onStairs && (input.up || input.down || this.climbingStairs)) {
      this._updateStairs(dt, input, game, moveDir, studentSpeedFactor);
    } else {
      this.climbingStairs = false;
      this._updatePlatforming(dt, input, game, moveDir, studentSpeedFactor);
    }

    // Error Water damage if NOT wearing Tux Suit
    if (this.inWater && !this.isTuxActive) {
      this.errorWaterDamageTimer += dt;
      if (this.errorWaterDamageTimer >= ERROR_WATER_DAMAGE_INTERVAL) {
        this.errorWaterDamageTimer = 0;
        this.takeDamage(1, game, 0, false, 'ERROR 500!');
        game.spawnErrorPopup(this.x + this.w / 2, this.y - 20, 'ERR_WATER_CORRUPT');
        game.audio.playErrorBeep();
      }
    } else {
      this.errorWaterDamageTimer = 0;
    }

    // Check lethal & damaging hazards (Buggy Lava & Cyber Spikes)
    this._checkHazardTiles(game);

    // Update idle / run / swim animation timers
    this._updateAnimationTimers(dt, moveDir);
  }

  _updateTuxSwimming(dt, input, game, speedFactor) {
    this.climbingStairs = false;
    this.isCrouching = false;
    this._setHitboxHeight(PLAYER_STAND_HEIGHT);

    let dx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    let dy = (input.down ? 1 : 0) - (input.up || input.jumpHeld ? 1 : 0);
    const len = Math.hypot(dx, dy);
    if (len > 0) {
      dx /= len;
      dy /= len;
    }
    const swimSpeed = TUX_SWIM_SPEED * speedFactor;
    this.vx += (dx * swimSpeed - this.vx) * Math.min(1, dt * 10);
    this.vy += (dy * swimSpeed - this.vy) * Math.min(1, dt * 10);

    // Allow jumping cleanly out of top of water surface
    if ((input.jumpPressed || input.up) && !checkTilesInRect(game.level, this.x + 4, this.y - 6, this.w - 8, 8, (t) => t === TILE.ERROR_WATER).length) {
      this.vy = JUMP_VELOCITY * 0.78;
      game.audio.playJump();
    }

    const col = moveAndCollide(this, dt, game.level, {
      computerWindows: game.computerWindows,
      elevators: game.elevators,
    });
    this.onGround = col.onGround;
    this.swimAnimTime += dt * (len > 0 ? 9 : 4);
  }

  _updateStairs(dt, input, game, moveDir, speedFactor) {
    this.climbingStairs = true;
    this.isCrouching = false;
    this._setHitboxHeight(PLAYER_STAND_HEIGHT);

    const climbDir = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    this.vx = moveDir * WALK_SPEED * 0.8 * speedFactor;
    this.vy = climbDir * STAIR_CLIMB_SPEED * speedFactor;

    // Jump off stairs with Space
    if (input.wasPressed(['Space'])) {
      this.climbingStairs = false;
      this.vy = JUMP_VELOCITY;
      this.takeoffTimer = 0.14;
      game.audio.playJump();
    }

    const col = moveAndCollide(this, dt, game.level, {
      computerWindows: game.computerWindows,
      elevators: game.elevators,
      dropThrough: input.down,
    });
    this.onGround = col.onGround;
    if (!this.onStairs || (col.onGround && !input.up && !input.down)) {
      this.climbingStairs = false;
    }
  }

  _updatePlatforming(dt, input, game, moveDir, speedFactor) {
    // Handle crouch / duck
    const wantsCrouch = input.down && this.onGround && !this.inWater;
    if (wantsCrouch) {
      if (!this.isCrouching) {
        this.isCrouching = true;
        this.crouchTimer = 0;
        this._setHitboxHeight(PLAYER_CROUCH_HEIGHT);
      }
      this.crouchTimer += dt;
    } else if (this.isCrouching) {
      // Ensure headroom before standing up
      const standingY = this.y + this.h - PLAYER_STAND_HEIGHT;
      const blocked = checkTilesInRect(
        game.level,
        this.x + 2,
        standingY,
        this.w - 4,
        PLAYER_STAND_HEIGHT - this.h,
        (t) => t === TILE.CARPET || t === TILE.WALL || t === TILE.BOUNCY_BLUE || t === TILE.FAST_GREEN
      ).length > 0;
      if (!blocked) {
        this.isCrouching = false;
        this.crouchReleaseTimer = 0.18;
        this._setHitboxHeight(PLAYER_STAND_HEIGHT);
      }
    }

    // Horizontal speed (exact 6 tiles/s walk speed, boosted on Fast Green, slowed in non-Tux water or by Students)
    let targetSpeed = WALK_SPEED * speedFactor;
    if (this.onFastGreen && this.onGround) {
      targetSpeed *= FAST_GREEN_MULTIPLIER;
      if (Math.abs(moveDir) > 0 && this.fastGreenSfxCooldown <= 0) {
        game.audio.playFastGreen();
        this.fastGreenSfxCooldown = 0.45;
      }
      if (Math.abs(moveDir) > 0) {
        game.spawnParticles(this.x + this.w / 2, this.y + this.h - 4, '#22c55e', 1);
      }
    }
    if (this.inWater && !this.isTuxActive) {
      targetSpeed = NORMAL_WATER_SPEED * speedFactor;
    }
    if (this.isCrouching) {
      targetSpeed *= 0.42;
    }

    const desiredVx = moveDir * targetSpeed;
    const accel = this.onGround ? 18 : 11;
    this.vx += (desiredVx - this.vx) * Math.min(1, dt * accel);
    if (Math.abs(this.vx) < 4 && moveDir === 0) this.vx = 0;

    // Coyote time & jump buffer
    if (this.onGround) {
      this.coyoteTimer = 0.1;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (input.jumpPressed) {
      this.jumpBufferTimer = 0.12;
    } else {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    // Drop through Semisolid / Computer Window with Down + Jump
    if (input.down && input.wasPressed(['Space'])) {
      this.dropThroughTimer = 0.22;
      this.jumpBufferTimer = 0;
      this.y += 4;
      this.onGround = false;
    } else if (this.jumpBufferTimer > 0 && (this.coyoteTimer > 0 || (this.inWater && !this.isTuxActive))) {
      // Exact 5-tile jump!
      this.vy = this.inWater ? JUMP_VELOCITY * 0.65 : JUMP_VELOCITY;
      this.onGround = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.takeoffTimer = 0.14;
      this.squashX = 0.86;
      this.squashY = 1.15;
      if (this.isCrouching) {
        this.isCrouching = false;
        this._setHitboxHeight(PLAYER_STAND_HEIGHT);
      }
      game.audio.playJump();
      game.spawnParticles(this.x + this.w / 2, this.y + this.h, '#e2e8f0', 5);
    }

    // Variable jump height cut when releasing jump early
    if (input.jumpReleased && this.vy < -280) {
      this.vy *= 0.56;
    }

    // Gravity (gentler in water)
    const g = this.inWater ? GRAVITY * 0.42 : GRAVITY;
    this.vy = Math.min(this.vy + g * dt, this.inWater ? 260 : 960);

    // Move & Collide
    this.wasOnGround = this.onGround;
    const col = moveAndCollide(this, dt, game.level, {
      computerWindows: game.computerWindows,
      elevators: game.elevators,
      dropThrough: this.dropThroughTimer > 0,
    });

    this.onGround = col.onGround;
    this.ridingElevator = col.onElevator;
    this.onFastGreen = col.onGround && col.groundTile === TILE.FAST_GREEN;

    // Carry player smoothly with moving elevator
    if (col.onElevator) {
      this.x += col.onElevator.dx;
      this.y += col.onElevator.dy;
    }

    // Landing animation trigger
    if (this.onGround && !this.wasOnGround) {
      this.landingTimer = 0.22;
      this.squashX = 1.16;
      this.squashY = 0.84;
    }

    // Bouncy Blue trampoline launch!
    if (col.onGround && col.groundTile === TILE.BOUNCY_BLUE) {
      this.vy = BOUNCY_BLUE_VELOCITY;
      this.onGround = false;
      this.coyoteTimer = 0;
      this.takeoffTimer = 0.16;
      this.squashX = 0.78;
      this.squashY = 1.26;
      game.audio.playBounce();
      if (col.groundTilePos) {
        game.triggerTileBounce(col.groundTilePos.col, col.groundTilePos.row);
      }
      game.spawnParticles(this.x + this.w / 2, this.y + this.h, '#38bdf8', 12);
      game.spawnFloatingText(this.x + this.w / 2, this.y - 10, 'BOING!', '#38bdf8');
    }
  }

  _setHitboxHeight(newH) {
    if (this.h === newH) return;
    const bottom = this.y + this.h;
    this.h = newH;
    this.y = bottom - newH;
  }

  _handlePowerUpActions(input, game) {
    // Primary action (Z / J)
    if (input.primaryPressed && this.actionCooldown <= 0) {
      if (this.isTuxActive) {
        // Place Computer Window platform (Hard Limit: MAX 3)
        this.actionCooldown = 0.28;
        this.fightPoseTimer = 0.26;
        this.fightPoseIndex = 4; // 05-block.png
        const winW = TILE_SIZE * 2.4;
        const winH = 26;
        const wx = this.x + this.w / 2 + this.facing * (TILE_SIZE * 1.4) - winW / 2;
        const wy = this.y + this.h - 4;
        game.spawnComputerWindow(wx, wy, winW, winH);
        game.audio.playWindowPlace();
        return;
      } else if (this.isMouseActive) {
        // Mode 1: Sliding Mouse Throw
        this.actionCooldown = 0.34;
        this.fightPoseTimer = 0.28;
        this.fightPoseIndex = 1; // 02-jab.png
        const mx = this.facing > 0 ? this.x + this.w + 4 : this.x - 24;
        const my = this.y + this.h - 24;
        game.spawnSlidingMouse(mx, my, this.facing);
        game.audio.playMouseSlide();
        return;
      }
    }

    // Secondary action (X / K): Slow Laser Pointer (auto-equips Mouse if owned!)
    if (input.secondaryPressed && this.laserCooldown <= 0 && this.hasMouse) {
      if (this.equippedPower !== 'mouse') {
        this.equippedPower = 'mouse';
      }
      this.laserCooldown = 0.36;
      this.fightPoseTimer = 0.28;
      this.fightPoseIndex = 2; // 03-cross.png
      const lx = this.facing > 0 ? this.x + this.w + 6 : this.x - 22;
      const ly = this.y + this.h * 0.42;
      game.spawnSlowLaser(lx, ly, this.facing);
      game.audio.playLaser();
      return;
    }

    // Tertiary action (C / L): Mouse Wire Lasso (auto-equips Mouse if owned!)
    if (input.tertiaryPressed && this.lassoCooldown <= 0 && this.hasMouse) {
      if (this.equippedPower !== 'mouse') {
        this.equippedPower = 'mouse';
      }
      this.lassoCooldown = 0.45;
      this.fightPoseTimer = 0.34;
      this.fightPoseIndex = 5; // 06-dodge.png
      game.spawnWireLasso(this);
      game.audio.playLasso();
    }
  }

  _tryEnterDoor(game) {
    const pRect = { x: this.x, y: this.y, w: this.w, h: this.h };
    for (const door of game.doors) {
      if (rectsOverlap(pRect, door)) {
        const dest = game.doors.find((d) => d.id === door.targetId);
        if (dest) {
          this.x = dest.x + dest.w / 2 - this.w / 2;
          this.y = dest.y + dest.h - this.h;
          this.vx = 0;
          this.vy = 0;
          this.doorCooldown = 0.55;
          game.audio.playDoorWarp();
          game.spawnParticles(this.x + this.w / 2, this.y + this.h / 2, '#facc15', 14);
          game.onEnterDoor(door, dest);
          return true;
        }
      }
    }
    return false;
  }

  _tryTriggerElevator(game) {
    for (const elev of game.elevators) {
      const near =
        Math.abs((this.x + this.w / 2) - (elev.x + elev.w / 2)) < elev.w * 0.85 &&
        Math.abs((this.y + this.h) - elev.y) < 36;
      if (near) {
        elev.trigger(game.audio);
        return true;
      }
    }
    return false;
  }

  _checkHazardTiles(game) {
    // Buggy Lava: Instant Death!
    const lavaHits = checkTilesInRect(
      game.level,
      this.x + 5,
      this.y + 8,
      this.w - 10,
      this.h - 10,
      (t) => t === TILE.BUGGY_LAVA
    );
    if (lavaHits.length > 0) {
      this.takeDamage(this.maxHp, game, 0, true, 'SYNTAX ERROR! FATAL!');
      return;
    }

    // Cyber Spikes: Hurts LilMnstR on contact
    const spikeHits = checkTilesInRect(
      game.level,
      this.x + 6,
      this.y + 10,
      this.w - 12,
      this.h - 12,
      (t) => t === TILE.CYBER_SPIKE
    );
    if (spikeHits.length > 0) {
      this.takeDamage(1, game, -this.facing, false, 'CYBER SPIKE!');
    }
  }

  _updateAnimationTimers(dt, moveDir) {
    if (this.onGround && Math.abs(this.vx) > 20) {
      this.idleTimer = 0;
      const speedMul = this.onFastGreen ? 1.55 : 1.0;
      this.runAnimTime += dt * 11 * speedMul;
    } else if (this.onGround && moveDir === 0 && !this.isCrouching) {
      this.idleTimer += dt;
    } else {
      this.idleTimer = 0;
    }
  }

  /**
   * STRICT SPRITE STATE MACHINE — Returns ONLY loaded PNG images from the 10 provided packs.
   */
  getCurrentSprite(sprites) {
    // 1. Death sequence (01-hit-reaction -> 05-glitch-out)
    if (this.dying) {
      const idx = Math.min(4, Math.floor(this.deathTimer / 0.28));
      return sprites.death[idx];
    }

    // 2. Linux Tux Suit transformation transition (01-linux-pickup -> 02-tux-transformation)
    if (this.transformTimer > 0) {
      return this.transformTimer > 0.36
        ? sprites.linuxPowerUp[0]
        : sprites.linuxPowerUp[1];
    }

    // 3. Active Tux Penguin animations
    if (this.isTuxActive) {
      if (this.inWater) {
        if (this.vy > 75) {
          const di = Math.floor(this.swimAnimTime * 0.7) % sprites.penguinDive.length;
          return sprites.penguinDive[di];
        }
        const si = Math.floor(this.swimAnimTime) % sprites.penguinSwim.length;
        return sprites.penguinSwim[si];
      }
      if (this.isCrouching) {
        return this.crouchTimer < 0.12 ? sprites.penguinDuck[0] : sprites.penguinDuck[1];
      }
      if (!this.onGround) {
        if (this.vy < -180) return sprites.penguinJump[0];
        if (Math.abs(this.vy) <= 180) return sprites.penguinJump[1];
        return sprites.penguinJump[2];
      }
      if (Math.abs(this.vx) > 22) {
        const wi = Math.floor(this.runAnimTime * 0.65) % sprites.penguinWalk.length;
        return sprites.penguinWalk[wi];
      }
      return sprites.penguinIdle[0];
    }

    // 4. Fighting / Power-Up Action poses (Mouse throw, laser aim, wire lasso, window place)
    if (this.fightPoseTimer > 0) {
      return sprites.fight[this.fightPoseIndex] || sprites.fight[0];
    }

    // 5. Jump & Landing Animation (9 frames)
    if (!this.onGround && !this.climbingStairs) {
      if (this.takeoffTimer > 0.08) return sprites.jump[1]; // 02-anticipation
      if (this.takeoffTimer > 0) return sprites.jump[2];    // 03-takeoff
      if (this.vy < -170) return sprites.jump[3];           // 04-rising
      if (Math.abs(this.vy) <= 170) return sprites.jump[4]; // 05-apex
      return sprites.jump[5];                               // 06-descending
    }

    // Landing touchdown -> compression -> recovery
    if (this.landingTimer > 0 && Math.abs(this.vx) < 40 && !this.isCrouching) {
      if (this.landingTimer > 0.15) return sprites.jump[6]; // 07-touchdown
      if (this.landingTimer > 0.07) return sprites.jump[7]; // 08-landing-compression
      return sprites.jump[8];                               // 09-recovery
    }

    // 6. Crouch & Duck Animation (8 frames)
    if (this.isCrouching) {
      if (this.crouchTimer < 0.06) return sprites.crouch[1]; // 02-start-lowering
      if (this.crouchTimer < 0.12) return sprites.crouch[2]; // 03-half-crouch
      if (this.crouchTimer < 0.22) return sprites.crouch[3]; // 04-crouch
      if (this.crouchTimer < 0.30) return sprites.crouch[4]; // 05-start-duck
      return sprites.crouch[5];                              // 06-duck
    }
    if (this.crouchReleaseTimer > 0) {
      return this.crouchReleaseTimer > 0.09
        ? sprites.crouch[6] // 07-release-duck
        : sprites.crouch[7]; // 08-rising
    }

    // 7. Ground Running Cycle (6 frames) & Stair Climbing
    if (Math.abs(this.vx) > 22 || (this.climbingStairs && Math.abs(this.vy) > 10)) {
      const idx = Math.floor(this.runAnimTime) % sprites.run.length;
      return sprites.run[idx];
    }

    // 8. Timed Idle Progression (6 frames: standing -> relaxed -> weight-shift -> looking -> wrist -> bored)
    if (this.idleTimer < 1.8) return sprites.idle[0];
    if (this.idleTimer < 3.6) return sprites.idle[1];
    if (this.idleTimer < 5.4) return sprites.idle[2];
    if (this.idleTimer < 7.2) return sprites.idle[3];
    if (this.idleTimer < 9.2) return sprites.idle[4];
    return sprites.idle[5];
  }
}
