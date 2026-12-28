// Bram, the Harbour skip. He plans like a skip: simulate a spread of
// draws, guards and takeouts on the real physics, then value the end
// position each one leaves, with the hammer and the score in mind.

import { SHEET } from "./config.js";
import { simulateShot } from "./physics.js";
import { countingStones, distanceToButton, inHouse, isGuard, shotStone } from "./score.js";

function valuePosition(stones, team, context) {
  const foe = team === "aurora" ? "harbour" : "aurora";
  const count = countingStones(stones);
  let value = 0;
  if (count.team === team) value += count.points * 26;
  if (count.team === foe) value -= count.points * 26;
  for (const stone of stones) {
    if (!stone.live) continue;
    const d = distanceToButton(stone);
    if (inHouse(stone)) {
      const closeness = Math.max(0, 1 - d / (SHEET.houseRadius + 20));
      value += (stone.team === team ? 1 : -1) * closeness * 9;
    } else if (isGuard(stone)) {
      // A centre guard is worth more when you already sit shot.
      const shield = count.team === stone.team ? 7 : 3.5;
      value += (stone.team === team ? 1 : -1) * shield;
    }
  }
  // Last stone is precious: with the hammer, one point is a failure
  // when the match is close, so chase a second counting stone.
  if (context.hammer === team && count.team === team && count.points >= 2) value += 10;
  if (context.hammer !== team && count.team === team && count.points >= 1) value += 8;
  return value;
}

function candidateShots(stones, team) {
  const foe = team === "aurora" ? "harbour" : "aurora";
  const shot = shotStone(stones);
  const candidates = [];
  const add = (call, aimY, weight, curl) => candidates.push({ call, aimY, weight, curl });

  for (const curl of [-1, 1]) {
    for (const off of [-46, -22, 0, 22, 46]) {
      add("DRAW", SHEET.teeY + off - curl * 49, 0.52, curl);
      add("DRAW", SHEET.teeY + off - curl * 49, 0.56, curl);
    }
    add("GUARD", SHEET.teeY - curl * 47, 0.35, curl);
    add("GUARD", SHEET.teeY + 30 - curl * 47, 0.38, curl);
  }
  const targets = stones.filter((s) => s.live && s.team === foe && (inHouse(s) || isGuard(s)));
  for (const target of targets.slice(0, 4)) {
    for (const curl of [-1, 1]) {
      add("TAKEOUT", target.y - curl * 16, 0.86, curl);
      add("TAKEOUT", target.y - curl * 16, 0.97, curl);
      add("FREEZE", target.y - curl * 40, 0.58, curl);
    }
  }
  if (shot && shot.team === foe) {
    add("TAKEOUT", shot.y, 1.0, 1);
    add("TAKEOUT", shot.y, 1.0, -1);
  }
  return candidates;
}

export function planAiShot(stones, team, context) {
  let best = null;
  for (const cand of candidateShots(stones, team)) {
    const sim = simulateShot(stones, team, cand.aimY, cand.weight, cand.curl);
    let value = valuePosition(sim.stones, team, context);
    if (!sim.thrown.live) value -= 6; // hogged or rolled out: wasted stone
    if (cand.call === "TAKEOUT" && !sim.touched) value -= 9;
    if (!best || value > best.value) best = { ...cand, value };
  }
  // Bram is good, not perfect: a small execution wobble on every shot,
  // smaller when the end is on the line.
  const wobble = context.lastStone ? 5 : 11;
  best.aimY += (Math.random() * 2 - 1) * wobble;
  best.weight = Math.max(0.12, Math.min(1, best.weight + (Math.random() * 2 - 1) * 0.018));
  best.plan = describePlan(best, stones, team, context);
  return best;
}

export function describePlan(shot, stones, team, context) {
  const count = countingStones(stones);
  if (shot.call === "TAKEOUT") return "Bram calls the takeout";
  if (shot.call === "GUARD") return count.team === team ? "Bram guards his shot stone" : "Bram puts a guard up";
  if (shot.call === "FREEZE") return "Bram freezes onto your stone";
  if (context.hammer === team) return "Bram draws for the hammer point";
  return "Bram draws to the button";
}
