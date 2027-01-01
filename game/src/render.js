// Drawing Aurora Sheet: a night harbour rink under aurora light.
// Everything is canvas shapes, so the game ships with no image files.

import { SHEET, SHOT_CALLS, STONE_RADIUS, TEAMS, VIEW } from "./config.js";
import { countingStones, shotStone, stakesLine } from "./score.js";

const INK = "#eaf6f7";
const DIM = "#9fc3cc";

export function drawScene(ctx, state) {
  drawNightHarbour(ctx, state.time);
  drawScoreboard(ctx, state);
  drawSheet(ctx, state);
  drawBrushTrails(ctx, state);
  if (state.phase === "aim" && state.preview) drawAimPreview(ctx, state);
  for (const stone of state.stones) if (stone.live) drawStone(ctx, stone, state);
  drawBrushers(ctx, state);
  drawStakesRibbon(ctx, state);
  drawControlPanel(ctx, state);
  if (state.banner) drawBanner(ctx, state.banner);
}

function drawNightHarbour(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, "#06182b");
  sky.addColorStop(0.55, "#0a2a3f");
  sky.addColorStop(1, "#071521");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Aurora ribbons over the harbour, drifting slowly.
  for (let band = 0; band < 3; band++) {
    ctx.beginPath();
    for (let x = 0; x <= VIEW.width; x += 32) {
      const y = 26 + band * 22 + Math.sin(x / 210 + time * 0.35 + band * 1.7) * 13;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = ["rgba(53,196,181,0.34)", "rgba(94,234,212,0.20)", "rgba(167,139,250,0.16)"][band];
    ctx.lineWidth = 17 - band * 4;
    ctx.lineCap = "round";
    ctx.stroke();
  }
  // Lantern dots along the quay, top and bottom margins.
  for (let i = 0; i < 26; i++) {
    const x = 34 + i * 49;
    const glow = 0.55 + 0.3 * Math.sin(time * 2 + i * 1.3);
    ctx.fillStyle = `rgba(251,191,36,${glow})`;
    ctx.beginPath(); ctx.arc(x, 104, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 20, 568, 2.2, 0, Math.PI * 2); ctx.fill();
  }
}

function drawScoreboard(ctx, state) {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = INK;
  ctx.font = "700 25px Georgia, serif";
  ctx.fillText("AURORA SHEET", 150, 40);
  ctx.font = "15px Georgia, serif";
  ctx.fillStyle = DIM;
  ctx.fillText("harbour curling club", 150, 66);

  const boardX = 318, boardW = 644;
  roundRect(ctx, boardX, 14, boardW, 82, 12);
  ctx.fillStyle = "rgba(4,26,38,0.88)";
  ctx.fill();
  ctx.strokeStyle = "rgba(53,196,181,0.55)";
  ctx.lineWidth = 2;
  ctx.stroke();

  drawTeamScore(ctx, "aurora", state, boardX + 92);
  drawTeamScore(ctx, "harbour", state, boardX + boardW - 92);

  ctx.fillStyle = INK;
  ctx.font = "700 27px Georgia, serif";
  ctx.fillText(`END ${state.end} / ${state.endsTotal}`, boardX + boardW / 2, 38);
  ctx.font = "700 19px Georgia, serif";
  ctx.fillStyle = "#fbbf24";
  const hammerTeam = TEAMS[state.hammer];
  ctx.fillText(`HAMMER: ${hammerTeam.name}`, boardX + boardW / 2, 68);
  // Hammer glyph beside the word, so it reads at thumbnail size.
  drawHammer(ctx, boardX + boardW / 2 - 122, 68, hammerTeam.handleLight);

  ctx.fillStyle = DIM;
  ctx.font = "16px Georgia, serif";
  ctx.textAlign = "right";
  ctx.fillText(state.phase === "over" ? "match complete" : `${TEAMS[state.turn].skip} to throw`, 1246, 40);
  ctx.fillText("M sound · R restart", 1246, 66);
  ctx.textAlign = "center";
}

