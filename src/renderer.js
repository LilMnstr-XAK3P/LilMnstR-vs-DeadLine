import {
  TILE,
  TILE_SIZE,
  VIEW_WIDTH,
  VIEW_HEIGHT,
  PLAYER_RENDER_SIZE,
} from './constants.js';

const PIXEL_FONT = '"Press Start 2P", "Courier New", monospace';
const RETRO_FONT = '"VT323", "Courier New", monospace';

function pxRect(ctx, x, y, w, h, fill, stroke = '#000000', lw = 2) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(rx, ry, rw, rh);
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lw;
    ctx.strokeRect(rx + lw / 2, ry + lw / 2, rw - lw, rh - lw);
  }
}

export class GameRenderer {
  constructor(canvas, sprites) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.sprites = sprites;
  }

  render(game) {
    const ctx = this.ctx;
    const level = game.level;
    const t = game.elapsed;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    const shakeX = game.shakeTimer > 0 ? Math.round((Math.random() - 0.5) * game.shakeIntensity * 2) : 0;
    const shakeY = game.shakeTimer > 0 ? Math.round((Math.random() - 0.5) * game.shakeIntensity * 2) : 0;

    // 1. Parallax 16-bit College Hallway Background (using supplied campus-props PNGs!)
    this._drawBackground(ctx, level, game.camera.x, game.camera.y, t, game.inBossArena);

    ctx.save();
    ctx.translate(Math.round(-game.camera.x + shakeX), Math.round(-game.camera.y + shakeY));

    // 2. Visible Tilemap (using supplied hazards-and-platforms & campus-props PNGs!)
    this._drawTiles(ctx, game, t);

    // 3. Elevators, Doors, Checkpoints, Goal Tile
    this._drawElevators(ctx, game.elevators, t);
    this._drawDoors(ctx, game.doors, game.player, t);
    this._drawCheckpoints(ctx, game.checkpoints, t);
    this._drawGoalTile(ctx, game.goal, t);

    // 4. Power-Up Pickups & Stations
    this._drawPowerUps(ctx, game.powerUps, t);

    // 5. Tux Computer Window Platforms (max 3)
    this._drawComputerWindows(ctx, game.computerWindows);

    // 6. Enemies, Panicked Students & Green Zombie DeadLine Boss (ALL animated PNG cycles!)
    for (const enemy of game.enemies) {
      if (!enemy.alive) continue;
      if (enemy.type === 'bug') this._drawBug(ctx, enemy, t);
      else if (enemy.type === 'bot') this._drawRetroBot(ctx, enemy, t);
    }

    for (const student of game.students) {
      this._drawStudent(ctx, student, t);
    }

    if (game.boss && (game.boss.alive || game.boss.defeatedTimer > 0)) {
      this._drawDeadLineBoss(ctx, game.boss, t);
    }

    // 7. Projectiles (Sliding Mouse, Slow Laser, Cord Lasso, Calendar Month/Date-Time!)
    for (const m of game.slidingMice) {
      if (m.alive) this._drawSlidingMouse(ctx, m);
    }
    for (const l of game.slowLasers) {
      if (l.alive) this._drawSlowLaser(ctx, l);
    }
    for (const lasso of game.wireLassos) {
      if (lasso.alive) this._drawWireLasso(ctx, lasso);
    }
    for (const bp of game.bossProjectiles) {
      if (bp.alive) this._drawBossProjectile(ctx, bp);
    }

    // 8. LilMnstR (STRICTLY ONLY PROVIDED AVATAR PACK PNGs!)
    this._drawPlayer(ctx, game.player, t);

    // 9. Sprite VFX (Code Explosion & Splash), Pixel Particles, Error Popups, Floating Texts
    this._drawSpriteEffects(ctx, game.spriteEffects);
    this._drawParticles(ctx, game.particles);
    this._drawErrorPopups(ctx, game.errorPopups);
    this._drawFloatingTexts(ctx, game.floatingTexts);

    ctx.restore();

    // 10. Classic Segmented Boss HP Bar & Royal-Blue SNES RPG Dialogue Box
    if (game.boss && game.boss.alive && game.boss.active) {
      this._drawBossHpBar(ctx, game.boss);
    }
    this._drawDialogueBox(ctx, game.dialogue, t);

    ctx.restore();
  }

  _drawBackground(ctx, level, camX, camY, t, inBossArena) {
    const theme = level.theme;
    const [imgLockers, imgBulletin, imgDoor] = this.sprites.props;

    // Stepped 16-bit color-banded hallway backdrop
    const bands = inBossArena
      ? ['#14040a', '#240814', '#330c1c', '#1c0610']
      : theme === 'semester_start'
      ? ['#5c94fc', '#8bb6ff', '#b8d4ff', '#94b8e8']
      : theme === 'midterms'
      ? ['#304a7d', '#45649e', '#5d7fb8', '#3e5888']
      : ['#16162e', '#221c42', '#2e2252', '#17122b'];

    const bandH = Math.ceil(VIEW_HEIGHT / bands.length);
    bands.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.fillRect(0, i * bandH, VIEW_WIDTH, bandH);
      if (i > 0) {
        ctx.fillStyle = bands[i - 1];
        for (let dx = 0; dx < VIEW_WIDTH; dx += 8) {
          ctx.fillRect(dx, i * bandH, 4, 4);
        }
      }
    });

    if ((theme === 'finals' || inBossArena) && Math.floor(t * (inBossArena ? 4 : 2.5)) % 2 === 0) {
      ctx.fillStyle = 'rgba(225, 29, 72, 0.11)';
      ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    }

    // Parallax Layer 1: Pixel acoustic ceiling & fluorescent lights
    const pFar = Math.floor(camX * 0.25);
    ctx.fillStyle = inBossArena || theme === 'finals' ? '#0f1224' : '#334155';
    ctx.fillRect(0, 0, VIEW_WIDTH, 32);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 32, VIEW_WIDTH, 4);

    for (let x = -(pFar % 280); x < VIEW_WIDTH + 280; x += 280) {
      const fx = Math.round(x + 48);
      const on = Math.floor(t * 10 + x) % 19 !== 0;
      pxRect(ctx, fx, 10, 128, 14, on ? (inBossArena ? '#ff5577' : '#f8fafc') : '#475569', '#000', 2);
      if (on) {
        ctx.fillStyle = inBossArena ? 'rgba(255, 85, 119, 0.10)' : 'rgba(255, 255, 255, 0.10)';
        ctx.fillRect(fx + 8, 36, 112, 84);
        ctx.fillRect(fx - 8, 120, 144, 72);
      }
    }

    // Parallax Layer 2: Supplied Pixel-Art Lockers, PAST DUE Bulletin Boards & Classroom Doors!
    const pMid = Math.floor(camX * 0.42);
    const pMidY = Math.floor(camY * 0.18);
    const sectionW = 480;
    const startIdx = Math.floor(pMid / sectionW) - 1;

    for (let i = startIdx; i < startIdx + 5; i++) {
      const bx = Math.round(i * sectionW - pMid);
      const baseY = Math.round(396 - pMidY * 0.35);

      // Lower hallway wainscoting strip
      ctx.fillStyle =
        theme === 'finals' || inBossArena ? '#181830' : theme === 'midterms' ? '#2c426b' : '#5878a8';
      ctx.fillRect(bx, baseY + 54, sectionW, 280);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bx, baseY + 50, sectionW, 4);

      ctx.save();
      ctx.globalAlpha = inBossArena ? 0.52 : theme === 'finals' ? 0.68 : 0.85;

      // Supplied 3-Bay Blue Campus Lockers sprite!
      if (imgLockers) {
        ctx.drawImage(imgLockers, bx + 16, baseY - 42, 138, 142);
      }

      // Supplied "PAST DUE" Cork Bulletin Board sprite!
      if (imgBulletin) {
        ctx.drawImage(imgBulletin, bx + 178, baseY - 34, 132, 102);
      }

      // Supplied Classroom Door 204 sprite!
      if (imgDoor) {
        ctx.drawImage(imgDoor, bx + 332, baseY - 46, 116, 148);
      }

      ctx.restore();

      // Classic Pixel Hanging Campus Banner
      const banX = bx + 148;
      const banY = 52;
      const banFill = inBossArena ? '#991b1b' : theme === 'finals' ? '#b91c1c' : theme === 'midterms' ? '#1d4ed8' : '#0f766e';
      pxRect(ctx, banX, banY, 212, 30, banFill, '#000', 2);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 2;
      ctx.strokeRect(banX + 4, banY + 4, 204, 22);
      ctx.fillStyle = '#fef08a';
      ctx.font = `9px ${PIXEL_FONT}`;
      ctx.textAlign = 'center';
      const bannerTxt = inBossArena
        ? 'DEADLINE ARENA'
        : theme === 'finals'
        ? '! FINALS WEEK !'
        : theme === 'midterms'
        ? 'MIDTERM EXAMS'
        : 'WORLD 1-1 CAMPUS';
      ctx.fillText(bannerTxt, banX + 106, banY + 20);
      ctx.textAlign = 'left';
    }
  }

  _drawTiles(ctx, game, t) {
    const level = game.level;
    const startCol = Math.max(0, Math.floor(game.camera.x / TILE_SIZE) - 1);
    const endCol = Math.min(level.cols - 1, Math.ceil((game.camera.x + VIEW_WIDTH) / TILE_SIZE) + 1);
    const startRow = Math.max(0, Math.floor(game.camera.y / TILE_SIZE) - 1);
    const endRow = Math.min(level.rows - 1, Math.ceil((game.camera.y + VIEW_HEIGHT) / TILE_SIZE) + 1);
    const errorPulseFlash = game.errorWaterPulseFlash > 0 ? game.errorWaterPulseFlash : 0;

    for (let r = startRow; r <= endRow; r++) {
      for (let c = startCol; c <= endCol; c++) {
        const tile = level.grid[r][c];
        if (tile === TILE.EMPTY) continue;
        const x = c * TILE_SIZE;
        const y = r * TILE_SIZE;

        switch (tile) {
          case TILE.CARPET:
            this._drawCarpetTile(ctx, x, y, c, r, level);
            break;
          case TILE.WALL:
            this._drawWallTile(ctx, x, y, c, r, level.theme);
            break;
          case TILE.SEMISOLID:
            this._drawSemisolidTile(ctx, x, y);
            break;
          case TILE.BOUNCY_BLUE: {
            const bounceAmt = game.tileBounceTimers.get(`${c},${r}`) || 0;
            this._drawBouncyBlueTile(ctx, x, y, bounceAmt);
            break;
          }
          case TILE.FAST_GREEN:
            this._drawFastGreenTile(ctx, x, y, t);
            break;
          case TILE.BUGGY_LAVA:
            this._drawBuggyLavaTile(ctx, x, y, c, r, t, level);
            break;
          case TILE.ERROR_WATER:
            this._drawErrorWaterTile(ctx, x, y, c, r, t, level, errorPulseFlash);
            break;
          case TILE.CYBER_SPIKE:
            this._drawCyberSpikeTile(ctx, x, y, c, t);
            break;
          case TILE.STAIRS:
            this._drawStairsTile(ctx, x, y, c, r, level);
            break;
          case TILE.DESK_DECOR:
            this._drawComputerDesk(ctx, x, y);
            break;
        }
      }
    }
  }

  _drawCarpetTile(ctx, x, y, c, r, level) {
    const imgCarpet = this.sprites.retroTiles[3];
    if (imgCarpet) {
      ctx.drawImage(imgCarpet, x, y, TILE_SIZE, TILE_SIZE);
      // Subtle theme tint for Midterms & Finals so each semester has distinct visual mood
      if (level.theme === 'midterms') {
        ctx.fillStyle = 'rgba(139, 92, 246, 0.16)';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      } else if (level.theme === 'finals') {
        ctx.fillStyle = 'rgba(225, 29, 72, 0.20)';
        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      }
    } else {
      pxRect(ctx, x, y, TILE_SIZE, TILE_SIZE, '#364c80', '#000', 2);
    }
  }

  _drawWallTile(ctx, x, y, c, r, theme) {
    const fill = theme === 'finals' ? '#2c233d' : '#475569';
    const hi = theme === 'finals' ? '#493b63' : '#64748b';
    const lo = theme === 'finals' ? '#171121' : '#1e293b';

    ctx.fillStyle = fill;
    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
    ctx.fillStyle = hi;
    ctx.fillRect(x + 2, y + 2, 16, 4);
    ctx.fillRect(x + 22, y + 2, 16, 4);
    ctx.fillRect(x + 2, y + 22, 8, 4);
    ctx.fillRect(x + 14, y + 22, 24, 4);
    ctx.fillStyle = lo;
    ctx.fillRect(x, y + 16, TILE_SIZE, 2);
    ctx.fillRect(x, y + 36, TILE_SIZE, 2);
    ctx.fillStyle = '#000000';
    ctx.fillRect(x, y + 18, TILE_SIZE, 2);
    ctx.fillRect(x, y + 38, TILE_SIZE, 2);
    ctx.fillRect(x + 18, y, 2, 18);
    ctx.fillRect(x + 38, y, 2, 18);
    ctx.fillRect(x + 10, y + 20, 2, 18);
    ctx.fillRect(x + 30, y + 20, 2, 18);
  }

  _drawSemisolidTile(ctx, x, y) {
    // Supplied glowing pixel Semisolid platform sprite!
    const imgSemi = this.sprites.retroTiles[7];
    if (imgSemi) {
      ctx.drawImage(imgSemi, x - 2, y - 2, TILE_SIZE + 4, 24);
    } else {
      pxRect(ctx, x, y, TILE_SIZE, 14, '#a855f7', '#000', 2);
    }
  }

  _drawBouncyBlueTile(ctx, x, y, bounceAmt) {
    // Supplied extended & compressed Bouncy Blue trampoline sprites!
    const imgExt = this.sprites.retroTiles[4];
    const imgComp = this.sprites.retroTiles[5];
    const compressed = bounceAmt > 0.12;
    const img = compressed ? imgComp : imgExt;
    if (img) {
      const h = compressed ? 34 : 44;
      ctx.drawImage(img, x - 4, y + TILE_SIZE - h, TILE_SIZE + 8, h);
    } else {
      pxRect(ctx, x, y, TILE_SIZE, TILE_SIZE, '#0284c7', '#000', 2);
    }
  }

  _drawFastGreenTile(ctx, x, y, t) {
    // Supplied Fast Green neon chevron strip sprite + subtle animated shimmer!
    const imgFast = this.sprites.retroTiles[6];
    if (imgFast) {
      ctx.drawImage(imgFast, x, y, TILE_SIZE, TILE_SIZE);
      const pulse = Math.floor(t * 10) % 2 === 0;
      if (pulse) {
        ctx.fillStyle = 'rgba(254, 240, 138, 0.16)';
        ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      }
    } else {
      pxRect(ctx, x, y, TILE_SIZE, TILE_SIZE, '#16a34a', '#000', 2);
    }
  }

  _drawBuggyLavaTile(ctx, x, y, c, r, t, level) {
    const imgLava = this.sprites.retroTiles[0];
    const isSurface = r === 0 || level.grid[r - 1][c] !== TILE.BUGGY_LAVA;
    const bob = isSurface ? (Math.floor(t * 5 + c) % 2 === 0 ? 0 : 2) : 0;
    if (imgLava) {
      ctx.drawImage(imgLava, x, y - (isSurface ? 6 : 0) + bob, TILE_SIZE, TILE_SIZE + (isSurface ? 6 : 0));
    } else {
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
    }
  }

  _drawErrorWaterTile(ctx, x, y, c, r, t, level, errorPulseFlash) {
    const imgWater = this.sprites.retroTiles[1];
    const isSurface = r === 0 || level.grid[r - 1][c] !== TILE.ERROR_WATER;
    const bob = isSurface ? (Math.floor(t * 4 + c) % 2 === 0 ? 0 : 2) : 0;

    ctx.save();
    ctx.globalAlpha = 0.88;
    if (imgWater) {
      ctx.drawImage(imgWater, x, y - (isSurface ? 5 : 0) + bob, TILE_SIZE, TILE_SIZE + (isSurface ? 5 : 0));
    } else {
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
    }
    if (errorPulseFlash > 0) {
      ctx.fillStyle = `rgba(239, 68, 68, ${0.42 * errorPulseFlash})`;
      ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
    }
    ctx.restore();
  }

  _drawCyberSpikeTile(ctx, x, y, c, t) {
    // Supplied Rainbow Cyber Spikes sprite with continuous flashing rainbow hue cycling!
    const imgSpikes = this.sprites.retroTiles[2];
    if (imgSpikes) {
      const hue = (Math.floor(t * 14) * 55 + c * 40) % 360;
      ctx.save();
      ctx.filter = `hue-rotate(${hue}deg) saturate(1.35) brightness(1.1)`;
      ctx.drawImage(imgSpikes, x - 2, y + 2, TILE_SIZE + 4, TILE_SIZE - 2);
      ctx.restore();
    } else {
      pxRect(ctx, x, y, TILE_SIZE, TILE_SIZE, '#ff2a55', '#000', 2);
    }
  }

  _drawStairsTile(ctx, x, y, c, r, level) {
    // Supplied pixel staircase sprite anchored across stair columns!
    const imgStairs = this.sprites.props[4];
    const leftIsStair = c > 0 && level.grid[r][c - 1] === TILE.STAIRS;
    if (imgStairs && !leftIsStair) {
      // Draw the crisp 2-tile-wide staircase slice cleanly on each vertical step pair
      const rightIsStair = c + 1 < level.cols && level.grid[r][c + 1] === TILE.STAIRS;
      const drawW = rightIsStair ? TILE_SIZE * 2 : TILE_SIZE;
      ctx.drawImage(imgStairs, x, y, drawW, TILE_SIZE);
    } else if (!imgStairs) {
      pxRect(ctx, x + 2, y, TILE_SIZE - 4, TILE_SIZE, '#f59e0b', '#000', 2);
    }
  }

  _drawComputerDesk(ctx, x, y) {
    // Supplied Retro CRT Computer on Wooden Desk sprite!
    const imgDesk = this.sprites.props[3];
    if (imgDesk) {
      // Anchor bottom of desk cleanly onto the floor tile below (TILE_SIZE = 40)
      const w = 68;
      const h = 68;
      ctx.drawImage(imgDesk, x - (w - TILE_SIZE) / 2, y + TILE_SIZE - h + 2, w, h);
    }
  }

  _drawElevators(ctx, elevators, t) {
    const imgElev = this.sprites.props[5];
    for (const elev of elevators) {
      const ex = Math.round(elev.x);
      const ey = Math.round(elev.y);
      // Shaft rails
      ctx.fillStyle = '#000000';
      ctx.fillRect(ex + 8, elev.topY - 70, 6, elev.bottomY - elev.topY + 90);
      ctx.fillRect(ex + elev.w - 14, elev.topY - 70, 6, elev.bottomY - elev.topY + 90);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(ex + 10, elev.topY - 70, 2, elev.bottomY - elev.topY + 90);
      ctx.fillRect(ex + elev.w - 12, elev.topY - 70, 2, elev.bottomY - elev.topY + 90);

      // Draw supplied metallic pixel Elevator Cab right above the standing platform deck!
      if (imgElev) {
        ctx.drawImage(imgElev, ex - 2, ey - 84, elev.w + 4, 102);
      } else {
        pxRect(ctx, ex, ey, elev.w, elev.h, '#475569', '#000', 2);
      }

      // Solid yellow top lip so player sees exact rideable floor
      ctx.fillStyle = '#facc15';
      ctx.fillRect(ex + 6, ey, elev.w - 12, 4);

      const dirArrow = elev.targetY < elev.y ? 'UP' : 'DN';
      pxRect(ctx, ex + elev.w / 2 - 28, ey - 102, 56, 16, '#000', '#facc15', 2);
      ctx.fillStyle = Math.floor(t * 4) % 2 === 0 ? '#4ade80' : '#facc15';
      ctx.font = `7px ${PIXEL_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`ELV ${dirArrow}`, ex + elev.w / 2, ey - 91);
      ctx.textAlign = 'left';
    }
  }

  _drawDoors(ctx, doors, player, t) {
    const imgDoor = this.sprites.props[2];
    for (const d of doors) {
      const isBoss = Boolean(d.isBossDoor);
      if (isBoss) {
        pxRect(ctx, d.x - 4, d.y - 4, d.w + 8, d.h + 4, '#450a0a', '#facc15', 2);
        pxRect(ctx, d.x, d.y, d.w, d.h, '#dc2626', '#000', 2);
        pxRect(ctx, d.x + 8, d.y + 10, d.w - 16, 22, '#fef08a', '#000', 2);
        ctx.fillStyle = '#15803d';
        ctx.font = `8px ${PIXEL_FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText('XX', d.x + d.w / 2, d.y + 25);
        pxRect(ctx, d.x + d.w - 13, d.y + d.h * 0.6, 8, 8, '#facc15', '#000', 2);
      } else if (imgDoor) {
        ctx.drawImage(imgDoor, d.x - 8, d.y - 4, d.w + 22, d.h + 6);
      } else {
        pxRect(ctx, d.x, d.y, d.w, d.h, '#2563eb', '#000', 2);
      }

      pxRect(ctx, d.x - 6, d.y - 22, d.w + 12, 16, '#000', isBoss ? '#facc15' : '#f8fafc', 2);
      ctx.fillStyle = isBoss ? '#4ade80' : '#7dd3fc';
      ctx.font = `7px ${PIXEL_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(d.label || 'DOOR', d.x + d.w / 2, d.y - 11);

      const dist = Math.hypot(player.x - d.x, player.y - d.y);
      if (dist < 85 && Math.floor(t * 6) % 2 === 0) {
        ctx.fillStyle = '#000';
        ctx.fillText('[E/UP] GO', d.x + d.w / 2 + 2, d.y - 28);
        ctx.fillStyle = '#facc15';
        ctx.fillText('[E/UP] GO', d.x + d.w / 2, d.y - 30);
      }
      ctx.textAlign = 'left';
    }
  }

  _drawCheckpoints(ctx, checkpoints, t) {
    const imgCp = this.sprites.retroItems[7];
    for (const cp of checkpoints) {
      if (imgCp) {
        ctx.save();
        if (!cp.activated) {
          ctx.filter = 'grayscale(0.75) brightness(0.85)';
        }
        ctx.drawImage(imgCp, cp.x - 16, cp.y + 2, 68, 64);
        ctx.restore();
      } else {
        pxRect(ctx, cp.x, cp.y, cp.w, cp.h, cp.activated ? '#22c55e' : '#94a3b8', '#000', 2);
      }
      if (cp.activated && Math.floor(t * 4) % 2 === 0) {
        ctx.font = `7px ${PIXEL_FONT}`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#000';
        ctx.fillText('SAVED', cp.x + cp.w / 2 + 2, cp.y - 4);
        ctx.fillStyle = '#4ade80';
        ctx.fillText('SAVED', cp.x + cp.w / 2, cp.y - 6);
        ctx.textAlign = 'left';
      }
    }
  }

  _drawGoalTile(ctx, goal, t) {
    if (!goal || !goal.active) return;
    const imgGoal = this.sprites.retroItems[10];
    const bob = Math.floor(t * 5) % 2 === 0 ? 0 : -3;

    if (imgGoal) {
      ctx.drawImage(imgGoal, goal.x - 22, goal.y - 12 + bob, 98, 92);
    } else {
      pxRect(ctx, goal.x, goal.y, goal.w, goal.h, '#22c55e', '#facc15', 3);
    }

    pxRect(ctx, goal.x - 36, goal.y - 32, goal.w + 72, 16, '#0b1b6b', '#facc15', 2);
    ctx.fillStyle = '#fef08a';
    ctx.font = `7px ${PIXEL_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('GOAL TILE!', goal.x + goal.w / 2, goal.y - 21);
    ctx.textAlign = 'left';
  }

  _drawPowerUps(ctx, powerUps, t) {
    const imgStation = this.sprites.retroItems[11];
    const imgMouse = this.sprites.retroItems[0];
    const imgTux = this.sprites.linuxPowerUp[0]; // Provided linux-power-up/01-linux-pickup.png!

    for (const p of powerUps) {
      const cx = Math.round(p.x + p.w / 2);
      const baseY = Math.round(p.y + p.h + 8);

      // Draw supplied sci-fi Power-Up Station pad beneath every power-up!
      if (imgStation) {
        ctx.drawImage(imgStation, cx - 26, baseY - 22, 52, 24);
      }

      if (p.collected) continue;
      const bob = Math.round(Math.sin(p.bobTime) * 4);
      const cy = Math.round(p.y + p.h / 2 + bob - 4);

      if (Math.floor(t * 6) % 2 === 0) {
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(cx - 26, cy - 16, 4, 4);
        ctx.fillRect(cx + 22, cy + 10, 4, 4);
      }

      if (p.kind === 'tux') {
        if (imgTux) ctx.drawImage(imgTux, cx - 24, cy - 24, 48, 48);
        ctx.font = `7px ${PIXEL_FONT}`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#000';
        ctx.fillText('TUX SUIT', cx + 2, cy - 28);
        ctx.fillStyle = '#4ade80';
        ctx.fillText('TUX SUIT', cx, cy - 30);
        ctx.textAlign = 'left';
      } else {
        if (imgMouse) ctx.drawImage(imgMouse, cx - 22, cy - 22, 44, 44);
        ctx.font = `7px ${PIXEL_FONT}`;
        ctx.textAlign = 'center';
        ctx.fillStyle = '#000';
        ctx.fillText('MOUSE', cx + 2, cy - 28);
        ctx.fillStyle = '#38bdf8';
        ctx.fillText('MOUSE', cx, cy - 30);
        ctx.textAlign = 'left';
      }
    }
  }

  _drawComputerWindows(ctx, windows) {
    const imgWin = this.sprites.retroTiles[8];
    windows.forEach((win, idx) => {
      const wx = Math.round(win.x);
      const wy = Math.round(win.y);
      if (imgWin) {
        ctx.drawImage(imgWin, wx, wy - 6, win.w, win.h + 14);
        ctx.fillStyle = '#ffffff';
        ctx.font = `7px ${PIXEL_FONT}`;
        ctx.fillText(`#${idx + 1}`, wx + 18, wy + 7);
      } else {
        pxRect(ctx, wx, wy, win.w, win.h, '#cbd5e1', '#000', 2);
      }
    });
  }

  _drawBug(ctx, bug) {
    // 4-frame animated walk cycles for all 3 Bug species (beetle, centipede, tick)!
    const sets = [this.sprites.bugBeetle, this.sprites.bugCentipede, this.sprites.bugTick];
    const frames = sets[bug.variant % sets.length];
    const img = frames[Math.floor(bug.animTime * 0.7) % frames.length];
    if (!img) return;

    const anchorX = Math.round(bug.x + bug.w / 2);
    const anchorY = Math.round(bug.y + bug.h + 2);
    const size = 56;

    ctx.save();
    ctx.translate(anchorX, anchorY);
    if (bug.dir < 0) ctx.scale(-1, 1);
    ctx.drawImage(img, -size / 2, -size, size, size);
    ctx.restore();
  }

  _drawRetroBot(ctx, bot) {
    // 4-frame animated walk cycles for all 3 1960s Retro AI Bots!
    const map = {
      chrome_rosie: this.sprites.botChrome,
      crt_boxy: this.sprites.botCrt,
      saucer_tread: this.sprites.botSaucer,
    };
    const frames = map[bot.variant] || this.sprites.botChrome;
    const img = frames[Math.floor(bot.animTime * 0.9) % frames.length];
    if (!img) return;

    const anchorX = Math.round(bot.x + bot.w / 2);
    const anchorY = Math.round(bot.y + bot.h + 2);
    const size = 68;

    ctx.save();
    ctx.translate(anchorX, anchorY);
    if (bot.dir < 0) ctx.scale(-1, 1);
    ctx.drawImage(img, -size / 2, -size, size, size);
    ctx.restore();
  }

  _drawStudent(ctx, student, t) {
    // 4-frame animated run cycles for all 6 diverse adult college students!
    const key = `student${student.style % 6}`;
    const frames = this.sprites[key] || this.sprites.student0;
    const isMoving = Math.abs(student.vx) > 12 || Math.abs(student.vy) > 12;
    const frameIdx = isMoving ? Math.floor(student.animTime * 0.95) % frames.length : 0;
    const img = frames[frameIdx];

    const cx = Math.round(student.x + student.w / 2);
    const anchorY = Math.round(student.y + student.h + 2);
    const size = 76;

    if (img) {
      ctx.save();
      ctx.translate(cx, anchorY);
      if (student.facing < 0) ctx.scale(-1, 1);
      ctx.drawImage(img, -size / 2, -size, size, size);
      ctx.restore();
    }

    // Crisp Pixel Panic Speech Bubble ("F?!", "HELP!", "OOH! MOUSE?!")
    const bubbleY = Math.round(student.y - 20 + (Math.floor(t * 5) % 2 === 0 ? 0 : -2));
    ctx.font = `7px ${PIXEL_FONT}`;
    const textW = Math.max(44, ctx.measureText(student.shout).width + 14);
    const bg = student.state === 'distracted' ? '#fef08a' : '#ffffff';
    const border = student.state === 'distracted' ? '#ca8a04' : '#000000';
    pxRect(ctx, cx - textW / 2, bubbleY - 14, textW, 18, bg, border, 2);

    ctx.fillStyle = student.state === 'distracted' ? '#854d0e' : '#dc2626';
    ctx.textAlign = 'center';
    ctx.fillText(student.shout, cx, bubbleY - 2);
    ctx.textAlign = 'left';
  }

  _drawDeadLineBoss(ctx, boss) {
    // Green Zombie DeadLine animated sprite sheet (walk, run, idle, hop, cast, defeat)!
    let img = null;
    if (!boss.alive) {
      img = this.sprites.bossPoses[3]; // pose-defeat.png
    } else if (boss.castTimer > 0) {
      img = this.sprites.bossPoses[2]; // pose-cast.png
    } else if (boss.state === 'hop' || Math.abs(boss.vy) > 40) {
      img = this.sprites.bossPoses[1]; // pose-hop.png
    } else if (boss.state === 'lunge' || Math.abs(boss.vx) > 190) {
      img = this.sprites.bossRun[Math.floor(boss.animTime * 1.2) % this.sprites.bossRun.length];
    } else if (Math.abs(boss.vx) > 20) {
      img = this.sprites.bossWalk[Math.floor(boss.animTime) % this.sprites.bossWalk.length];
    } else {
      img = this.sprites.bossPoses[0]; // pose-idle.png
    }

    const anchorX = Math.round(boss.x + boss.w / 2);
    const anchorY = Math.round(boss.y + boss.h + 4);
    const size = 186;

    if (img) {
      ctx.save();
      ctx.translate(anchorX, anchorY);
      if (boss.facing < 0) ctx.scale(-1, 1);
      if (boss.hitFlash > 0) {
        ctx.filter = 'brightness(2.2) contrast(1.4)';
      }
      ctx.drawImage(img, -size / 2, -size, size, size);
      ctx.restore();
    }

    if (boss.alive) {
      ctx.font = `8px ${PIXEL_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000';
      ctx.fillText('DEADLINE', anchorX + 2, boss.y - 18);
      ctx.fillStyle = '#a3e635';
      ctx.fillText('DEADLINE', anchorX, boss.y - 20);
      ctx.textAlign = 'left';
    }
  }

  _drawBossProjectile(ctx, bp) {
    // Supplied Date & Month Pixel Calendar sprites with engine-rendered dynamic dates/months!
    const imgCal = bp.isDateTime ? this.sprites.retroItems[8] : this.sprites.retroItems[9];
    const x = Math.round(bp.x);
    const y = Math.round(bp.y);
    const drawW = Math.max(bp.w + 18, 114);
    const drawH = 56;
    const ox = Math.round(x + bp.w / 2 - drawW / 2);
    const oy = Math.round(y + bp.h / 2 - drawH / 2);

    if (imgCal) {
      ctx.save();
      // Flip calendar trail if flying leftward vs rightward
      if (bp.vx < 0) {
        ctx.translate(ox + drawW / 2, oy + drawH / 2);
        ctx.scale(-1, 1);
        ctx.drawImage(imgCal, -drawW / 2, -drawH / 2, drawW, drawH);
      } else {
        ctx.drawImage(imgCal, ox, oy, drawW, drawH);
      }
      ctx.restore();

      // Dynamic engine-rendered month or date+time text centered cleanly inside the cream page!
      const textCenterX = bp.vx < 0 ? ox + drawW * 0.40 : ox + drawW * 0.60;
      ctx.fillStyle = bp.isDateTime ? '#7f1d1d' : '#0f172a';
      ctx.textAlign = 'center';
      if (bp.isDateTime && bp.label.includes(' ')) {
        const parts = bp.label.split(' ');
        const line1 = parts.slice(0, 2).join(' ');
        const line2 = parts.slice(2).join(' ');
        ctx.font = `7px ${PIXEL_FONT}`;
        ctx.fillText(line1, textCenterX, oy + 32);
        ctx.fillText(line2, textCenterX, oy + 43);
      } else {
        ctx.font = `7px ${PIXEL_FONT}`;
        ctx.fillText(bp.label, textCenterX, oy + 38);
      }
      ctx.textAlign = 'left';
    } else {
      pxRect(ctx, x, y, bp.w, bp.h, bp.isDateTime ? '#991b1b' : '#1e1b4b', '#facc15', 2);
    }
  }

  _drawSlidingMouse(ctx, m) {
    const img = this.sprites.retroItems[1]; // sliding-mouse.png
    const cx = Math.round(m.x + m.w / 2);
    const by = Math.round(m.y + m.h + 2);
    if (img) {
      ctx.save();
      ctx.translate(cx, by);
      if (m.dir < 0) ctx.scale(-1, 1);
      ctx.drawImage(img, -22, -26, 44, 28);
      ctx.restore();
    } else {
      pxRect(ctx, m.x, m.y, m.w, m.h, '#f8fafc', '#000', 2);
    }
  }

  _drawSlowLaser(ctx, l) {
    const img = this.sprites.retroItems[2]; // laser.png
    const cx = Math.round(l.x + l.w / 2);
    const cy = Math.round(l.y + l.h / 2);
    if (img) {
      ctx.save();
      ctx.translate(cx, cy);
      if (l.dir < 0) ctx.scale(-1, 1);
      ctx.drawImage(img, -22, -10, 44, 20);
      ctx.restore();
    } else {
      pxRect(ctx, l.x, l.y, l.w, l.h, '#ff2a55', '#000', 2);
    }
  }

  _drawWireLasso(ctx, lasso) {
    if (lasso.startX === undefined) return;
    const imgLasso = this.sprites.retroItems[3]; // cord-lasso.png
    ctx.save();
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(lasso.startX, lasso.startY);
    ctx.lineTo(lasso.tipX, lasso.tipY);
    ctx.stroke();

    ctx.strokeStyle = '#e7cfa8';
    ctx.lineWidth = 3;
    ctx.stroke();

    if (imgLasso) {
      ctx.drawImage(imgLasso, lasso.tipX - 24, lasso.tipY - 24, 48, 48);
    } else {
      pxRect(ctx, lasso.tipX - 16, lasso.tipY - 10, 32, 20, null, '#facc15', 3);
    }
    ctx.restore();
  }

  _drawPlayer(ctx, player, t) {
    const img = player.getCurrentSprite(this.sprites);
    if (!img) return;

    if (player.invulnTimer > 0 && !player.dying && Math.floor(t * 20) % 2 === 0) {
      return;
    }

    const anchorX = Math.round(player.x + player.w / 2);
    const anchorY = Math.round(player.y + player.h + 2);
    const drawSize = PLAYER_RENDER_SIZE;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(anchorX, anchorY);
    ctx.scale(player.facing * player.squashX, player.squashY);

    if (player.transformTimer > 0 && Math.floor(t * 20) % 2 === 0) {
      pxRect(ctx, -drawSize / 2, -drawSize, drawSize, drawSize, 'rgba(74,222,128,0.28)', '#4ade80', 3);
    }

    ctx.drawImage(img, -drawSize / 2, -drawSize, drawSize, drawSize);
    ctx.restore();

    if (player.grabbedByStudents > 0 && !player.dying) {
      ctx.font = `7px ${PIXEL_FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#000';
      ctx.fillText('CROWDED! TAP JUMP / [C]', anchorX + 2, player.y - 10);
      ctx.fillStyle = '#facc15';
      ctx.fillText('CROWDED! TAP JUMP / [C]', anchorX, player.y - 12);
      ctx.textAlign = 'left';
    }
  }

  _drawSpriteEffects(ctx, effects) {
    const imgSplash = this.sprites.retroTiles[10];
    const imgBoom = this.sprites.retroTiles[11];
    for (const fx of effects) {
      const img = fx.kind === 'splash' ? imgSplash : imgBoom;
      if (!img) continue;
      const progress = 1 - fx.life / fx.maxLife;
      const scale = 0.75 + progress * 0.55;
      const sz = Math.round(64 * scale);
      ctx.save();
      ctx.globalAlpha = Math.max(0, fx.life / fx.maxLife);
      ctx.drawImage(img, Math.round(fx.x - sz / 2), Math.round(fx.y - sz / 2), sz, sz);
      ctx.restore();
    }
  }

  _drawParticles(ctx, particles) {
    for (const p of particles) {
      const sz = Math.max(4, Math.round(p.size));
      ctx.fillStyle = '#000';
      ctx.fillRect(Math.round(p.x - sz / 2) - 1, Math.round(p.y - sz / 2) - 1, sz + 2, sz + 2);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x - sz / 2), Math.round(p.y - sz / 2), sz, sz);
    }
  }

  _drawFloatingTexts(ctx, texts) {
    ctx.font = `9px ${PIXEL_FONT}`;
    ctx.textAlign = 'center';
    for (const ft of texts) {
      ctx.fillStyle = '#000000';
      ctx.fillText(ft.text, Math.round(ft.x) + 2, Math.round(ft.y) + 2);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
    }
    ctx.textAlign = 'left';
  }

  _drawErrorPopups(ctx, popups) {
    const imgErr = this.sprites.retroTiles[9]; // error-popup.png
    for (const ep of popups) {
      const w = 152;
      const h = 72;
      const x = Math.round(ep.x - w / 2);
      const y = Math.round(ep.y - h / 2);
      if (imgErr) {
        ctx.drawImage(imgErr, x, y, w, h);
      } else {
        pxRect(ctx, x, y, w, h, '#cbd5e1', '#000', 2);
      }
    }
  }

  _drawBossHpBar(ctx, boss) {
    const boxW = 492;
    const boxH = 48;
    const x = Math.round((VIEW_WIDTH - boxW) / 2);
    const y = 10;

    pxRect(ctx, x, y, boxW, boxH, '#0b1b6b', '#ffffff', 3);
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 3, y + 3, boxW - 6, boxH - 6);

    ctx.fillStyle = '#a3e635';
    ctx.font = `9px ${PIXEL_FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`BOSS: DEADLINE  ${boss.hp}/${boss.maxHp}`, VIEW_WIDTH / 2, y + 18);
    ctx.textAlign = 'left';

    const segCount = boss.maxHp;
    const segW = Math.floor((boxW - 36) / segCount);
    const startX = x + 18;
    const barY = y + 26;
    for (let i = 0; i < segCount; i++) {
      const filled = i < boss.hp;
      const col = filled ? (boss.hp <= boss.maxHp * 0.5 ? '#facc15' : '#4ade80') : '#1e1b4b';
      pxRect(ctx, startX + i * segW, barY, segW - 3, 14, col, '#000', 2);
    }
  }

  _drawDialogueBox(ctx, dialogue, t) {
    if (!dialogue || !dialogue.active) return;
    const portrait = dialogue.getPortraitSprite(this.sprites);
    const visibleText = dialogue.getVisibleText();

    const boxW = 790;
    const boxH = 118;
    const x = Math.round((VIEW_WIDTH - boxW) / 2);
    const y = VIEW_HEIGHT - boxH - 14;

    ctx.save();
    ctx.fillStyle = '#000000';
    ctx.fillRect(x + 6, y + 6, boxW, boxH);
    pxRect(ctx, x, y, boxW, boxH, '#0b1b6b', '#ffffff', 4);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 6, y + 6, boxW - 12, boxH - 12);

    pxRect(ctx, x + 14, y + 14, 90, 90, '#040a2e', '#facc15', 3);
    if (portrait) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(portrait, x + 16, y + 16, 86, 86);
    }

    ctx.fillStyle = '#facc15';
    ctx.font = `10px ${PIXEL_FONT}`;
    ctx.fillText('PROF. LILMNSTR', x + 118, y + 30);

    ctx.fillStyle = '#ffffff';
    ctx.font = `24px ${RETRO_FONT}`;
    const maxTextW = boxW - 144;
    const words = visibleText.split(' ');
    let line = '';
    let lineY = y + 58;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxTextW && line) {
        ctx.fillText(line, x + 118, lineY);
        line = word;
        lineY += 23;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x + 118, lineY);

    if (Math.floor(t * 4) % 2 === 0) {
      ctx.fillStyle = '#facc15';
      ctx.font = `10px ${PIXEL_FONT}`;
      ctx.fillText('▼', x + boxW - 28, y + boxH - 16);
    }
    ctx.restore();
  }
}
