// Screenshot staging: ?shot=cover|aim|takeout|end loads a real match
// position through the same state the game plays from, so the maker's
// screenshots are renders of the game itself at readable moments.

import { SHEET } from "./config.js";
import { makeStone } from "./physics.js";

function placed(team, x, y, angle) {
  const stone = makeStone(team, x, y);
  stone.angle = angle;
  return stone;
}

function brushTrail(stone, fromX, bend) {
  stone.trail = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    stone.trail.push({
      x: fromX + (stone.x - fromX) * t,
      y: stone.y + Math.sin(t * Math.PI) * bend * (1 - t) + (SHEET.centreY - stone.y) * (1 - t) * (1 - t),
    });
  }
}

export function stageShot(state, name) {
  if (name === "cover" || name === "takeout") {
    state.end = 3;
    state.score = { aurora: 4, harbour: 3 };
    state.hammer = "aurora";
    state.turn = "aurora";
    state.stonesLeft = { aurora: 2, harbour: 2 };
    state.stones = [
      placed("harbour", SHEET.teeX - 14, SHEET.teeY - 20, 0.7),
      placed("aurora", SHEET.teeX + 44, SHEET.teeY + 34, 2.1),
      placed("harbour", SHEET.teeX + 74, SHEET.teeY - 58, 1.2),
      placed("aurora", SHEET.teeX - 92, SHEET.teeY + 66, 2.8),
      placed("harbour", SHEET.teeX - 176, SHEET.teeY - 6, 0.3), // centre guard
      placed("aurora", SHEET.teeX - 150, SHEET.teeY + 104, 1.9),
    ];
    const sliding = placed("aurora", 668, SHEET.teeY + 52, 1.1);
    sliding.vx = 235; sliding.vy = -26; sliding.spin = -1; sliding.moving = true;
    brushTrail(sliding, SHEET.hackX, -38);
    state.stones.push(sliding);
    state.activeStoneId = sliding.id;
    state.phase = "sliding";
    state.sweeping = true;
    state.stamina = 0.72;
    state.weight = 0.52;
    state.curlDir = -1;
    state.shotCall = "draw";
    state.message = "Sweep! Bend it around the guard — hold SPACE";
    state.frozen = true;
    return true;
  }
  if (name === "aim") {
    state.end = 2;
    state.score = { aurora: 2, harbour: 2 };
    state.hammer = "harbour";
    state.turn = "aurora";
    state.stonesLeft = { aurora: 4, harbour: 3 };
    state.stones = [
      placed("harbour", SHEET.teeX + 8, SHEET.teeY + 12, 0.5),
      placed("aurora", SHEET.teeX - 58, SHEET.teeY - 44, 2.4),
      placed("harbour", SHEET.teeX - 168, SHEET.teeY - 44, 1.0),
      placed("aurora", SHEET.teeX + 88, SHEET.teeY + 70, 3.0),
    ];
    state.phase = "aim";
    state.aimY = SHEET.teeY + 72;
    state.weight = 0.52;
    state.curlDir = -1;
    state.shotCall = "draw";
    state.message = "Mira calls the draw — mouse aims, SPACE throws";
    return true;
  }
  if (name === "end") {
    state.end = 4;
    state.score = { aurora: 6, harbour: 5 };
    state.hammer = "harbour";
    state.turn = "harbour";
    state.stonesLeft = { aurora: 0, harbour: 1 };
    state.stones = [
      placed("aurora", SHEET.teeX - 10, SHEET.teeY + 6, 0.9),
      placed("aurora", SHEET.teeX + 38, SHEET.teeY - 30, 2.2),
      placed("harbour", SHEET.teeX + 66, SHEET.teeY + 48, 1.5),
      placed("harbour", SHEET.teeX - 84, SHEET.teeY - 62, 0.2),
      placed("aurora", SHEET.teeX - 172, SHEET.teeY - 2, 2.9),
      placed("harbour", SHEET.teeX - 138, SHEET.teeY + 96, 1.7),
    ];
    const sliding = placed("harbour", 742, SHEET.teeY - 44, 0.4);
    sliding.vx = 330; sliding.vy = 18; sliding.spin = 1; sliding.moving = true;
    brushTrail(sliding, SHEET.hackX, 30);
    state.stones.push(sliding);
    state.activeStoneId = sliding.id;
    state.phase = "sliding";
    state.sweeping = true;
    state.stamina = 0.55;
    state.weight = 0.86;
    state.curlDir = 1;
    state.shotCall = "takeout";
    state.message = "Last stone, hammer in hand — Bram throws the takeout";
    state.frozen = true;
    return true;
  }
  if (name === "guard") {
    state.end = 1;
    state.score = { aurora: 0, harbour: 0 };
    state.hammer = "harbour";
    state.turn = "aurora";
    state.stonesLeft = { aurora: 5, harbour: 5 };
    state.stones = [
      placed("aurora", SHEET.teeX - 6, SHEET.teeY - 10, 1.4),
      placed("harbour", SHEET.teeX + 58, SHEET.teeY + 42, 0.6),
    ];
    state.phase = "aim";
    state.aimY = SHEET.teeY + 49;
    state.weight = 0.36;
    state.curlDir = -1;
    state.shotCall = "guard";
    state.message = "Shot stone sits — Mira calls the guard to protect it";
    return true;
  }
  return false;
}