function drawTeamScore(ctx, teamId, state, cx) {
  const team = TEAMS[teamId];
  ctx.fillStyle = team.handleLight;
  ctx.font = "700 21px Georgia, serif";
  ctx.fillText(`${team.name} · ${team.label}`, cx, 34);
  ctx.fillStyle = INK;
  ctx.font = "700 42px Georgia, serif";
  ctx.fillText(String(state.score[teamId]), cx - 34, 70);
  // Stones still to throw this end, as handle-coloured pips.
  const left = state.stonesLeft[teamId];
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.arc(cx + 6 + i * 17, 70, 6.5, 0, Math.PI * 2);
    ctx.fillStyle = i < left ? team.handleLight : "rgba(234,246,247,0.16)";
    ctx.fill();
  }
  if (state.turn === teamId && state.phase !== "over") {
    ctx.fillStyle = "#fbbf24";
    ctx.beginPath();
    ctx.moveTo(cx - 78, 62); ctx.lineTo(cx - 66, 70); ctx.lineTo(cx - 78, 78);
    ctx.closePath(); ctx.fill();
  }
}

function drawHammer(ctx, x, y, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.6);
  ctx.fillStyle = colour;
  ctx.fillRect(-3, -2, 6, 22);
  ctx.fillRect(-13, -11, 26, 10);
  ctx.restore();
}

function drawSheet(ctx, state) {
  // Wooden boards around the ice.
  roundRect(ctx, SHEET.left - 14, SHEET.top - 14, SHEET.width + 28, SHEET.height + 28, 18);
  ctx.fillStyle = "#5b3a22";
  ctx.fill();
  ctx.strokeStyle = "#8a5a33";
  ctx.lineWidth = 3;
  ctx.stroke();
  for (let x = SHEET.left; x < SHEET.left + SHEET.width; x += 72) {
    ctx.strokeStyle = "rgba(0,0,0,0.18)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, SHEET.top - 12); ctx.lineTo(x, SHEET.top + SHEET.height + 12); ctx.stroke();
  }

  const ice = ctx.createLinearGradient(SHEET.left, SHEET.top, SHEET.left + SHEET.width, SHEET.top + SHEET.height);
  ice.addColorStop(0, "#dceef2");
  ice.addColorStop(0.5, "#eef7f7");
  ice.addColorStop(1, "#cfe6ec");
  roundRect(ctx, SHEET.left, SHEET.top, SHEET.width, SHEET.height, 10);
  ctx.fillStyle = ice;
  ctx.fill();

  ctx.save();
  roundRect(ctx, SHEET.left, SHEET.top, SHEET.width, SHEET.height, 10);
  ctx.clip();
  drawPebble(ctx);
  drawAuroraReflection(ctx, state.time);
  drawIceEmblem(ctx);
  drawSheetLines(ctx);
  drawHouse(ctx);
  ctx.restore();
}

function drawPebble(ctx) {
  // Deterministic speckle so the ice texture never flickers.
  let seed = 1234567;
  const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  ctx.fillStyle = "rgba(90,140,160,0.16)";
  for (let i = 0; i < 520; i++) {
    const x = SHEET.left + rand() * SHEET.width;
    const y = SHEET.top + rand() * SHEET.height;
    ctx.fillRect(x, y, 2, 2);
  }
}

function drawAuroraReflection(ctx, time) {
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    for (let x = SHEET.left; x <= SHEET.left + SHEET.width; x += 40) {
      const y = SHEET.top + 44 + i * 104 + Math.sin(x / 260 + time * 0.3 + i * 2) * 16;
      if (x === SHEET.left) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = i % 2 ? "rgba(53,196,181,0.10)" : "rgba(251,191,36,0.07)";
    ctx.lineWidth = 26;
    ctx.stroke();
  }
}

