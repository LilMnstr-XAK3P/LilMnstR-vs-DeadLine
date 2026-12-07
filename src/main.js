import {
  TILE,
  TILE_SIZE,
  VIEW_WIDTH,
  VIEW_HEIGHT,
  MAX_COMPUTER_WINDOWS,
  ERROR_WATER_PULSE_INTERVAL,
} from './constants.js';
import { AssetLoader } from './assets.js';
import { SoundEngine } from './audio.js';
import { InputManager } from './input.js';
import { Player } from './player.js';
import {
  ComputerBug,
  RetroBot,
  PanickedStudent,
  DeadLineBoss,
  ComputerWindow,
  SlidingMouse,
  SlowLaser,
  WireLasso,
  Elevator,
  PowerUpPickup,
  Checkpoint,
  FloatingText,
  Particle,
  ErrorPopup,
  SpriteEffect,
} from './entities.js';
import { buildAllLevels } from './levels.js';
import { DialogueSystem } from './dialogue.js';
import { GameRenderer } from './renderer.js';
import { rectsOverlap } from './physics.js';

class Game {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.canvas.width = VIEW_WIDTH;
    this.canvas.height = VIEW_HEIGHT;

    this.loader = new AssetLoader();
    this.audio = new SoundEngine();
    this.input = new InputManager();
    this.dialogue = new DialogueSystem(this.audio);
    this.sprites = null;
    this.renderer = null;

    this.levels = buildAllLevels();
    this.currentLevelIdx = 0;
    this.level = null;
    this.player = null;

    this.state = 'loading'; // loading | title | playing | paused | level_clear | gameover_bsod | victory
    this.elapsed = 0;
    this.levelTimer = 0;
    this.score = 0;
    this.checkpoint = null;

    // World entities
    this.enemies = [];
    this.students = [];
    this.boss = null;
    this.bossProjectiles = [];
    this.computerWindows = [];
    this.windowCounter = 0;
    this.slidingMice = [];
    this.slowLasers = [];
    this.wireLassos = [];
    this.elevators = [];
    this.doors = [];
    this.powerUps = [];
    this.checkpoints = [];
    this.goal = null;
    this.triggers = [];

    // FX & Timers
    this.particles = [];
    this.floatingTexts = [];
    this.errorPopups = [];
    this.spriteEffects = [];
    this.lastRenderedHp = -1;
    this.tileBounceTimers = new Map();
    this.errorWaterPulseTimer = 0;
    this.errorWaterPulseFlash = 0;
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.inBossArena = false;
    this.camera = { x: 0, y: 0 };

    // DOM UI refs
    this.dom = {
      loadingOverlay: document.getElementById('loading-overlay'),
      loadingBar: document.getElementById('loading-bar-fill'),
      loadingText: document.getElementById('loading-text'),
      titleOverlay: document.getElementById('title-overlay'),
      pauseOverlay: document.getElementById('pause-overlay'),
      levelClearOverlay: document.getElementById('level-clear-overlay'),
      levelClearTitle: document.getElementById('level-clear-title'),
      levelClearStats: document.getElementById('level-clear-stats'),
      bsodOverlay: document.getElementById('bsod-overlay'),
      bsodImg: document.getElementById('bsod-img'),
      victoryOverlay: document.getElementById('victory-overlay'),
      victoryStats: document.getElementById('victory-stats'),
      hudLevel: document.getElementById('hud-level'),
      hudHearts: document.getElementById('hud-hearts'),
      hudPower: document.getElementById('hud-power'),
      hudSlowdownWrap: document.getElementById('hud-slowdown-wrap'),
      hudSlowdownFill: document.getElementById('hud-slowdown-fill'),
      hudScore: document.getElementById('hud-score'),
      hudTimer: document.getElementById('hud-timer'),
      hudErrorCountdown: document.getElementById('hud-error-countdown'),
      btnMute: document.getElementById('btn-mute'),
      btnBgm: document.getElementById('btn-bgm'),
      btnPause: document.getElementById('btn-pause'),
      btnCrt: document.getElementById('btn-crt'),
      stageWrap: document.getElementById('stage-wrap'),
    };

