// Sheet geometry, team colours and match shape for Aurora Sheet.
// The sheet is shortened on purpose: the whole house, both hacks and every
// stone stay readable when a screenshot shrinks to a thumbnail.

export const VIEW = { width: 1280, height: 720 };

export const SHEET = {
  left: 56,
  top: 118,
  width: 1168,
  height: 438,
  hackX: 150,
  hogNearX: 330,
  hogFarX: 790,
  teeX: 1018,
  teeY: 337,
  houseRadius: 118,
  backX: 1156,
  centreY: 337,
};

export const STONE_RADIUS = 20;
export const STONES_PER_END = 6;
export const ENDS_IN_MATCH = 4;

export const TEAMS = {
  aurora: {
    id: "aurora",
    name: "AURORA",
    skip: "Mira",
    handle: "#0e7c86",
    handleLight: "#35c4b5",
    ring: "#0b5563",
    label: "YOU",
  },
  harbour: {
    id: "harbour",
    name: "HARBOUR",
    skip: "Bram",
    handle: "#d97706",
    handleLight: "#fbbf24",
    ring: "#92400e",
    label: "AI",
  },
};

export const SHOT_CALLS = [
  { id: "guard", key: "1", name: "GUARD", weight: 0.36, note: "sit in front" },
  { id: "draw", key: "2", name: "DRAW", weight: 0.52, note: "curl to the button" },
  { id: "freeze", key: "3", name: "FREEZE", weight: 0.545, note: "stop on their stone" },
  { id: "takeout", key: "4", name: "TAKEOUT", weight: 0.86, note: "hit and roll out" },
];

export function weightToSpeed(weight) {
  // Calibrated against ICE_FRICTION so the calls land where they promise:
  // guard stops in front of the house, draw sits on the button, and a
  // takeout arrives with enough pace to clear a stone through the back.
  return 235 + weight * 55 + weight * weight * 175;
}

export function speedToWeight(speed) {
  return Math.max(0, Math.min(1, (Math.sqrt(55 * 55 + 700 * (speed - 235)) - 55) / 350));
}