function drawIceEmblem(ctx) {
  // Harbour compass rose frozen into the middle of the sheet.
  const cx = 512, cy = SHEET.centreY;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = "rgba(14,124,134,0.20)";
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, 92, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 64, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const len = i % 2 === 0 ? 92 : 58;
    ctx.fillStyle = i % 2 === 0 ? "rgba(14,124,134,0.20)" : "rgba(217,119,6,0.18)";
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.lineTo(Math.cos(a + 0.16) * 20, Math.sin(a + 0.16) * 20);
    ctx.lineTo(Math.cos(a - 0.16) * 20, Math.sin(a - 0.16) * 20);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = "rgba(11,85,99,0.34)";
  ctx.font = "700 19px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("AURORA SHEET", 0, 122);
  ctx.restore();
}

function drawSheetLines(ctx) {
  const top = SHEET.top, bottom = SHEET.top + SHEET.height;
  ctx.lineWidth = 3;
  // Centre line and tee line.
  ctx.strokeStyle = "rgba(11,85,99,0.5)";
  ctx.beginPath(); ctx.moveTo(SHEET.left, SHEET.centreY); ctx.lineTo(SHEET.left + SHEET.width, SHEET.centreY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(SHEET.teeX, top); ctx.lineTo(SHEET.teeX, bottom); ctx.stroke();
  // Hog lines, back line, hack.
  ctx.strokeStyle = "#b45309";
  ctx.lineWidth = 6;
  for (const x of [SHEET.hogNearX, SHEET.hogFarX]) {
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bottom); ctx.stroke();
  }
  ctx.strokeStyle = "rgba(11,85,99,0.75)";
  ctx.beginPath(); ctx.moveTo(SHEET.backX, top); ctx.lineTo(SHEET.backX, bottom); ctx.stroke();
  ctx.fillStyle = "#334155";
  roundRect(ctx, SHEET.hackX - 26, SHEET.centreY - 8, 52, 16, 5); ctx.fill();
  // Guard zone shading between far hog and house.
  ctx.fillStyle = "rgba(14,124,134,0.07)";
  ctx.fillRect(SHEET.hogFarX, top, SHEET.teeX - SHEET.houseRadius - SHEET.hogFarX, SHEET.height);

  ctx.fillStyle = "rgba(11,60,74,0.72)";
  ctx.font = "700 16px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("HACK", SHEET.hackX, top + 24);
  ctx.fillText("HOG", SHEET.hogNearX, top + 24);
  ctx.fillText("HOG", SHEET.hogFarX, top + 24);
  ctx.fillText("GUARD ZONE", (SHEET.hogFarX + SHEET.teeX - SHEET.houseRadius) / 2, bottom - 20);
  ctx.fillText("BACK", SHEET.backX, top + 24);
}

function drawHouse(ctx) {
  const rings = [
    [SHEET.houseRadius, "#0e7c86"],
    [SHEET.houseRadius * 0.74, "#f7f3e3"],
    [SHEET.houseRadius * 0.48, "#d97706"],
    [SHEET.houseRadius * 0.24, "#f7f3e3"],
  ];
  for (const [r, colour] of rings) {
    ctx.beginPath();
    ctx.arc(SHEET.teeX, SHEET.teeY, r, 0, Math.PI * 2);
    ctx.fillStyle = colour;
    ctx.fill();
    ctx.strokeStyle = "rgba(7,40,52,0.35)";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(SHEET.teeX, SHEET.teeY, 9, 0, Math.PI * 2);
  ctx.fillStyle = "#0b5563";
  ctx.fill();
  ctx.fillStyle = "rgba(7,40,52,0.8)";
  ctx.font = "700 17px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("HOUSE", SHEET.teeX, SHEET.teeY - SHEET.houseRadius - 14);
}

function drawBrushTrails(ctx, state) {
  for (const stone of state.stones) {
    if (!stone.trail || stone.trail.length < 2) continue;
    const active = state.sweeping && stone.id === state.activeStoneId;
    // Frosted brush trail: a teal swath with two broom lines in it.
    // Contrast raised for round 3: the pale core used to wash the
    // trail out at thumbnail size, and the trail is the sweeping proof.
    for (const [width, style] of [[50, "rgba(14,124,134,0.55)"], [22, "rgba(255,255,255,0.45)"]]) {
      ctx.beginPath();
      stone.trail.forEach((p, i) => { if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); });
      ctx.strokeStyle = style;
      ctx.lineWidth = width;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();
    }
    for (const off of [-9, 9]) {
      ctx.beginPath();
      stone.trail.forEach((p, i) => {
        if (i === 0) ctx.moveTo(p.x, p.y + off); else ctx.lineTo(p.x, p.y + off);
      });
      ctx.strokeStyle = active ? "rgba(7,74,86,0.9)" : "rgba(70,120,140,0.55)";
      ctx.lineWidth = 4.5;
      ctx.stroke();
    }
  }
}

