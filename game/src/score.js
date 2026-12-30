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

// What the next stone decides, in plain words. Curling turns on the
// last stone of an end: it can win the match, steal against the hammer,
// or blank the end to keep the hammer. The ribbon on the sheet reads
// this so a player always knows what a throw is worth.
export function stakesLine(state) {
  const counting = countingStones(state.stones);
  const left = state.stonesLeft.aurora + state.stonesLeft.harbour;
  const finalEnd = state.end >= state.endsTotal;
  const diff = state.score.aurora - state.score.harbour;
  const thrower = state.turn;
  if (state.phase === "over") return null;
  if (left <= 1) {
    // Last stone of the end. Work out what scoring does to the match.
    if (finalEnd && diff === 0) return "LAST STONE · SCORE AND WIN THE MATCH";
    if (finalEnd && Math.abs(diff) === 1) {
      const leader = diff > 0 ? "aurora" : "harbour";
      return counting.team && counting.team !== leader
        ? "LAST STONE · STEAL IT OR LOSE"
        : "LAST STONE · ONE POINT TIES THE MATCH";
    }
    if (counting.team && counting.team !== state.hammer) {
      return `LAST STONE · ${counting.team === "aurora" ? "AURORA" : "HARBOUR"} STEALS ${counting.points} IF IT HOLDS`;
    }
    return "LAST STONE · HAMMER DECIDES THE END";
  }
  if (left <= 3 && counting.team && counting.team !== state.hammer) {
    return `${counting.team === "aurora" ? "AURORA" : "HARBOUR"} SITS SHOT AGAINST THE HAMMER`;
  }
  if (finalEnd && diff === 0) return "FINAL END · TIED · HAMMER THROWS LAST";
  if (thrower === state.hammer && left <= 2) return "HAMMER IN HAND · TWO STONES LEFT";
  return null;
}

export function isGuard(stone) {
  return stone.live && !inHouse(stone) &&
    stone.x > SHEET.hogFarX && stone.x < SHEET.teeX - SHEET.houseRadius + 30 &&
    Math.abs(stone.y - SHEET.teeY) < 120;
}