    this._bindButtons();
    window.__GAME__ = this;
  }

  async init() {
    try {
      this.sprites = await this.loader.loadAll((loaded, total) => {
        const pct = Math.round((loaded / total) * 100);
        this.dom.loadingBar.style.width = `${pct}%`;
        this.dom.loadingText.textContent = `Loading LilMnstR Sprites (${loaded}/${total}) — ${pct}%`;
      });

      this.renderer = new GameRenderer(this.canvas, this.sprites);
      // Set exact BSOD asset on Game Over screen
      this.dom.bsodImg.src = 'assets/death-blue-screen/06-blue-screen.png';
      // Preview sprite on Title Screen
      const titleAvatar = document.getElementById('title-avatar');
      if (titleAvatar) titleAvatar.src = 'assets/pointing-talking/05-talking-welcome.png';

      this.dom.loadingOverlay.classList.add('hidden');
      this.setState('title');
      this.loadLevel(0, false);

      let lastTime = performance.now();
      const loop = (now) => {
        const dt = Math.min(1 / 30, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        this.update(dt);
        this.render();
        this.input.endFrame();
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    } catch (err) {
      this.dom.loadingText.textContent = `Asset Load Error: ${err.message}`;
      console.error(err);
    }
  }

  _bindButtons() {
    document.getElementById('btn-start').addEventListener('click', () => {
      this.audio.unlock();
      this.score = 0;
      this.startLevel(0);
    });
    document.querySelectorAll('[data-level-select]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.unlock();
        const idx = Number(btn.dataset.levelSelect);
        this.startLevel(idx);
      });
    });
    const bossPracticeBtn = document.getElementById('btn-boss-practice');
    if (bossPracticeBtn) {
      bossPracticeBtn.addEventListener('click', () => {
        this.audio.unlock();
        this.startLevel(2);
        const arenaDoor = this.doors.find((d) => d.id === 'BOSS_ARENA');
        if (arenaDoor) {
          this.player.x = arenaDoor.x + 20;
          this.player.y = arenaDoor.y + arenaDoor.h - this.player.h;
          this.onEnterDoor({ id: 'BOSS_DOOR' }, arenaDoor);
          this._snapCamera();
        }
      });
    }
    document.getElementById('btn-resume').addEventListener('click', () => this.setState('playing'));
    document.getElementById('btn-restart-level').addEventListener('click', () => this.startLevel(this.currentLevelIdx));
    document.getElementById('btn-back-title').addEventListener('click', () => {
      this.audio.stopBgm();
      this.setState('title');
    });
    document.getElementById('btn-next-level').addEventListener('click', () => {
      if (this.currentLevelIdx + 1 < this.levels.length) {
        this.startLevel(this.currentLevelIdx + 1);
      } else {
        this.setState('victory');
      }
    });
    document.getElementById('btn-bsod-respawn').addEventListener('click', () => this.respawnFromBsod());
    document.getElementById('btn-bsod-restart').addEventListener('click', () => this.startLevel(this.currentLevelIdx));
    document.getElementById('btn-victory-replay').addEventListener('click', () => {
      this.score = 0;
      this.startLevel(0);
    });
    document.getElementById('btn-victory-title').addEventListener('click', () => {
      this.audio.stopBgm();
      this.setState('title');
    });
    this.dom.btnMute.addEventListener('click', () => {
      const m = this.audio.toggleMute();
      this.dom.btnMute.textContent = m ? 'SFX:OFF' : 'SFX:ON';
    });
    this.dom.btnBgm.addEventListener('click', () => {
      this.audio.unlock();
      const b = this.audio.toggleBgm();
      this.dom.btnBgm.textContent = b ? 'BGM:OFF' : 'BGM:ON';
    });
    if (this.dom.btnCrt && this.dom.stageWrap) {
      this.dom.btnCrt.addEventListener('click', () => {
        const isOn = this.dom.stageWrap.classList.toggle('crt-on');
        this.dom.btnCrt.textContent = isOn ? 'CRT:ON' : 'CRT:OFF';
      });
    }
    this.dom.btnPause.addEventListener('click', () => {
      if (this.state === 'playing') this.setState('paused');
      else if (this.state === 'paused') this.setState('playing');
    });
  }

  setState(newState) {
    this.state = newState;
    this.dom.titleOverlay.classList.toggle('hidden', newState !== 'title');
    this.dom.pauseOverlay.classList.toggle('hidden', newState !== 'paused');
    this.dom.levelClearOverlay.classList.toggle('hidden', newState !== 'level_clear');
    this.dom.bsodOverlay.classList.toggle('hidden', newState !== 'gameover_bsod');
    this.dom.victoryOverlay.classList.toggle('hidden', newState !== 'victory');
  }

  startLevel(index) {
    this.currentLevelIdx = index;
    this.loadLevel(index, true);
    this.setState('playing');
    this.audio.unlock();
    const mode = index === 2 ? 'finals' : 'campus';
    this.audio.startBgm(mode);
  }

  loadLevel(index, showDialogue = true) {
    // Rebuild fresh level data so resets are spotless
    this.levels = buildAllLevels();
    this.level = this.levels[index];
    this.levelTimer = 0;
    this.errorWaterPulseTimer = 0;
    this.errorWaterPulseFlash = 0;
    this.inBossArena = false;

    this.player = new Player(this.level.spawn.x, this.level.spawn.y);
    this.checkpoint = { x: this.level.spawn.x, y: this.level.spawn.y };

    // On Level 2 & 3, let player start with both power-ups unlocked or pick them up right beside spawn
    if (index >= 1) {
      this.player.hasTuxSuit = true;
      this.player.hasMouse = true;
      this.player.equippedPower = 'mouse';
    }

    this.enemies = this.level.enemies.map((e) =>
      e.type === 'bug'
        ? new ComputerBug(e.x, e.y, e.dir, e.variant || 0)
        : new RetroBot(e.x, e.y, e.variant, e.dir)
    );
    this.students = this.level.students.map((s) => new PanickedStudent(s.x, s.y, s));
    this.boss = this.level.boss
      ? new DeadLineBoss(this.level.boss.x, this.level.boss.y, this.level.boss.arena)
      : null;

    this.bossProjectiles = [];
    this.computerWindows = [];
    this.windowCounter = 0;
    this.slidingMice = [];
    this.slowLasers = [];
    this.wireLassos = [];
    this.elevators = this.level.elevators.map(
      (el) => new Elevator(el.x, el.topY, el.bottomY, el.w, el.speed)
    );
    this.doors = this.level.doors.map((d) => ({ ...d }));
    this.powerUps = this.level.powerUps.map(
      (p) => new PowerUpPickup(p.x, p.y, p.kind, p.respawnable)
    );
    this.checkpoints = this.level.checkpoints.map((c) => new Checkpoint(c.x, c.y));
    this.goal = { ...this.level.goal };
    this.triggers = (this.level.triggers || []).map((tr) => ({ ...tr, fired: false }));

    this.particles = [];
    this.floatingTexts = [];
    this.errorPopups = [];
    this.spriteEffects = [];
    this.lastRenderedHp = -1;
    this.tileBounceTimers.clear();
    this.dialogue.clear();

    if (showDialogue && this.level.introDialogue) {
      this.dialogue.show(this.level.introDialogue.text, this.level.introDialogue.pose, 4.4, true);
    }

    this._snapCamera();
    this._syncHud();
  }

  respawnFromBsod() {
    this.audio.unlock();
    this.player.resetForCheckpoint(this.checkpoint.x, this.checkpoint.y, true);
    this.computerWindows = [];
    this.bossProjectiles = [];
    if (this.inBossArena && this.boss && this.boss.alive) {
      this.boss.hp = this.boss.maxHp;
      this.boss.x = this.level.boss.x;
      this.boss.y = this.level.boss.y - this.boss.h;
    }
    this.setState('playing');
    this.dialogue.show('Rebooted from checkpoint! Let’s finish this!', 'welcome', 2.8, true);
  }

  // ---- Power-Up Spawners ----
  spawnComputerWindow(x, y, w, h) {
    // Hard Limit: NO MORE THAN 3 Computer Windows at a time!
    // Placing a 4th automatically despawns the oldest window.
    if (this.computerWindows.length >= MAX_COMPUTER_WINDOWS) {
      const oldest = this.computerWindows.shift();
      this.audio.playWindowClose();
      this.spawnParticles(oldest.x + oldest.w / 2, oldest.y + oldest.h / 2, '#93c5fd', 10);
      this.spawnFloatingText(oldest.x + oldest.w / 2, oldest.y - 6, 'OLDEST WINDOW CLOSED', '#93c5fd');
    }
    this.windowCounter++;
    this.computerWindows.push(new ComputerWindow(x, y, w, h, this.windowCounter));
  }

  spawnSlidingMouse(x, y, dir) {
    this.slidingMice.push(new SlidingMouse(x, y, dir));
  }

  spawnSlowLaser(x, y, dir) {
    this.slowLasers.push(new SlowLaser(x, y, dir));
  }

  spawnWireLasso(player) {
    this.wireLassos.push(new WireLasso(player));
  }

  // ---- FX & World Events ----
  spawnParticles(x, y, color, count = 8) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 190;
      this.particles.push(
        new Particle(x, y, Math.cos(angle) * spd, Math.sin(angle) * spd - 90, color, 4 + Math.random() * 3, 0.35 + Math.random() * 0.35)
      );
    }
  }

  spawnFloatingText(x, y, text, color = '#ffffff') {
    this.floatingTexts.push(new FloatingText(x, y, text, color));
  }

  spawnErrorPopup(x, y, msg) {
    this.errorPopups.push(new ErrorPopup(x, y, msg));
  }

  spawnSpriteEffect(x, y, kind = 'explosion', life = 0.42) {
    this.spriteEffects.push(new SpriteEffect(x, y, kind, life));
  }

  addScreenShake(intensity, duration) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  triggerTileBounce(col, row) {
    this.tileBounceTimers.set(`${col},${row}`, 0.32);
  }

  shakeStudentsOffPlayer() {
    for (const s of this.students) {
      if (s.latching) {
        s.shakeOff(this.player.x);
      }
    }
    this.player.grabbedByStudents = 0;
  }

  onEnterDoor(fromDoor, toDoor) {
    if (toDoor.id === 'BOSS_ARENA') {
      this.inBossArena = true;
      this.checkpoint = { x: toDoor.x + 12, y: toDoor.y + toDoor.h };
      if (!this.player.hasMouse) {
        this.player.hasMouse = true;
        this.player.equippedPower = 'mouse';
      }
      if (this.boss && this.boss.alive) {
        this.boss.active = true;
        this.audio.startBgm('boss');
        this.dialogue.show(
          "IT'S DEADLINE! Dodge the months and 11:59 PM due dates, and hit DeadLine with your Computer Mouse (Z/J or X/K)!",
          'pointRight',
          5.0,
          true
        );
      }
    } else if (fromDoor.id === 'BOSS_ARENA') {
      this.inBossArena = false;
      this.audio.startBgm('finals');
    }
  }

  onBossDefeated(boss) {
    this.audio.stopBgm();
    this.audio.playVictoryFanfare();
    this.addScreenShake(14, 0.55);
    this.bossProjectiles = [];
    for (let i = 0; i < 4; i++) {
      this.spawnParticles(
        boss.x + boss.w / 2 + (Math.random() - 0.5) * 40,
        boss.y + i * 34,
        i % 2 === 0 ? '#4ade80' : '#facc15',
        18
      );
    }
    this.spawnFloatingText(boss.x + boss.w / 2, boss.y + 20, 'DEADLINE DEFEATED!!', '#4ade80');
    // Spawn & unlock the final Goal Tile ("DUE DATES RESTORED!")
    this.goal.active = true;
    this.dialogue.show(
      'WE BEAT DEADLINE!! Step into the glowing Goal Tile to restore every student’s assignment due dates!',
      'welcome',
      5.5,
      true
    );
  }

  // ---- Main Update Loop ----
  update(dt) {
    this.elapsed += dt;

    if (this.input.mutePressed) {
      const m = this.audio.toggleMute();
      this.dom.btnMute.textContent = m ? 'SFX: OFF' : 'SFX: ON';
    }

    // BSOD Game Over: press any key to respawn!
    if (this.state === 'gameover_bsod') {
      if (this.input.anyKeyPressed) {
        this.respawnFromBsod();
      }
      return;
    }

    if (this.input.pausePressed && (this.state === 'playing' || this.state === 'paused')) {
      this.setState(this.state === 'playing' ? 'paused' : 'playing');
      return;
    }

    if (this.state !== 'playing') {
      return;
    }

    if (this.input.restartPressed) {
      this.startLevel(this.currentLevelIdx);
      return;
    }

    this.levelTimer += dt;
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      if (this.shakeTimer <= 0) this.shakeIntensity = 0;
    }

    // Update tile bounce animations
    for (const [k, v] of this.tileBounceTimers.entries()) {
      if (v - dt <= 0) this.tileBounceTimers.delete(k);
      else this.tileBounceTimers.set(k, v - dt);
    }

    // Error Water 10-Second Periodic Error Popup & Glitch Pulse!
    this.errorWaterPulseTimer += dt;
    if (this.errorWaterPulseFlash > 0) {
      this.errorWaterPulseFlash = Math.max(0, this.errorWaterPulseFlash - dt * 1.4);
    }
    if (this.errorWaterPulseTimer >= ERROR_WATER_PULSE_INTERVAL) {
      this.errorWaterPulseTimer -= ERROR_WATER_PULSE_INTERVAL;
      this.errorWaterPulseFlash = 1.0;
      this._triggerErrorWaterTenSecondPulse();
    }

    // Update Elevators BEFORE Player so riding sync is rock-solid
    for (const elev of this.elevators) {
      elev.update(dt, this.audio);
    }

    // Update Player
    this.player.update(dt, this.input, this);
    if (this.player.deathComplete) {
      this.setState('gameover_bsod');
      return;
    }

    // Update Computer Windows & Projectiles
    for (const w of this.computerWindows) w.update(dt);
    for (const m of this.slidingMice) m.update(dt, this);
    this.slidingMice = this.slidingMice.filter((m) => m.alive);
    for (const l of this.slowLasers) l.update(dt, this);
    this.slowLasers = this.slowLasers.filter((l) => l.alive);
    for (const lasso of this.wireLassos) lasso.update(dt, this);
    this.wireLassos = this.wireLassos.filter((ls) => ls.alive);

    // Update Enemies (Bugs & 1960s Bots) + Player Combat Collisions
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      enemy.update(dt, this);
      this._resolvePlayerEnemyCollision(enemy);
    }

    // Update Panicked Students (STRICT NON-VIOLENCE: latch-on slowdown only!)
    let latchCount = 0;
    for (const student of this.students) {
      student.update(dt, this);
      if (student.latching) latchCount++;
    }
    this.player.grabbedByStudents = latchCount;

    // Update DeadLine Boss & Month/Date-Time Text Projectiles
    if (this.boss && (this.boss.alive || this.boss.defeatedTimer > 0)) {
      this.boss.update(dt, this);
      if (this.boss.alive && this.boss.active && !this.player.dying && rectsOverlap(this.player, this.boss)) {
        const kb = this.player.x < this.boss.x ? -1 : 1;
        this.player.takeDamage(1, this, kb, false, 'PAST DUE HIT!');
      }
    }
    for (const bp of this.bossProjectiles) {
      bp.update(dt, this);
      if (bp.alive && !this.player.dying && rectsOverlap(this.player, bp)) {
        bp.alive = false;
        const kb = bp.vx >= 0 ? 1 : -1;
        this.player.takeDamage(1, this, kb, false, bp.label);
      }
    }
    this.bossProjectiles = this.bossProjectiles.filter((bp) => bp.alive);

    // Power-Up Pickups
    for (const p of this.powerUps) {
      p.update(dt);
      if (!p.collected && rectsOverlap(this.player, p)) {
        p.collected = true;
        if (p.respawnable) p.respawnTimer = 6.0;
        if (p.kind === 'tux') this.player.grantTuxSuit(this);
        else this.player.grantComputerMouse(this);
      }
    }

    // Checkpoints
    for (const cp of this.checkpoints) {
      if (!cp.activated && rectsOverlap(this.player, cp)) {
        cp.activated = true;
        this.checkpoint = { x: cp.x, y: cp.y + cp.h };
        this.audio.playCheckpoint();
        this.spawnFloatingText(cp.x + cp.w / 2, cp.y - 10, 'CHECKPOINT SAVED!', '#4ade80');
        this.spawnParticles(cp.x + cp.w / 2, cp.y + 12, '#4ade80', 14);
      }
    }

    // Dialogue Triggers
    for (const tr of this.triggers) {
      if (!tr.fired && this.player.x >= tr.x && this.player.x <= tr.x + tr.w) {
        tr.fired = true;
        this.dialogue.show(tr.text, tr.pose, 4.4);
      }
    }

    // Goal Tile Check
    if (this.goal && this.goal.active && !this.player.dying && rectsOverlap(this.player, this.goal)) {
      this._handleGoalReached();
      return;
    }

    // FX Updates
    this.dialogue.update(dt);
    for (const p of this.particles) p.update(dt);
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const ft of this.floatingTexts) ft.update(dt);
    this.floatingTexts = this.floatingTexts.filter((ft) => ft.life > 0);
    for (const ep of this.errorPopups) ep.update(dt);
    this.errorPopups = this.errorPopups.filter((ep) => ep.life > 0);
    for (const fx of this.spriteEffects) fx.update(dt);
    this.spriteEffects = this.spriteEffects.filter((fx) => fx.life > 0);

    // Camera Follow
    this._updateCamera(dt);
    this._syncHud();
  }

  _resolvePlayerEnemyCollision(enemy) {
    if (this.player.dying || !enemy.alive) return;
    if (!rectsOverlap(this.player, enemy)) return;

    const playerBottom = this.player.y + this.player.h;
    const isStomping =
      this.player.vy > 40 && playerBottom - this.player.vy * 0.04 <= enemy.y + enemy.h * 0.55;

    if (enemy.type === 'bug') {
      // BUG: CAN be defeated by jumping/stomping on it!
      if (isStomping) {
        enemy.defeat(this, 'BUG STOMPED');
        this.player.vy = -490;
        this.player.squashX = 1.2;
        this.player.squashY = 0.8;
        this.addScreenShake(4, 0.12);
      } else {
        const kb = this.player.x < enemy.x ? -1 : 1;
        this.player.takeDamage(1, this, kb, false, 'BUG BITE!');
      }
    } else if (enemy.type === 'bot') {
      // BOT: CANNOT be jumped on! Stomping HURTS LilMnstR!
      const kb = this.player.x < enemy.x ? -1 : 1;
      if (isStomping) {
        this.audio.playArmoredClank();
        this.player.takeDamage(1, this, kb, false, 'ARMORED BOT! USE MOUSE!');
      } else {
        this.player.takeDamage(1, this, kb, false, 'BOT ZAP!');
      }
    }
  }

  _triggerErrorWaterTenSecondPulse() {
    // Find visible Error Water surface tiles and burst error popups + retro error beep!
    const startCol = Math.max(0, Math.floor(this.camera.x / TILE_SIZE));
    const endCol = Math.min(this.level.cols - 1, Math.ceil((this.camera.x + VIEW_WIDTH) / TILE_SIZE));
    let spawnedAny = false;
    for (let c = startCol; c <= endCol; c += 5) {
      for (let r = 1; r < this.level.rows; r++) {
        if (
          this.level.grid[r][c] === TILE.ERROR_WATER &&
          this.level.grid[r - 1][c] !== TILE.ERROR_WATER
        ) {
          this.spawnErrorPopup(c * TILE_SIZE + 20, r * TILE_SIZE - 16, 'ERR_10S_WATER_GLITCH');
          spawnedAny = true;
          break;
        }
      }
    }
    if (spawnedAny) {
      this.audio.playErrorBeep();
    }
  }

  _handleGoalReached() {
    this.score += 500;
    this.audio.stopBgm();
    this.audio.playVictoryFanfare();

    if (this.currentLevelIdx + 1 >= this.levels.length) {
      this.dom.victoryStats.textContent = `Final Score: ${this.score}  |  All 3 Semesters Cleared  |  DeadLine Defeated!`;
      this.setState('victory');
    } else {
      this.dom.levelClearTitle.textContent = `${this.level.name} — CLEARED!`;
      this.dom.levelClearStats.textContent = `Score: ${this.score}  |  Time: ${this.levelTimer.toFixed(1)}s`;
      this.setState('level_clear');
    }
  }

  _snapCamera() {
    const maxX = Math.max(0, this.level.cols * TILE_SIZE - VIEW_WIDTH);
    const maxY = Math.max(0, this.level.rows * TILE_SIZE - VIEW_HEIGHT);
    this.camera.x = Math.max(0, Math.min(maxX, this.player.x - VIEW_WIDTH * 0.38));
    this.camera.y = Math.max(0, Math.min(maxY, this.player.y - VIEW_HEIGHT * 0.56));
  }

  _updateCamera(dt) {
    let minX = 0;
    let maxX = Math.max(0, this.level.cols * TILE_SIZE - VIEW_WIDTH);
    if (this.inBossArena && this.level.boss) {
      minX = 115.5 * TILE_SIZE;
      maxX = Math.max(minX, this.level.cols * TILE_SIZE - VIEW_WIDTH);
    }
    const maxY = Math.max(0, this.level.rows * TILE_SIZE - VIEW_HEIGHT);
    const targetX = Math.max(minX, Math.min(maxX, this.player.x - VIEW_WIDTH * 0.4));
    const targetY = Math.max(0, Math.min(maxY, this.player.y - VIEW_HEIGHT * 0.56));
    this.camera.x += (targetX - this.camera.x) * Math.min(1, dt * 8);
    this.camera.y += (targetY - this.camera.y) * Math.min(1, dt * 7);
  }

  _syncHud() {
    if (!this.level || !this.player) return;
    const worldCode = `WORLD 1-${this.currentLevelIdx + 1}`;
    this.dom.hudLevel.textContent = worldCode;

    // Pixel-Art HP Hearts (using supplied heart-full.png & heart-empty.png!)
    if (this.lastRenderedHp !== this.player.hp) {
      this.lastRenderedHp = this.player.hp;
      let html = '';
      for (let i = 0; i < this.player.maxHp; i++) {
        const src =
          i < this.player.hp
            ? 'assets/retro/items/heart-full.png'
            : 'assets/retro/items/heart-empty.png';
        html += `<img src="${src}" alt="${i < this.player.hp ? 'HP' : 'Empty'}" class="hud-heart-icon" />`;
      }
      this.dom.hudHearts.innerHTML = html;
    }

    // Active Power-Up Indicator (classic item box style!)
    if (this.player.equippedPower === 'tux' && this.player.hasTuxSuit) {
      this.dom.hudPower.textContent = `TUX [WIN ${this.computerWindows.length}/${MAX_COMPUTER_WINDOWS}]`;
      this.dom.hudPower.className = 'hud-badge power-tux';
    } else if (this.player.equippedPower === 'mouse' && this.player.hasMouse) {
      this.dom.hudPower.textContent = `MOUSE [Z/X/C]`;
      this.dom.hudPower.className = 'hud-badge power-mouse';
    } else {
      this.dom.hudPower.textContent = `ITEM: NONE`;
      this.dom.hudPower.className = 'hud-badge';
    }

    // Student Slowdown Meter
    if (this.player.slowdownMeter > 0.05) {
      this.dom.hudSlowdownWrap.classList.remove('hidden');
      this.dom.hudSlowdownFill.style.width = `${Math.round(this.player.slowdownMeter * 100)}%`;
    } else {
      this.dom.hudSlowdownWrap.classList.add('hidden');
    }

    this.dom.hudScore.textContent = `SCORE ${String(this.score).padStart(6, '0')}`;
    this.dom.hudTimer.textContent = `TIME ${String(Math.floor(this.levelTimer)).padStart(3, '0')}`;
    const nextErr = Math.max(0, ERROR_WATER_PULSE_INTERVAL - this.errorWaterPulseTimer);
    this.dom.hudErrorCountdown.textContent = `ERR ${nextErr.toFixed(1)}`;
  }

  render() {
    if (!this.renderer || !this.level) return;
    this.renderer.render(this);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  const game = new Game();
  game.init();
});
