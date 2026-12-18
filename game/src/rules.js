// Ember Tide — the rules engine: resonance chains, tide favour, damage.
import { cardById, SUITS } from "./cards.js";
import { drawCards, pushLog, favouredForRound } from "./state.js";

export const RESONANCE_BONUS = 2;
export const TIDE_BONUS = 2;

// What a card is worth right now for the player: base + resonance + tide.
export function livePower(state, card) {
  let power = card.power;
  if (state.lastSuit === card.suit) power += RESONANCE_BONUS;
  if (state.favoured === card.suit) power += TIDE_BONUS;
  return power;
}

export function canPlay(state, index) {
  if (state.phase !== "player") return false;
  const card = cardById(state.you.hand[index]);
  return !!card && card.cost <= state.you.sparks;
}

// Applies one card from `actor` onto `foe`. Returns an event list the
// renderer turns into floating numbers, shakes and sounds.
export function applyCard(state, actor, foe, card, power) {
  const events = [];
  const hurt = (amount, ignoresShield) => {
    let left = amount;
    if (!ignoresShield && foe.shield > 0) {
      const soaked = Math.min(foe.shield, left);
      foe.shield -= soaked; left -= soaked;
      if (soaked) events.push({ type: "soak", who: foe.name, amount: soaked });
    }
    foe.light = Math.max(0, foe.light - left);
    events.push({ type: "damage", who: foe.name, amount: left });
    return left;
  };
  const mend = (amount) => {
    const healed = Math.min(actor.maxLight - actor.light, amount);
    actor.light += healed;
    events.push({ type: "heal", who: actor.name, amount: healed });
    return healed;
  };

  switch (card.kind) {
    case "hit": case "surge": case "spark":
      events.dealt = hurt(power, false); break;
    case "shatter":
      events.dealt = hurt(power, true); break;
    case "drain":
      events.dealt = hurt(power, false); events.healed = mend(card.heal); break;
    case "guard":
      actor.shield += power;
      events.push({ type: "shield", who: actor.name, amount: power });
      events.shielded = power; break;
    case "mend":
      events.healed = mend(power); break;
    case "draw":
      break;
  }
  if (card.draw) events.drew = drawCards(state, actor, card.draw);
  if (card.sparks) actor.sparks = Math.min(actor.maxSparks + 2, actor.sparks + card.sparks);
  return events;
}

export function playPlayerCard(state, index) {
  if (!canPlay(state, index)) return null;
  const card = cardById(state.you.hand[index]);
  const resonant = state.lastSuit === card.suit;
  const tideLit = state.favoured === card.suit;
  const power = livePower(state, card);

  state.you.hand.splice(index, 1);
  state.you.sparks -= card.cost;
  state.you.discard.push(card.id);
  state.chain = resonant ? state.chain + 1 : 1;
  state.bestChain = Math.max(state.bestChain, state.chain);
  state.lastSuit = card.suit;
  state.lastPlayed = { card, who: "you", power };

  const events = applyCard(state, state.you, state.vey, card, power);
  const s = state.stats;
  s.cardsPlayed++;
  s.damageDealt += events.dealt || 0;
  s.healing += events.healed || 0;
  s.shieldGained += events.shielded || 0;
  s.biggestHit = Math.max(s.biggestHit, events.dealt || 0);
  if (resonant) s.resonanceHits++;
  if (tideLit) s.tideHits++;

  const suit = SUITS[card.suit];
  state.message = resonant
    ? `Resonance! ${suit.mark} ${card.name} lands for ${power}. Chain ×${state.chain}.`
    : `${suit.mark} ${card.name} — ${describe(card, power)}.`;
  pushLog(state, `You: ${card.name} (${power})`);
  checkEnd(state);
  return events;
}

export function describe(card, power) {
  switch (card.kind) {
    case "guard": return `+${power} shield`;
    case "mend": return `mend ${power} light`;
    case "draw": return `draw ${card.draw} cards`;
    case "shatter": return `${power} damage through shield`;
    case "drain": return `${power} damage, mend ${card.heal}`;
    default: return `${power} damage`;
  }
}

export function startPlayerTurn(state) {
  state.round++;
  state.favoured = favouredForRound(state.round);
  state.phase = "player";
  state.lastSuit = null;
  state.chain = 0;
  state.you.shield = Math.floor(state.you.shield / 2);
  state.you.maxSparks = Math.min(5, 3 + Math.floor((state.round - 1) / 3));
  state.you.sparks = state.you.maxSparks;
  drawCards(state, state.you, 2);
  state.message = `Round ${state.round} — the tide favours ${SUITS[state.favoured].mark} ${SUITS[state.favoured].name}. Your move.`;
}

export function checkEnd(state) {
  if (state.vey.light <= 0) { state.phase = "over"; state.winner = "you"; }
  else if (state.you.light <= 0) { state.phase = "over"; state.winner = "vey"; }
  return state.phase === "over";
}

// Letter grade for the victory / defeat screen, from how the duel went.
export function duelGrade(state) {
  const s = state.stats;
  const score = (state.winner === "you" ? 50 : 0)
    + state.you.light + s.biggestHit + state.bestChain * 4
    + s.resonanceHits * 2 - state.round;
  if (score >= 95) return { grade: "S", title: "Lantern Legend" };
  if (score >= 78) return { grade: "A", title: "Tide Master" };
  if (score >= 62) return { grade: "B", title: "Bright Keeper" };
  if (score >= 45) return { grade: "C", title: "Steady Flame" };
  return { grade: "D", title: "Flickering Wick" };
}
