// Ember Tide — rendering: cards, fighters, tide meter, ledger, end stats.
import { SUITS, SUIT_ORDER, cardById, cardText } from "./cards.js";
import { livePower, duelGrade } from "./rules.js";
import { intentLine } from "./opponent.js";

const $ = (id) => document.getElementById(id);

export function cardElement(card, opts = {}) {
  const suit = SUITS[card.suit];
  const power = opts.power ?? card.power;
  const el = document.createElement(opts.button ? "button" : "div");
  el.className = `card suit-${card.suit}${opts.mini ? " mini" : ""}`
    + (opts.favoured ? " favoured" : "") + (opts.resonant ? " resonant" : "")
    + (opts.played ? " played" : "") + (opts.dealt ? " dealt" : "");
  if (opts.dealt) el.style.animationDelay = `${opts.dealt * 70}ms`;
  el.innerHTML = `
    <span class="cost" title="Spark cost">${card.cost}</span>
    ${opts.keyHint ? `<span class="key-hint">${opts.keyHint}</span>` : ""}
    <div class="suit-mark">${suit.mark}</div>
    <div class="card-name">${card.name}</div>
    <div class="card-suit">${suit.name} · ${suit.verb.toUpperCase()}</div>
    <div class="card-text">${cardText(card, power)}</div>`;
  if (opts.button) {
    el.type = "button";
    el.disabled = !!opts.disabled;
    el.title = opts.disabled ? "Not enough sparks" : `Play ${card.name} (key ${opts.keyHint})`;
  }
  return el;
}

function renderFighter(prefix, keeper) {
  const pct = Math.max(0, Math.round((keeper.light / keeper.maxLight) * 100));
  $(`${prefix}-light-fill`).style.width = `${pct}%`;
  $(`${prefix}-light-text`).textContent = `✦ ${keeper.light} / ${keeper.maxLight} light`;
  $(`${prefix}-meta`).innerHTML =
    `<span>◆ shield ${keeper.shield}</span><span>hand ${keeper.hand.length}</span>`
    + `<span>deck ${keeper.deck.length}</span>`;
}

export function renderTable(state, onPlay) {
  const fav = SUITS[state.favoured];
  $("favoured-label").innerHTML =
    `tide favours <b style="color:${fav.colour}">${fav.mark} ${fav.name} +2</b>`;
  $("round-banner").firstChild.textContent = `Round ${state.round} · `;
  $("score-strip").innerHTML =
    `<span>✦ You ${state.you.light}</span><span>✦ Vey ${state.vey.light}</span>`
    + `<span>chain ×${Math.max(state.chain, 0)}</span><span>${state.diff.label}</span>`;

  renderFighter("vey", state.vey);
  renderFighter("you", state.you);

  $("intent-body").innerHTML = state.intent
    ? `${intentLine(state)}<small>Guard up, or strike first — she plays after you.</small>`
    : "Vey watches the tide…";
  $("vey-hand").innerHTML = state.vey.hand
    .map(() => `<div class="card-back">◆</div>`).join("");

  $("tide-suit").innerHTML =
    `<span style="color:${fav.colour}">${fav.mark}</span><b>${fav.name} +2</b>`;
  $("tide-pips").innerHTML = SUIT_ORDER.map((id) =>
    `<i style="background:${id === state.favoured ? SUITS[id].colour : "transparent"}"
        title="${SUITS[id].name}"></i>`).join("");

  const zone = $("played-zone");
  zone.innerHTML = "";
  if (state.lastPlayed) {
    zone.appendChild(cardElement(state.lastPlayed.card,
      { mini: true, played: true, power: state.lastPlayed.power }));
  } else {
    zone.innerHTML = `<div style="color:var(--ink-dim);font-weight:800">— the table is set —</div>`;
  }
  $("message-line").textContent = state.message;
  $("chain-line").textContent = state.chain >= 2
    ? `🔥 Resonance chain ×${state.chain} — keep the ${SUITS[state.lastSuit].name} suit going for +2!`
    : state.lastSuit
      ? `Last suit ${SUITS[state.lastSuit].mark} ${SUITS[state.lastSuit].name} — match it for Resonance +2`
      : "Match your previous suit for Resonance +2";

  const s = state.stats;
  $("ledger-rows").innerHTML = [
    ["Cards played", s.cardsPlayed], ["Damage dealt", s.damageDealt],
    ["Damage taken", s.damageTaken], ["Biggest hit", s.biggestHit],
    ["Best chain", `×${state.bestChain}`], ["Resonance hits", s.resonanceHits],
    ["Tide-lit cards", s.tideHits], ["Light mended", s.healing],
  ].map(([k, v]) => `<span>${k}</span><b>${v}</b>`).join("");
  $("log-lines").innerHTML = state.log.map((line) => `<div>${line}</div>`).join("");

  $("spark-pips").innerHTML = Array.from({ length: state.you.maxSparks }, (_, i) =>
    `<span class="${i < state.you.sparks ? "" : "spent"}">✦</span>`).join("")
    + `<div style="font-size:13px;letter-spacing:0">${state.you.sparks} / ${state.you.maxSparks}</div>`;
  $("end-turn-button").disabled = state.phase !== "player";

  const hand = $("hand");
  hand.innerHTML = "";
  state.you.hand.forEach((id, index) => {
    const card = cardById(id);
    const el = cardElement(card, {
      button: true, keyHint: index + 1, dealt: index + 1,
      power: livePower(state, card),
      favoured: state.favoured === card.suit,
      resonant: state.lastSuit === card.suit,
      disabled: state.phase !== "player" || card.cost > state.you.sparks,
    });
    el.addEventListener("click", () => onPlay(index));
    hand.appendChild(el);
  });
  $("deck-pile").innerHTML = `<div><b>${state.you.deck.length}</b>DECK</div>`;
  $("deck-pile").className = "pile";
  $("discard-pile").innerHTML = `<div><b>${state.you.discard.length}</b>SPENT</div>`;
  $("discard-pile").className = "pile";
}

