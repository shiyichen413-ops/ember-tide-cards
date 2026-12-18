// Ember Tide — Keeper Vey: a readable rival. She telegraphs her next
// move as an intent, then plays a small hand of cards you can counter.
import { cardById, SUITS } from "./cards.js";
import { applyCard, describe, checkEnd } from "./rules.js";
import { drawCards, pushLog } from "./state.js";

// Vey scores each card in hand by the moment: finish you, save herself,
// shield against your chain, otherwise hit as hard as she can afford.
export function veyScore(state, card) {
  const bonus = state.diff.veyBonus + (state.favoured === card.suit ? 2 : 0);
  const power = card.power + bonus;
  const hurting = state.vey.light <= state.vey.maxLight * 0.4;
  switch (card.kind) {
    case "hit": case "surge": case "spark":
      return power * 2 + (power >= state.you.light + state.you.shield ? 60 : 0);
    case "shatter":
      return power * 2 + state.you.shield; // loves punching through guard
    case "drain":
      return power * 2 + (hurting ? 12 : 4);
    case "guard":
      return power + (state.chain >= 2 ? 10 : 0);
    case "mend":
      return hurting ? power * 2 : power / 2;
    case "draw":
      return 7;
    default:
      return power;
  }
}

export function veyPower(state, card) {
  return card.power + state.diff.veyBonus + (state.favoured === card.suit ? 2 : 0);
}

// The intent shown to the player: her single most dangerous affordable card.
export function planIntent(state) {
  const affordable = state.vey.hand
    .map(cardById)
    .filter((card) => card.cost <= state.diff.veySparks + 2)
    .sort((a, b) => veyScore(state, b) - veyScore(state, a));
  const card = affordable[0] || null;
  state.intent = card
    ? { card, power: veyPower(state, card), text: describe(card, veyPower(state, card)) }
    : null;
  return state.intent;
}

export function intentLine(state) {
  if (!state.intent) return "Vey watches the tide…";
  const { card, text } = state.intent;
  const suit = SUITS[card.suit];
  return `${suit.mark} ${card.name} — ${text}`;
}

// One Vey turn, as a list of steps the renderer plays back with pauses.
export function veyTurnSteps(state) {
  const steps = [];
  state.vey.shield = Math.floor(state.vey.shield / 2);
  state.vey.sparks = state.diff.veySparks + Math.min(2, Math.floor((state.round - 1) / 3));
  drawCards(state, state.vey, 2);

  let guard = 0;
  while (guard++ < 4) {
    const options = state.vey.hand
      .map((id, index) => ({ card: cardById(id), index }))
      .filter(({ card }) => card.cost <= state.vey.sparks)
      .sort((a, b) => veyScore(state, b.card) - veyScore(state, a.card));
    if (!options.length) break;
    const { card, index } = options[0];
    const power = veyPower(state, card);
    steps.push({ card, index, power });
    // Apply now so later picks see the new board; renderer replays visuals.
    state.vey.hand.splice(index, 1);
    state.vey.sparks -= card.cost;
    state.vey.discard.push(card.id);
    const events = applyCard(state, state.vey, state.you, card, power);
    steps[steps.length - 1].events = events;
    state.stats.veyCards++;
    state.stats.damageTaken += events.dealt || 0;
    pushLog(state, `Vey: ${card.name} (${power})`);
    if (checkEnd(state)) break;
  }
  if (!steps.length) pushLog(state, "Vey: passes, lantern low");
  return steps;
}
