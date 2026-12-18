// Ember Tide — the four lantern suits and the original 24-card pool.
// Every name here is invented for this game: ember, tide, bloom and stone
// are told apart by colour AND shape, never by text alone.

export const SUITS = {
  ember: { id: "ember", name: "EMBER", mark: "▲", colour: "#ff7a3c", verb: "burns" },
  tide:  { id: "tide",  name: "TIDE",  mark: "●", colour: "#39b6d8", verb: "flows" },
  bloom: { id: "bloom", name: "BLOOM", mark: "✿", colour: "#69d68a", verb: "mends" },
  stone: { id: "stone", name: "STONE", mark: "◆", colour: "#b78ae0", verb: "holds" },
};
export const SUIT_ORDER = ["ember", "tide", "bloom", "stone"];

// kind: hit (damage), guard (shield), mend (heal), draw, spark (refund),
// surge (damage + draw), drain (damage + heal), shatter (damage, ignores shield)
export const CARD_POOL = [
  { id: "cinder-snap",    name: "Cinder Snap",    suit: "ember", cost: 1, kind: "hit",     power: 5 },
  { id: "lantern-flare",  name: "Lantern Flare",  suit: "ember", cost: 2, kind: "hit",     power: 8 },
  { id: "pyre-ribbon",    name: "Pyre Ribbon",    suit: "ember", cost: 3, kind: "surge",   power: 10, draw: 1 },
  { id: "ashfall-kiss",   name: "Ashfall Kiss",   suit: "ember", cost: 2, kind: "drain",   power: 6, heal: 3 },
  { id: "kiln-heart",     name: "Kiln Heart",     suit: "ember", cost: 1, kind: "spark",   power: 3, sparks: 1 },
  { id: "second-dawn",    name: "Second Dawn",    suit: "ember", cost: 4, kind: "hit",     power: 15 },

  { id: "undertow",       name: "Undertow",       suit: "tide",  cost: 1, kind: "draw",    power: 2, draw: 2 },
  { id: "glass-wave",     name: "Glass Wave",     suit: "tide",  cost: 2, kind: "hit",     power: 7 },
  { id: "moonpool",       name: "Moonpool",       suit: "tide",  cost: 2, kind: "mend",    power: 7, draw: 1 },
  { id: "riptide-loop",   name: "Riptide Loop",   suit: "tide",  cost: 3, kind: "surge",   power: 9, draw: 2 },
  { id: "salt-mirror",    name: "Salt Mirror",    suit: "tide",  cost: 1, kind: "guard",   power: 6 },
  { id: "drowned-bell",   name: "Drowned Bell",   suit: "tide",  cost: 4, kind: "shatter", power: 13 },

  { id: "petal-ward",     name: "Petal Ward",     suit: "bloom", cost: 1, kind: "guard",   power: 7 },
  { id: "honeydew",       name: "Honeydew",       suit: "bloom", cost: 1, kind: "mend",    power: 6 },
  { id: "thorn-choir",    name: "Thorn Choir",    suit: "bloom", cost: 2, kind: "hit",     power: 7 },
  { id: "orchard-pact",   name: "Orchard Pact",   suit: "bloom", cost: 3, kind: "drain",   power: 8, heal: 5 },
  { id: "seedlight",      name: "Seedlight",      suit: "bloom", cost: 2, kind: "mend",    power: 9, draw: 1 },
  { id: "verdant-crown",  name: "Verdant Crown",  suit: "bloom", cost: 4, kind: "mend",    power: 14, draw: 2 },

  { id: "basalt-veil",    name: "Basalt Veil",    suit: "stone", cost: 1, kind: "guard",   power: 8 },
  { id: "quarry-slam",    name: "Quarry Slam",    suit: "stone", cost: 2, kind: "hit",     power: 8 },
  { id: "echo-chamber",   name: "Echo Chamber",   suit: "stone", cost: 2, kind: "guard",   power: 7, draw: 1 },
  { id: "faultline",      name: "Faultline",      suit: "stone", cost: 3, kind: "shatter", power: 11 },
  { id: "granite-promise",name: "Granite Promise",suit: "stone", cost: 3, kind: "guard",   power: 14 },
  { id: "mountain-wakes", name: "Mountain Wakes", suit: "stone", cost: 5, kind: "hit",     power: 18 },
];

export function cardById(id) {
  return CARD_POOL.find((card) => card.id === id);
}

// Plain-words rules text with the live (bonus-adjusted) number baked in.
export function cardText(card, power) {
  const p = `<b>${power}</b>`;
  switch (card.kind) {
    case "hit":     return `Deal ${p} damage`;
    case "guard":   return card.draw ? `Gain ${p} shield, draw ${card.draw}` : `Gain ${p} shield`;
    case "mend":    return card.draw ? `Mend ${p} light, draw ${card.draw}` : `Mend ${p} light`;
    case "draw":    return `Draw ${card.draw} cards`;
    case "spark":   return `Deal ${p}, gain 1 spark`;
    case "surge":   return `Deal ${p} damage, draw ${card.draw}`;
    case "drain":   return `Deal ${p} damage, mend ${card.heal}`;
    case "shatter": return `Deal ${p}, ignores shield`;
    default:        return "";
  }
}

// A fair deck: two copies of the cheap cards, one of each heavy hitter.
export function buildDeck(rng) {
  const deck = [];
  for (const card of CARD_POOL) {
    deck.push(card.id);
    if (card.cost <= 2) deck.push(card.id);
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
