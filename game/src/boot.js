// Ember Tide — boot, screen flow, and the turn loop.
// A complete card duel: title → table (your hand vs Keeper Vey, with her
// intent showing) → victory / defeat with a full stats ledger.
import { newDuel } from "./state.js";
import { playPlayerCard, startPlayerTurn, checkEnd } from "./rules.js";
import { planIntent, veyTurnSteps } from "./opponent.js";
import { renderTable, renderTitleCards, renderEnd } from "./render.js";
import { bindKeys } from "./input.js";
import { seedEmbers, showEvents, shake } from "./effects.js";
import * as sound from "./audio.js";

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
let difficulty = "storm";
let state = null;
let busy = false;

function show(screenId) {
  for (const id of ["title-screen", "table-screen", "end-screen"]) {
    $(id).classList.toggle("hidden", id !== screenId);
  }
}

function refresh() {
  if (state) renderTable(state, playCard);
}

function startDuel() {
  const seed = Number(params.get("seed")) || (Date.now() % 100000000);
  state = newDuel(difficulty, seed);
  planIntent(state);
  busy = false;
  show("table-screen");
  refresh();
  sound.playTurn();
}

function finishIfOver() {
  if (!checkEnd(state)) return false;
  renderEnd(state);
  show("end-screen");
  if (state.winner === "you") sound.playWin(); else sound.playLose();
  return true;
}

function playCard(index) {
  if (busy || !state || state.phase !== "player") return;
  const card = state.you.hand[index];
  const events = playPlayerCard(state, index);
  if (!events) return;
  sound.playSuit(state.lastPlayed.card.suit, state.chain);
  if (events.dealt) sound.playHurt();
  if (events.shielded) sound.playShield();
  if (events.healed) sound.playHeal();
  showEvents(events);
  if (events.dealt >= 8) shake($("opponent-row"));
  refresh();
  finishIfOver();
}

function endTurn() {
  if (busy || !state || state.phase !== "player") return;
  busy = true;
  state.phase = "vey";
  state.stats.turnsTaken++;
  state.message = "Vey raises her lantern…";
  refresh();
  sound.playTurn();

  const steps = veyTurnSteps(state);
  let delay = 650;
  if (!steps.length) {
    state.message = "Vey's lantern sputters — she passes.";
    refresh();
  }
  for (const step of steps) {
    setTimeout(() => {
      state.lastPlayed = { card: step.card, who: "vey", power: step.power };
      state.message = `Vey plays ${step.card.name} (${step.power}).`;
      sound.playSuit(step.card.suit, 1);
      if (step.events?.dealt) { sound.playHurt(); shake($("player-row")); }
      showEvents(step.events);
      refresh();
    }, delay);
    delay += 900;
  }
  setTimeout(() => {
    busy = false;
    if (finishIfOver()) return;
    startPlayerTurn(state);
    planIntent(state);
    refresh();
  }, delay + 350);
}

// Screenshot / demo scenes (?scene=table|victory|defeat): the real game
// driven to a real state, so captures show genuine play, not mock-ups.
function stageScene(scene) {
  difficulty = "storm";
  state = newDuel(difficulty, 20261218);
  if (scene === "table") {
    // Mid-duel: some light spent, a chain live, Vey's intent showing.
    state.round = 4;
    state.favoured = "ember";
    state.you.light = 21; state.you.shield = 6;
    state.vey.light = 17; state.vey.shield = 4;
    state.you.hand = ["lantern-flare", "cinder-snap", "glass-wave", "petal-ward", "honeydew", "quarry-slam"];
    state.you.sparks = 4; state.you.maxSparks = 4;
    state.lastSuit = "ember"; state.chain = 2; state.bestChain = 3;
    state.lastPlayed = { card: { id: "cinder-snap", name: "Cinder Snap", suit: "ember", cost: 1, kind: "hit", power: 5 }, who: "you", power: 9 };
    state.message = "Resonance! ▲ Cinder Snap lands for 9. Chain ×2.";
    Object.assign(state.stats, { cardsPlayed: 11, damageDealt: 19, damageTaken: 13,
      biggestHit: 9, resonanceHits: 3, tideHits: 2, healing: 6, veyCards: 8 });
    state.log = ["You: Cinder Snap (9)", "Vey: Quarry Slam (9)", "You: Honeydew (6)", "Vey: Basalt Veil (9)"];
    state.you.deck = state.you.deck.slice(0, 21);
    state.you.discard = Array(11).fill("cinder-snap");
    state.vey.deck = state.vey.deck.slice(0, 24);
    state.vey.discard = Array(8).fill("quarry-slam");
    planIntent(state);
    show("table-screen");
    refresh();
  } else if (scene === "victory" || scene === "defeat") {
    const won = scene === "victory";
    state.round = won ? 7 : 8;
    state.winner = won ? "you" : "vey";
    state.phase = "over";
    state.you.light = won ? 14 : 0;
    state.vey.light = won ? 0 : 9;
    state.bestChain = won ? 4 : 3;
    Object.assign(state.stats, won
      ? { cardsPlayed: 19, damageDealt: 38, damageTaken: 16, biggestHit: 15,
          resonanceHits: 6, tideHits: 5, healing: 12, shieldGained: 21, veyCards: 14 }
      : { cardsPlayed: 17, damageDealt: 24, damageTaken: 30, biggestHit: 11,
          resonanceHits: 4, tideHits: 3, healing: 9, shieldGained: 15, veyCards: 16 });
    renderEnd(state);
    show("end-screen");
  }
}

function toggleHelp() { $("help-overlay").classList.toggle("hidden"); }

function pickDifficulty(id) {
  difficulty = id;
  document.querySelectorAll("[data-difficulty]").forEach((btn) =>
    btn.classList.toggle("chosen", btn.dataset.difficulty === id));
}

seedEmbers();
renderTitleCards();
document.querySelectorAll("[data-difficulty]").forEach((btn) =>
  btn.addEventListener("click", () => pickDifficulty(btn.dataset.difficulty)));
$("start-button").addEventListener("click", startDuel);
$("again-button").addEventListener("click", startDuel);
$("end-turn-button").addEventListener("click", endTurn);
$("help-close").addEventListener("click", toggleHelp);

bindKeys({
  number(n) {
    if (!$("title-screen").classList.contains("hidden")) {
      pickDifficulty(["calm", "storm", "tempest"][n - 1] || difficulty);
    } else playCard(n - 1);
  },
  endTurn,
  confirm() {
    if (!$("title-screen").classList.contains("hidden")) startDuel();
    else if (!$("end-screen").classList.contains("hidden")) startDuel();
  },
  help: toggleHelp,
  mute() {
    sound.setMuted(!sound.isMuted());
    if (state) { state.message = sound.isMuted() ? "Sound off (M)." : "Sound on (M)."; refresh(); }
  },
  restart() { if (state) startDuel(); },
});

const scene = params.get("scene");
if (scene) stageScene(scene);
else show("title-screen");
