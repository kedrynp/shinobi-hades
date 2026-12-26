import { ArenaConfig, Destructible, Vec2 } from './types';

// True 2:1 isometric projection constants
export const ISO_X = 1.0;
export const ISO_Y = 0.5;
export const WORLD_Z_SCALE = 1.0;

export function worldToScreen(
  wx: number,
  wy: number,
  wz: number,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number
): { sx: number; sy: number } {
  const rx = wx - camX;
  const ry = wy - camY;
  const sx = viewW * 0.5 + (rx - ry) * ISO_X;
  const sy = viewH * 0.5 + (rx + ry) * ISO_Y - wz * WORLD_Z_SCALE;
  return { sx, sy };
}

export function screenToWorld(
  sx: number,
  sy: number,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number
): { wx: number; wy: number } {
  const dx = (sx - viewW * 0.5) / ISO_X;
  const dy = (sy - viewH * 0.5) / ISO_Y;
  const rx = (dx + dy) * 0.5;
  const ry = (dy - dx) * 0.5;
  return { wx: rx + camX, wy: ry + camY };
}

// Convert a desired screen-space movement direction (WASD) into normalized world-space velocity vector
export function screenDirToWorldDir(sx: number, sy: number): Vec2 {
  if (sx === 0 && sy === 0) return { x: 0, y: 0 };
  // screen right (+1, 0) corresponds to world (+1, -1)
  // screen down (0, +1) corresponds to world (+1, +1)
  const wx = sx + sy;
  const wy = sy - sx;
  const len = Math.hypot(wx, wy) || 1;
  return { x: wx / len, y: wy / len };
}

export function clampToArena(
  x: number,
  y: number,
  radius: number,
  arena: ArenaConfig
): { x: number; y: number; hitWall: boolean; nx: number; ny: number } {
  const maxX = arena.halfW - radius;
  const maxY = arena.halfH - radius;
  let cx = x;
  let cy = y;
  let hitWall = false;
  let nx = 0;
  let ny = 0;

  if (cx < -maxX) {
    cx = -maxX;
    hitWall = true;
    nx = 1;
  } else if (cx > maxX) {
    cx = maxX;
    hitWall = true;
    nx = -1;
  }

  if (cy < -maxY) {
    cy = -maxY;
    hitWall = true;
    ny = 1;
  } else if (cy > maxY) {
    cy = maxY;
    hitWall = true;
    ny = -1;
  }

  // Soft corner bevel for octagonal feel
  const bevelLimit = (arena.halfW + arena.halfH) * 0.86 - radius;
  const manhattan = Math.abs(cx) + Math.abs(cy);
  if (manhattan > bevelLimit) {
    const excess = (manhattan - bevelLimit) * 0.5;
    const sx = cx >= 0 ? 1 : -1;
    const sy = cy >= 0 ? 1 : -1;
    cx -= sx * excess;
    cy -= sy * excess;
    hitWall = true;
    nx = -sx * 0.707;
    ny = -sy * 0.707;
  }

  return { x: cx, y: cy, hitWall, nx, ny };
}

export function resolveSolidCollisions(
  x: number,
  y: number,
  radius: number,
  destructibles: Destructible[]
): { x: number; y: number; hitPillar: boolean } {
  let cx = x;
  let cy = y;
  let hitPillar = false;

  for (const d of destructibles) {
    if (!d.solid || d.hp <= 0) continue;
    const dx = cx - d.x;
    const dy = cy - d.y;
    const dist = Math.hypot(dx, dy);
    const minDist = radius + d.radius;
    if (dist < minDist) {
      hitPillar = true;
      if (dist > 0.001) {
        const push = minDist - dist;
        cx += (dx / dist) * push;
        cy += (dy / dist) * push;
      } else {
        cx += minDist;
      }
    }
  }
  return { x: cx, y: cy, hitPillar };
}

export function dist(ax: number, ay: number, bx: number, by: number): number {
  return Math.hypot(bx - ax, by - ay);
}

export function angleDiff(a: number, b: number): number {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}
