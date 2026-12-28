// Aurora Sheet match flow: turns, ends, hammer, sweeping stamina.
// Physics, AI, scoring, rendering and input each live in their own file.

import { ENDS_IN_MATCH, SHEET, SHOT_CALLS, STONES_PER_END, TEAMS } from "./config.js";
import { anyMoving, launchStone, makeStone, simulateShot, stepStones } from "./physics.js";
import { nextHammer, scoreEnd } from "./score.js";
import { planAiShot } from "./ai.js";
import { drawScene } from "./render.js";
import { attachInput, clampAimY } from "./input.js";
import { RinkAudio } from "./audio.js";
import { stageShot } from "./shots.js";

const canvas = document.getElementById("rink");
const ctx = canvas.getContext("2d");
const audio = new RinkAudio();

const state = {
  time: 0,
  phase: "aim", // aim | aiAim | sliding | endBanner | over
  end: 1,
  endsTotal: ENDS_IN_MATCH,
  score: { aurora: 0, harbour: 0 },
  hammer: "harbour",
  turn: "aurora",
  stones: [],
  stonesLeft: { aurora: STONES_PER_END, harbour: STONES_PER_END },
  aimY: SHEET.teeY,
  weight: 0.52,
  curlDir: 1,
  shotCall: "draw",
  preview: null,
  activeStoneId: -1,
  sweeping: false,
  sweepHeld: false,
  stamina: 1,
  message: "",
  banner: null,
  bannerUntil: 0,
  aiTimer: 0,
  aiPlan: null,
  thrownTouched: false,
  frozen: false,
};

function other(team) { return team === "aurora" ? "harbour" : "aurora"; }

function startEnd(firstEnd = false) {
  state.stones = [];
  state.stonesLeft = { aurora: STONES_PER_END, harbour: STONES_PER_END };
  state.turn = other(state.hammer); // hammer throws last
  state.activeStoneId = -1;
  state.sweeping = false;
  state.stamina = 1;
  state.banner = null;
  beginTurn();
  if (firstEnd) {
    state.message = "End 1 — Mira throws first, Bram holds the hammer";
  }
}

function beginTurn() {
  state.preview = null;
  if (state.turn === "aurora") {
    state.phase = "aim";
    applyShotCall(state.shotCall, true);
    state.message = `Mira to throw — ${SHOT_CALLS.find((c) => c.id === state.shotCall).name.toLowerCase()} called`;
    refreshPreview();
  } else {
    state.phase = "aiAim";
    state.aiTimer = 1.05;
    state.aiPlan = planAiShot(state.stones, "harbour", {
      hammer: state.hammer,
      lastStone: state.stonesLeft.harbour === 1,
      score: state.score,
    });
    state.message = state.aiPlan.plan;
  }
}

function applyShotCall(id, keepAim = false) {
  const call = SHOT_CALLS.find((c) => c.id === id);
  if (!call) return;
  state.shotCall = id;
  state.weight = call.weight;
  if (!keepAim) {
    // Point the broom where the call wants the stone, curl allowed for.
    const targetY = id === "guard" ? SHEET.teeY : SHEET.teeY;
    state.aimY = clampAimY(targetY - state.curlDir * (49));
  }
  refreshPreview();
}

function refreshPreview() {
  if (state.phase !== "aim") { state.preview = null; return; }
  state.preview = simulateShot(state.stones, "aurora", state.aimY, state.weight, state.curlDir);
}

function throwStone(team, aimY, weight, curlDir) {
  const stone = makeStone(team, SHEET.hackX, SHEET.centreY);
  state.stones.push(stone);
  launchStone(stone, aimY, weight, curlDir);
  state.stonesLeft[team] -= 1;
  state.activeStoneId = stone.id;
  state.thrownTouched = false;
  state.phase = "sliding";
  state.preview = null;
  state.stamina = Math.min(1, state.stamina + 0.25);
  state.message = team === "aurora"
    ? "Away it goes — hold SPACE to sweep it farther and straighter"
    : "Bram's stone is away — watch the curl";
}

function finishShot() {
  const thrown = state.stones.find((s) => s.id === state.activeStoneId);
  if (thrown && thrown.live && !state.thrownTouched && thrown.x + 20 < SHEET.hogFarX) {
    thrown.live = false;
    state.message = "Hogged — short of the far hog line, stone comes off";
  }
  state.sweeping = false;
  audio.setSweeping(false);
  state.activeStoneId = -1;

  if (state.stonesLeft.aurora === 0 && state.stonesLeft.harbour === 0) {
    finishEnd();
    return;
  }
  state.turn = other(state.turn);
  if (state.stonesLeft[state.turn] === 0) state.turn = other(state.turn);
  beginTurn();
}

function finishEnd() {
  const result = scoreEnd(state.stones);
  if (!result.blank) state.score[result.scorer] += result.points;
  const title = result.blank
    ? `End ${state.end} blanked`
    : `${TEAMS[result.scorer].name} scores ${result.points}`;
  const hammerNext = nextHammer(state.hammer, result);
  state.banner = {
    title,
    sub: result.blank
      ? `${TEAMS[state.hammer].name} keeps the hammer · ${state.score.aurora}–${state.score.harbour}`
      : `Hammer passes to ${TEAMS[hammerNext].name} · ${state.score.aurora}–${state.score.harbour}`,
  };
  audio.chime(result.scorer === "aurora");
  state.hammer = hammerNext;
  state.phase = "endBanner";
  state.bannerUntil = state.time + 3.2;
}