function drawAimPreview(ctx, state) {
  const path = state.preview.path;
  ctx.fillStyle = "rgba(11,85,99,0.85)";
  path.forEach((p, i) => {
    if (i % 2 === 1) return;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4.2, 0, Math.PI * 2);
    ctx.fill();
  });
  const end = path[path.length - 1];
  if (end) {
    ctx.beginPath();
    ctx.arc(end.x, end.y, STONE_RADIUS, 0, Math.PI * 2);
    ctx.strokeStyle = TEAMS.aurora.handle;
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // The skip's broom: where Mira is asking for the stone.
  const aimX = SHEET.teeX, aimY = state.aimY;
  ctx.strokeStyle = "#7c4a21";
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(aimX + 26, aimY - 44); ctx.lineTo(aimX, aimY); ctx.stroke();
  ctx.fillStyle = TEAMS.aurora.handle;
  roundRect(ctx, aimX - 7, aimY - 5, 14, 26, 4); ctx.fill();
}

export function drawStone(ctx, stone, state) {
  const team = TEAMS[stone.team];
  ctx.beginPath();
  ctx.ellipse(stone.x + 4, stone.y + 7, STONE_RADIUS, STONE_RADIUS * 0.82, 0, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(7,40,52,0.28)";
  ctx.fill();

  const granite = ctx.createRadialGradient(stone.x - 7, stone.y - 8, 4, stone.x, stone.y, STONE_RADIUS);
  granite.addColorStop(0, "#f1f5f4");
  granite.addColorStop(0.65, "#b8c4c6");
  granite.addColorStop(1, "#7d8b8f");
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, STONE_RADIUS, 0, Math.PI * 2);
  ctx.fillStyle = granite;
  ctx.fill();
  ctx.strokeStyle = "#47565b";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Running band and handle, rotating with the stone's spin.
  ctx.beginPath();
  ctx.arc(stone.x, stone.y, STONE_RADIUS - 5, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(71,86,91,0.55)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.save();
  ctx.translate(stone.x, stone.y);
  ctx.rotate(stone.angle);
  ctx.beginPath();
  ctx.arc(0, 0, 11, 0, Math.PI * 2);
  ctx.fillStyle = team.handle;
  ctx.fill();
  ctx.strokeStyle = team.ring;
  ctx.lineWidth = 2;
  ctx.stroke();
  roundRect(ctx, -3.5, -11, 7, 22, 3);
  ctx.fillStyle = team.handleLight;
  ctx.fill();
  ctx.restore();

  const counting = countingStones(state.stones).stones.some((s) => s.id === stone.id);
  const shot = shotStone(state.stones);
  if (counting) {
    ctx.beginPath();
    ctx.arc(stone.x, stone.y, STONE_RADIUS + 5 + Math.sin(state.time * 4) * 1.4, 0, Math.PI * 2);
    ctx.strokeStyle = "#f59e0b";
    ctx.lineWidth = 3.5;
    ctx.stroke();
  }
  if (shot && shot.id === stone.id) {
    ctx.fillStyle = "#92400e";
    ctx.font = "700 14px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("SHOT", stone.x, stone.y - STONE_RADIUS - 10);
  }
}

function drawBrushers(ctx, state) {
  const stone = state.stones.find((s) => s.id === state.activeStoneId && s.live && s.moving);
  if (!stone) return;
  const team = TEAMS[stone.team];
  const speed = Math.hypot(stone.vx, stone.vy) || 1;
  const fx = stone.vx / speed, fy = stone.vy / speed;
  const px = -fy, py = fx;
  for (const side of [-1, 1]) {
    const bx = stone.x + fx * 40 + px * side * 36;
    const by = stone.y + fy * 40 + py * side * 36;
    const sweepSwing = state.sweeping ? Math.sin(state.time * 16 + side) * 9 : 0;
    // Broom first, head on the ice ahead of the stone. Amber head and a
    // dark-edged handle so the sweeping reads at thumbnail size; the
    // team-coloured head used to vanish against the body.
    const headX = stone.x + fx * 40 + px * side * 15;
    const headY = stone.y + fy * 40 + py * side * 15 + sweepSwing * 0.4;
    // Handle starts at the body's front edge so a wood segment stays
    // visible between body and head instead of hiding under the body.
    const gripX = bx + fx * 15, gripY = by - 6 + fy * 15;
    ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(7,40,52,0.6)";
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(gripX, gripY);
    ctx.lineTo(headX, headY);
    ctx.stroke();
    ctx.strokeStyle = "#b07a3f";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(gripX, gripY);
    ctx.lineTo(headX, headY);
    ctx.stroke();
    ctx.fillStyle = "#d97706";
    ctx.beginPath();
    ctx.ellipse(headX, headY, 23, 11, Math.atan2(fy, fx), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(7,40,52,0.65)";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // Bristle ticks on the ice side of the head.
    ctx.strokeStyle = "#92400e";
    ctx.lineWidth = 3;
    for (let t = -2; t <= 2; t++) {
      const tx = headX + px * t * 7, ty = headY + py * t * 7;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx + fx * 9, ty + fy * 9);
      ctx.stroke();
    }
    // Body, head and team scarf, seen from above-side.
    ctx.beginPath();
    ctx.ellipse(bx, by + 12, 21, 27, 0, 0, Math.PI * 2);
    ctx.fillStyle = team.ring;
    ctx.fill();
    ctx.strokeStyle = "rgba(7,40,52,0.45)";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(bx, by - 19, 14, 0, Math.PI * 2);
    ctx.fillStyle = "#f2c9a0";
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx, by - 22, 14, Math.PI, Math.PI * 2);
    ctx.fillStyle = team.handleLight;
    ctx.fill();
    ctx.strokeStyle = team.handleLight;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(bx - 8, by - 3); ctx.lineTo(bx + 8, by - 3); ctx.stroke();
  }
  if (state.sweeping) {
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    for (let i = 0; i < 14; i++) {
      const a = state.time * 9 + i * 2.4;
      const r = 30 + (i % 4) * 8;
      ctx.fillRect(stone.x + Math.cos(a) * r, stone.y + Math.sin(a) * r * 0.7, 3, 3);
    }
  }
}