export function renderTitleCards() {
  const showcase = ["lantern-flare", "riptide-loop", "verdant-crown", "mountain-wakes"];
  const box = $("title-cards");
  box.innerHTML = "";
  showcase.forEach((id, i) => {
    const el = cardElement(cardById(id), { mini: true });
    el.style.setProperty("--tilt", `${(i - 1.5) * 4}deg`);
    box.appendChild(el);
  });
}

export function renderEnd(state) {
  const won = state.winner === "you";
  const s = state.stats;
  const { grade, title } = duelGrade(state);
  $("end-eyebrow").textContent = won ? "VEY'S LANTERN GOES DARK" : "YOUR LANTERN GOES DARK";
  const heading = $("end-title");
  heading.textContent = won ? "Victory!" : "Defeat";
  heading.className = won ? "" : "defeat";
  $("end-subtitle").textContent = won
    ? `Your light outshines Keeper Vey in ${state.round} rounds on ${state.diff.label}.`
    : `Keeper Vey keeps the west light tonight — ${state.round} rounds on ${state.diff.label}. Rematch?`;
  $("end-grade").textContent = `Grade ${grade} · ${title}`;
  const tiles = [
    [state.round, "ROUNDS"], [s.cardsPlayed, "CARDS PLAYED"],
    [s.damageDealt, "DAMAGE DEALT"], [s.biggestHit, "BIGGEST HIT"],
    [`×${state.bestChain}`, "BEST CHAIN"], [s.resonanceHits, "RESONANCE HITS"],
    [s.tideHits, "TIDE-LIT CARDS"], [`${state.you.light} ✦`, "LIGHT REMAINING"],
  ];
  $("end-stats").innerHTML = tiles
    .map(([v, k]) => `<div class="stat-tile"><b>${v}</b><span>${k}</span></div>`).join("");
  const notes = [];
  if (s.healing) notes.push(`✿ mended ${s.healing} light`);
  if (s.shieldGained) notes.push(`◆ raised ${s.shieldGained} shield`);
  notes.push(`Vey played ${s.veyCards} cards`);
  notes.push(`took ${s.damageTaken} damage`);
  $("end-highlights").innerHTML = notes.map((n) => `<span>${n}</span>`).join("");
}