function finishMatch() {
  state.phase = "over";
  const a = state.score.aurora, h = state.score.harbour;
  state.banner = {
    title: a === h ? "Honours even at the harbour" : a > h ? "AURORA WINS THE SHEET" : "HARBOUR TAKES THE SHEET",
    sub: `Final ${a}–${h} · press R for another match`,
  };
  state.message = "Press R to play another match";
  audio.chime(a >= h);
}

function restart() {
  state.end = 1;
  state.score = { aurora: 0, harbour: 0 };
  state.hammer = "harbour";
  state.frozen = false;
  startEnd(true);
}

const handlers = {
  aim(y) {
    if (state.phase !== "aim") return;
    state.aimY = y;
    refreshPreview();
  },
  press(point) {
    audio.wake();
    if (state.phase === "aim") {
      // Clicking a shot-call chip picks the call; elsewhere throws.
      const chip = SHOT_CALLS.findIndex((c, i) =>
        point.x >= 66 + i * 168 && point.x <= 66 + i * 168 + 152 && point.y >= 640 && point.y <= 688);
      if (chip >= 0) { applyShotCall(SHOT_CALLS[chip].id); return; }
      state.sweepHeld = true;
      throwStone("aurora", state.aimY, state.weight, state.curlDir);
    } else if (state.phase === "sliding") {
      state.sweepHeld = true;
    }
  },
  release() { state.sweepHeld = false; },
  key(key, down) {
    if (down) audio.wake();
    if (key === "m" && down) { state.message = audio.toggleMute() ? "Sound off" : "Sound on"; return; }
    if (key === "r" && down) { restart(); return; }
    if (key === " ") { state.sweepHeld = down; if (down && state.phase === "aim") throwStone("aurora", state.aimY, state.weight, state.curlDir); return; }
    if (!down || state.phase !== "aim") return;
    const call = SHOT_CALLS.find((c) => c.key === key);
    if (call) { applyShotCall(call.id); state.message = `${call.name} called — ${call.note}`; }
    if (key === "arrowup" || key === "w") { state.weight = Math.min(1, state.weight + 0.02); refreshPreview(); }
    if (key === "arrowdown" || key === "s") { state.weight = Math.max(0.08, state.weight - 0.02); refreshPreview(); }
    if (key === "arrowleft" || key === "a") { state.aimY = clampAimY(state.aimY - 6); refreshPreview(); }
    if (key === "arrowright" || key === "d") { state.aimY = clampAimY(state.aimY + 6); refreshPreview(); }
    if (key === "c") { state.curlDir *= -1; refreshPreview(); }
    if (key === "q") { state.curlDir = -1; refreshPreview(); }
    if (key === "e") { state.curlDir = 1; refreshPreview(); }
  },
};

attachInput(canvas, handlers);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (!state.frozen) {
    state.time += dt;
    update(dt);
  }
  drawScene(ctx, state);
  requestAnimationFrame(frame);
}

function update(dt) {
  if (state.phase === "aiAim") {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0 && state.aiPlan) {
      const plan = state.aiPlan;
      state.weight = plan.weight;
      state.curlDir = plan.curl;
      state.shotCall = plan.call.toLowerCase();
      throwStone("harbour", plan.aimY, plan.weight, plan.curl);
      state.aiPlan = null;
    }
  }
  if (state.phase === "sliding") {
    const active = state.stones.find((s) => s.id === state.activeStoneId);
    const canSweep = active && active.live && active.moving && state.stamina > 0.02;
    // Bram's brushers judge weight too: they sweep a draw or guard that
    // looks light, and leave a takeout alone so it keeps its curl.
    const aiSweeps = active && active.team === "harbour" &&
      (state.shotCall === "draw" || state.shotCall === "guard") &&
      active.x > SHEET.hogNearX && Math.hypot(active.vx, active.vy) < 265;
    state.sweeping = Boolean(canSweep && (state.sweepHeld || aiSweeps));
    if (state.sweeping) state.stamina = Math.max(0, state.stamina - dt * 0.34);
    else state.stamina = Math.min(1, state.stamina + dt * 0.1);
    audio.setSweeping(state.sweeping);
    // Sub-step so fast takeouts never tunnel through a stone.
    const steps = 3;
    for (let i = 0; i < steps; i++) {
      const events = stepStones(state.stones, dt / steps, state.sweeping ? state.activeStoneId : -1);
      for (const e of events) {
        if (e.type === "hit") { state.thrownTouched = true; audio.clack(e.force); }
      }
    }
    if (!anyMoving(state.stones)) finishShot();
  }
  if (state.phase === "endBanner" && state.time >= state.bannerUntil) {
    state.banner = null;
    if (state.end >= state.endsTotal) finishMatch();
    else { state.end += 1; startEnd(); }
  }
}

const shotName = new URLSearchParams(location.search).get("shot");
restart();
if (shotName && stageShot(state, shotName)) {
  if (state.phase === "aim") refreshPreview();
}
requestAnimationFrame(frame);
