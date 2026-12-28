// End scoring and hammer rules, kept apart from rendering and input.

import { SHEET, STONE_RADIUS } from "./config.js";

export function distanceToButton(stone) {
  return Math.hypot(stone.x - SHEET.teeX, stone.y - SHEET.teeY);
}

export function inHouse(stone) {
  return stone.live && distanceToButton(stone) <= SHEET.houseRadius + STONE_RADIUS;
}

export function countingStones(stones) {
  const inPlay = stones.filter(inHouse).sort((a, b) => distanceToButton(a) - distanceToButton(b));
  if (inPlay.length === 0) return { team: null, points: 0, stones: [] };
  const best = inPlay[0];
  const rivals = inPlay.filter((s) => s.team !== best.team);
  const limit = rivals.length ? distanceToButton(rivals[0]) : Infinity;
  const counting = inPlay.filter((s) => s.team === best.team && distanceToButton(s) < limit);
  return { team: best.team, points: counting.length, stones: counting };
}

export function scoreEnd(stones) {
  const result = countingStones(stones);
  return {
    scorer: result.team,
    points: result.points,
    blank: result.team === null,
    countingIds: result.stones.map((s) => s.id),
  };
}

// The team that scores gives up the hammer. A blank end keeps it,
// which is why skips blank an end on purpose.
export function nextHammer(currentHammer, endResult) {
  if (endResult.blank) return currentHammer;
  return endResult.scorer === "aurora" ? "harbour" : "aurora";
}

export function shotStone(stones) {
  const inPlay = stones.filter(inHouse).sort((a, b) => distanceToButton(a) - distanceToButton(b));
  return inPlay.length ? inPlay[0] : null;
}

export function isGuard(stone) {
  return stone.live && !inHouse(stone) &&
    stone.x > SHEET.hogFarX && stone.x < SHEET.teeX - SHEET.houseRadius + 30 &&
    Math.abs(stone.y - SHEET.teeY) < 120;
}