function drawControlPanel(ctx, state) {
  roundRect(ctx, 42, 584, 1196, 122, 14);
  ctx.fillStyle = "rgba(4,26,38,0.92)";
  ctx.fill();
  ctx.strokeStyle = "rgba(53,196,181,0.45)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = INK;
  ctx.font = "700 28px Georgia, serif";
  ctx.fillText(state.message, 66, 612);

  // Shot call chips.
  SHOT_CALLS.forEach((call, i) => {
    const x = 66 + i * 168, y = 640, w = 152, h = 48;
    const selected = state.shotCall === call.id && state.phase === "aim";
    roundRect(ctx, x, y, w, h, 10);
    ctx.fillStyle = selected ? "#0e7c86" : "rgba(234,246,247,0.08)";
    ctx.fill();
    ctx.strokeStyle = selected ? "#5eead4" : "rgba(159,195,204,0.5)";
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    ctx.fillStyle = INK;
    ctx.font = "700 19px Georgia, serif";
    ctx.fillText(`${call.key} ${call.name}`, x + 14, y + 17);
    ctx.font = "13.5px Georgia, serif";
    ctx.fillStyle = selected ? "#d7fffa" : DIM;
    ctx.fillText(call.note, x + 14, y + 36);
  });

  drawWeightBar(ctx, state);
  drawCurlAndSweep(ctx, state);
}

