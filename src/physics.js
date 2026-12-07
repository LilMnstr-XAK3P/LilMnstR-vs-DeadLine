import { TILE, SOLID_TILES, TILE_SIZE } from './constants.js';

export function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y
  );
}

export function getTileAt(level, col, row) {
  if (row < 0) return TILE.EMPTY;
  if (col < 0 || col >= level.cols) return TILE.WALL;
  if (row >= level.rows) return TILE.BUGGY_LAVA;
  return level.grid[row][col];
}

export function isSolidTile(tile) {
  return SOLID_TILES.has(tile);
}

export function checkTilesInRect(level, x, y, w, h, predicate) {
  const left = Math.floor(x / TILE_SIZE);
  const right = Math.floor((x + w - 0.01) / TILE_SIZE);
  const top = Math.floor(y / TILE_SIZE);
  const bottom = Math.floor((y + h - 0.01) / TILE_SIZE);
  const matches = [];
  for (let r = top; r <= bottom; r++) {
    for (let c = left; c <= right; c++) {
      const t = getTileAt(level, c, r);
      if (predicate(t, c, r)) {
        matches.push({ tile: t, col: c, row: r });
      }
    }
  }
  return matches;
}

/**
 * Move an entity with full solid-tile, semisolid-platform, computer-window,
 * and elevator collision resolution.
 */
export function moveAndCollide(entity, dt, level, extras = {}) {
  const {
    computerWindows = [],
    elevators = [],
    dropThrough = false,
  } = extras;

  const result = {
    onGround: false,
    hitWall: false,
    hitCeiling: false,
    groundTile: TILE.EMPTY,
    groundTilePos: null,
    onElevator: null,
  };

  // Horizontal movement
  entity.x += entity.vx * dt;
  const hHits = checkTilesInRect(level, entity.x, entity.y + 2, entity.w, entity.h - 4, isSolidTile);
  if (hHits.length > 0) {
    if (entity.vx > 0) {
      const minCol = Math.min(...hHits.map((m) => m.col));
      entity.x = minCol * TILE_SIZE - entity.w;
      entity.vx = 0;
      result.hitWall = true;
    } else if (entity.vx < 0) {
      const maxCol = Math.max(...hHits.map((m) => m.col));
      entity.x = (maxCol + 1) * TILE_SIZE;
      entity.vx = 0;
      result.hitWall = true;
    }
  }

  // Clamp inside world horizontally
  const maxX = level.cols * TILE_SIZE - entity.w;
  if (entity.x < 0) {
    entity.x = 0;
    entity.vx = 0;
    result.hitWall = true;
  } else if (entity.x > maxX) {
    entity.x = maxX;
    entity.vx = 0;
    result.hitWall = true;
  }

  // Vertical movement
  const prevBottom = entity.y + entity.h;
  entity.y += entity.vy * dt;

  // Solid tiles vertical collision
  const vHits = checkTilesInRect(level, entity.x + 2, entity.y, entity.w - 4, entity.h, isSolidTile);
  if (vHits.length > 0) {
    if (entity.vy >= 0) {
      const minRow = Math.min(...vHits.map((m) => m.row));
      const landingHit = vHits.find((m) => m.row === minRow);
      entity.y = minRow * TILE_SIZE - entity.h;
      entity.vy = 0;
      result.onGround = true;
      result.groundTile = landingHit.tile;
      result.groundTilePos = { col: landingHit.col, row: landingHit.row };
    } else {
      const maxRow = Math.max(...vHits.map((m) => m.row));
      entity.y = (maxRow + 1) * TILE_SIZE;
      entity.vy = 0;
      result.hitCeiling = true;
    }
  }

  // Semisolid tiles (one-way from top)
  if (!dropThrough && entity.vy >= 0) {
    const semiHits = checkTilesInRect(
      level,
      entity.x + 3,
      entity.y,
      entity.w - 6,
      entity.h,
      (t) => t === TILE.SEMISOLID
    );
    for (const hit of semiHits) {
      const tileTop = hit.row * TILE_SIZE;
      if (prevBottom <= tileTop + 10 && entity.y + entity.h >= tileTop) {
        entity.y = tileTop - entity.h;
        entity.vy = 0;
        result.onGround = true;
        result.groundTile = TILE.SEMISOLID;
        result.groundTilePos = { col: hit.col, row: hit.row };
        break;
      }
    }
  }

  // Computer Windows (solid-from-top floating platforms)
  if (!dropThrough && entity.vy >= 0) {
    for (const win of computerWindows) {
      const horizOverlap = entity.x + entity.w - 4 > win.x && entity.x + 4 < win.x + win.w;
      if (horizOverlap && prevBottom <= win.y + 12 && entity.y + entity.h >= win.y) {
        entity.y = win.y - entity.h;
        entity.vy = 0;
        result.onGround = true;
        result.groundTile = TILE.SEMISOLID;
        break;
      }
    }
  }

  // Elevators (moving solid-from-top platforms)
  if (entity.vy >= 0) {
    for (const elev of elevators) {
      const horizOverlap = entity.x + entity.w - 4 > elev.x && entity.x + 4 < elev.x + elev.w;
      if (horizOverlap && prevBottom <= elev.y + 16 && entity.y + entity.h >= elev.y - 4) {
        entity.y = elev.y - entity.h;
        entity.vy = 0;
        result.onGround = true;
        result.onElevator = elev;
        break;
      }
    }
  }

  return result;
}
