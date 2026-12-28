// Stone physics: ice friction, rotation curl, sweeping and collisions.
// The same stepper runs the live shot and the AI's candidate simulations,
// so a planned shot and a played shot obey identical rules.

import { SHEET, STONE_RADIUS, weightToSpeed } from "./config.js";

export const ICE_FRICTION = 54; // px per second squared, plain ice
export const SWEPT_FRICTION = 0.7; // sweeping roughly halves the drag
export const RESTITUTION = 0.93;

let nextStoneId = 1;

export function makeStone(team, x, y) {
  return {
    id: nextStoneId++,
    team,
    x,
    y,
    vx: 0,
    vy: 0,
    spin: 0,
    angle: Math.random() * Math.PI * 2,
    moving: false,
    live: true,
    trail: [],
  };
}

export function cloneStones(stones) {
  return stones.map((s) => ({ ...s, trail: [] }));
}

export function launchStone(stone, aimY, weight, curlDir) {
  const speed = weightToSpeed(weight);
  const dx = SHEET.teeX - stone.x;
  const dy = aimY - stone.y;
  const len = Math.hypot(dx, dy) || 1;
  stone.vx = (dx / len) * speed;
  stone.vy = (dy / len) * speed;
  stone.spin = curlDir;
  stone.moving = true;
  stone.trail = [{ x: stone.x, y: stone.y }];
  return stone;
}

// Curl grows as the stone slows: that late bend is the whole sport.
// Sweeping straightens the line while it stretches the slide.
export function curlAcceleration(stone, sweeping) {
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed < 4 || stone.spin === 0) return { ax: 0, ay: 0 };
  const late = Math.max(0, 1 - speed / 430);
  const strength = stone.spin * (1.8 + 8.2 * late) * (sweeping ? 0.42 : 1);
  return { ax: (-stone.vy / speed) * strength, ay: (stone.vx / speed) * strength };
}

export function stepStones(stones, dt, sweepingId) {
  const events = [];
  for (const stone of stones) {
    if (!stone.live || !stone.moving) continue;
    const speed = Math.hypot(stone.vx, stone.vy);
    if (speed <= 0) { stone.moving = false; continue; }
    const sweeping = stone.id === sweepingId;
    const curl = curlAcceleration(stone, sweeping);
    stone.vx += curl.ax * dt;
    stone.vy += curl.ay * dt;
    const drag = ICE_FRICTION * (sweeping ? SWEPT_FRICTION : 1) * dt;
    const after = Math.max(0, speed - drag);
    const scale = speed > 0 ? after / speed : 0;
    stone.vx *= scale;
    stone.vy *= scale;
    stone.x += stone.vx * dt;
    stone.y += stone.vy * dt;
    stone.angle += stone.spin * dt * 1.6;
    if (after < 3.2) {
      stone.vx = 0; stone.vy = 0; stone.moving = false;
      events.push({ type: "rest", stone });
    }
    if (stone.trail && (stone.trail.length === 0 ||
        Math.hypot(stone.x - stone.trail[stone.trail.length - 1].x,
                   stone.y - stone.trail[stone.trail.length - 1].y) > 9)) {
      stone.trail.push({ x: stone.x, y: stone.y });
      if (stone.trail.length > 140) stone.trail.shift();
    }
  }
  resolveCollisions(stones, events);
  removeOutOfPlay(stones, events);
  return events;
}

export function resolveCollisions(stones, events = []) {
  for (let i = 0; i < stones.length; i++) {
    for (let j = i + 1; j < stones.length; j++) {
      const a = stones[i], b = stones[j];
      if (!a.live || !b.live) continue;
      const dx = b.x - a.x, dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const min = STONE_RADIUS * 2;
      if (dist === 0 || dist >= min) continue;
      const nx = dx / dist, ny = dy / dist;
      const overlap = (min - dist) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rel <= 0) continue;
      const impulse = rel * RESTITUTION;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      a.moving = Math.hypot(a.vx, a.vy) > 3;
      b.moving = Math.hypot(b.vx, b.vy) > 3;
      // A glancing hit hands some rotation to the struck stone.
      b.spin = b.spin * 0.6 + a.spin * 0.35;
      events.push({ type: "hit", stone: b, by: a, force: rel });
    }
  }
  return events;
}

export function removeOutOfPlay(stones, events = []) {
  for (const stone of stones) {
    if (!stone.live) continue;
    const pastBack = stone.x - STONE_RADIUS > SHEET.backX;
    const offSide = stone.y < SHEET.top + 6 || stone.y > SHEET.top + SHEET.height - 6;
    if (pastBack || offSide) {
      stone.live = false;
      stone.moving = false;
      events.push({ type: "out", stone });
    }
  }
  return events;
}

export function anyMoving(stones) {
  return stones.some((s) => s.live && s.moving);
}

// Dry-run one shot on cloned stones; used for the aim preview and the AI.
export function simulateShot(stones, team, aimY, weight, curlDir, sweeping = false) {
  const sim = cloneStones(stones.filter((s) => s.live));
  const thrown = makeStone(team, SHEET.hackX, SHEET.centreY);
  sim.push(thrown);
  launchStone(thrown, aimY, weight, curlDir);
  const path = [{ x: thrown.x, y: thrown.y }];
  let touched = false;
  for (let t = 0; t < 14; t += 1 / 60) {
    const events = stepStones(sim, 1 / 60, sweeping ? thrown.id : -1);
    if (events.some((e) => e.type === "hit")) touched = true;
    if (path.length === 0 || Math.hypot(thrown.x - path[path.length - 1].x, thrown.y - path[path.length - 1].y) > 14) {
      path.push({ x: thrown.x, y: thrown.y });
    }
    if (!anyMoving(sim)) break;
  }
  // A delivered stone that never reaches the far hog line comes off,
  // unless it touched another stone on the way.
  if (thrown.live && !touched && thrown.x + STONE_RADIUS < SHEET.hogFarX) {
    thrown.live = false;
  }
  return { stones: sim, thrown, path, touched };
}