function drawWeightBar(ctx, state) {
  const x = 770, y = 648, w = 250;
  ctx.fillStyle = DIM;
  ctx.font = "700 15px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText("WEIGHT  ↑ ↓", x, y - 16);
  const zones = [[0, 0.42, "#155e6b", "GUARD"], [0.42, 0.68, "#0e7c86", "DRAW"], [0.68, 1, "#b45309", "TAKEOUT"]];
  for (const [from, to, colour, label] of zones) {
    ctx.fillStyle = colour;
    ctx.fillRect(x + from * w, y, (to - from) * w, 20);
    ctx.fillStyle = INK;
    ctx.font = "700 12.5px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(label, x + ((from + to) / 2) * w, y + 10);
  }
  const mx = x + state.weight * w;
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.moveTo(mx - 8, y - 8); ctx.lineTo(mx + 8, y - 8); ctx.lineTo(mx, y + 2);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(mx - 2, y, 4, 20);
  ctx.textAlign = "left";
}

function drawCurlAndSweep(ctx, state) {
  const x = 1052;
  ctx.fillStyle = DIM;
  ctx.font = "700 15px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText("CURL  C / Q E", x, 632);
  ctx.fillStyle = INK;
  ctx.font = "700 23px Georgia, serif";
  ctx.fillText(state.curlDir < 0 ? "↺ bends up" : "↻ bends down", x, 658);
  ctx.fillStyle = DIM;
  ctx.font = "700 15px Georgia, serif";
  ctx.fillText(state.phase === "sliding" ? "HOLD SPACE: SWEEP" : "SPACE / CLICK: THROW", x, 684);
  // Sweep stamina.
  roundRect(ctx, x, 692, 160, 8, 4);
  ctx.fillStyle = "rgba(234,246,247,0.15)";
  ctx.fill();
  roundRect(ctx, x, 692, 160 * Math.max(0, Math.min(1, state.stamina)), 8, 4);
  ctx.fillStyle = state.sweeping ? "#5eead4" : "#0e7c86";
  ctx.fill();
}

// One line across the empty ice saying what this stone decides. It sits
// left of the house so it never covers a stone, and the type is big
// enough to read when the screenshot shrinks to a thumbnail.
function drawStakesRibbon(ctx, state) {
  const line = stakesLine(state);
  if (!line) return;
  ctx.font = "700 29px Georgia, serif";
  const w = ctx.measureText(line).width + 44;
  const x = 84, y = 146;
  roundRect(ctx, x, y, w, 48, 10);
  ctx.fillStyle = "rgba(146,64,14,0.94)";
  ctx.fill();
  ctx.strokeStyle = "#fbbf24";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = "#fff7e0";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(line, x + w / 2, y + 25);
}

function drawBanner(ctx, banner) {
  roundRect(ctx, 340, 252, 600, 150, 18);
  ctx.fillStyle = "rgba(4,26,38,0.94)";
  ctx.fill();
  ctx.strokeStyle = "#fbbf24";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = INK;
  ctx.font = "700 40px Georgia, serif";
  ctx.fillText(banner.title, 640, 308);
  ctx.font = "21px Georgia, serif";
  ctx.fillStyle = DIM;
  ctx.fillText(banner.sub, 640, 352);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
