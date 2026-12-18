// Ember Tide — game state: two keepers, their decks, and the duel ledger.
import { buildDeck, SUIT_ORDER } from "./cards.js";

export const DIFFICULTIES = {
  calm:    { label: "Calm",    veyLight: 26, veySparks: 3, veyBonus: 0 },
  storm:   { label: "Storm",   veyLight: 29, veySparks: 3, veyBonus: 0 },
  tempest: { label: "Tempest", veyLight: 33, veySparks: 4, veyBonus: 1 },
};

// Small seeded RNG so a ?seed= link replays the same duel (and screenshots
// stay honest renders of the real game, just a chosen shuffle).
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeKeeper(name, light, deck) {
  return {
    name, light, maxLight: light, shield: 0,
    deck, hand: [], discard: [], sparks: 3, maxSparks: 3,
  };
}

export function newDuel(difficultyId, seed) {
  const diff = DIFFICULTIES[difficultyId] || DIFFICULTIES.storm;
  const rng = makeRng(seed);
  const state = {
    difficulty: difficultyId, diff, rng, seed,
    round: 1, phase: "player", // player | vey | over
    favoured: SUIT_ORDER[0],
    lastSuit: null, chain: 0, bestChain: 0,
    you: makeKeeper("You", 30, buildDeck(rng)),
    vey: makeKeeper("Keeper Vey", diff.veyLight, buildDeck(rng)),
    intent: null, message: "Your move — pick a card.",
    log: [], lastPlayed: null, winner: null,
    stats: {
      cardsPlayed: 0, damageDealt: 0, damageTaken: 0, healing: 0,
      shieldGained: 0, biggestHit: 0, resonanceHits: 0, tideHits: 0,
      veyCards: 0, turnsTaken: 0,
    },
  };
  drawCards(state, state.you, 5);
  drawCards(state, state.vey, 5);
  return state;
}

export function drawCards(state, keeper, count) {
  let drawn = 0;
  for (let i = 0; i < count && keeper.hand.length < 7; i++) {
    if (keeper.deck.length === 0) {
      keeper.deck = keeper.discard.splice(0);
      for (let k = keeper.deck.length - 1; k > 0; k--) {
        const j = Math.floor(state.rng() * (k + 1));
        [keeper.deck[k], keeper.deck[j]] = [keeper.deck[j], keeper.deck[k]];
      }
    }
    if (keeper.deck.length === 0) break;
    keeper.hand.push(keeper.deck.pop());
    drawn++;
  }
  return drawn;
}

export function pushLog(state, line) {
  state.log.unshift(line);
  state.log = state.log.slice(0, 4);
}

// The suit the tide favours rotates every round: ember, tide, bloom, stone…
export function favouredForRound(round) {
  return SUIT_ORDER[(round - 1) % SUIT_ORDER.length];
}
