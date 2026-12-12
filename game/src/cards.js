// Card catalogue for Ember Atlas.
//
// Four suits carry the deckbuilding plans:
//   Ember  — stack Burn, then cash it in with Kindle cards.
//   Ink    — Mark enemies (they take +50% damage) and draw into answers.
//   Tide   — cheap Flow cards that refund energy and cycle the hand.
//   Ward   — build Block, then spend it as damage with Aegis cards.
// A card is plain data; state.js interprets the effect fields, so a new
// card is one row here and never a new branch in the combat engine.

export const SUITS = {
  ember: { name: "Ember", glyph: "♨", color: "#ff8a4c", deep: "#7a2d12" },
  ink: { name: "Ink", glyph: "✒", color: "#b18cff", deep: "#3d2566" },
  tide: { name: "Tide", glyph: "≈", color: "#4cc9e8", deep: "#124a5e" },
  ward: { name: "Ward", glyph: "⬢", color: "#ffd166", deep: "#6b4d0e" },
  plain: { name: "Chart", glyph: "✦", color: "#e8e0c8", deep: "#5c543c" },
};

export const CARDS = {
  // ---- starter deck -------------------------------------------------------
  strike: {
    name: "Lantern Strike", suit: "ember", type: "attack", cost: 1, rarity: "starter",
    target: "enemy", dmg: 6, art: "lantern",
    text: "Deal 6 damage.",
    up: { dmg: 9, text: "Deal 9 damage." },
  },
  guard: {
    name: "Oilskin Guard", suit: "ward", type: "skill", cost: 1, rarity: "starter",
    target: "self", block: 5, art: "shield",
    text: "Gain 5 Block.",
    up: { block: 8, text: "Gain 8 Block." },
  },
  chart: {
    name: "Quick Chart", suit: "ink", type: "skill", cost: 0, rarity: "starter",
    target: "self", draw: 1, art: "map",
    text: "Draw 1 card.",
    up: { draw: 2, text: "Draw 2 cards." },
  },
  spark: {
    name: "Cinder Spark", suit: "ember", type: "attack", cost: 0, rarity: "starter",
    target: "enemy", dmg: 3, burn: 2, art: "spark",
    text: "Deal 3 damage. Apply 2 Burn.",
    up: { dmg: 4, burn: 3, text: "Deal 4 damage. Apply 3 Burn." },
  },

  // ---- ember: burn and kindle ---------------------------------------------
  kindle: {
    name: "Kindle the Deep", suit: "ember", type: "attack", cost: 1, rarity: "common",
    target: "enemy", dmg: 4, kindle: 2, art: "flame",
    text: "Deal 4 damage, plus 2 for each Burn on the target.",
    up: { dmg: 6, kindle: 3, text: "Deal 6 damage, plus 3 for each Burn on the target." },
  },
  wildfire: {
    name: "Wildfire Chart", suit: "ember", type: "skill", cost: 1, rarity: "common",
    target: "all", burn: 3, art: "wildfire",
    text: "Apply 3 Burn to ALL enemies.",
    up: { burn: 4, text: "Apply 4 Burn to ALL enemies." },
  },
  bellows: {
    name: "Bellows Breath", suit: "ember", type: "power", cost: 1, rarity: "uncommon",
    target: "self", power: "bellows", art: "bellows",
    text: "Power: at the start of your turn, apply 1 Burn to ALL enemies.",
    up: { powerAmt: 2, text: "Power: at the start of your turn, apply 2 Burn to ALL enemies." },
  },
  immolate: {
    name: "Immolate", suit: "ember", type: "attack", cost: 2, rarity: "rare",
    target: "all", dmg: 10, burn: 4, exhaust: true, art: "immolate",
    text: "Deal 10 damage and apply 4 Burn to ALL enemies. Exhaust.",
    up: { dmg: 14, burn: 5, text: "Deal 14 damage and apply 5 Burn to ALL enemies. Exhaust." },
  },
  emberheart: {
    name: "Ember Heart", suit: "ember", type: "power", cost: 2, rarity: "rare",
    target: "self", power: "emberheart", art: "heart",
    text: "Power: whenever Burn damages an enemy, gain 1 Block.",
    up: { cost: 1, text: "Power: whenever Burn damages an enemy, gain 1 Block." },
  },

  // ---- ink: mark, weaken, draw --------------------------------------------
  mark: {
    name: "Ink the Weak Point", suit: "ink", type: "skill", cost: 1, rarity: "common",
    target: "enemy", mark: 2, art: "quill",
    text: "Apply 2 Mark. Marked enemies take 50% more damage.",
    up: { mark: 3, text: "Apply 3 Mark. Marked enemies take 50% more damage." },
  },
  blot: {
    name: "Blot Out", suit: "ink", type: "attack", cost: 1, rarity: "common",
    target: "enemy", dmg: 5, weak: 1, art: "blot",
    text: "Deal 5 damage. Apply 1 Weak (attacks deal 25% less).",
    up: { dmg: 7, weak: 2, text: "Deal 7 damage. Apply 2 Weak." },
  },
  marginalia: {
    name: "Marginalia", suit: "ink", type: "skill", cost: 1, rarity: "uncommon",
    target: "self", draw: 2, discardRandom: 1, art: "notes",
    text: "Draw 2 cards. Discard 1 at random.",
    up: { draw: 3, text: "Draw 3 cards. Discard 1 at random." },
  },
  footnote: {
    name: "Killing Footnote", suit: "ink", type: "attack", cost: 2, rarity: "uncommon",
    target: "enemy", dmg: 8, drawIfMarked: 2, art: "dagger",
    text: "Deal 8 damage. If the target is Marked, draw 2 cards.",
    up: { dmg: 11, text: "Deal 11 damage. If the target is Marked, draw 2 cards." },
  },
  palimpsest: {
    name: "Palimpsest", suit: "ink", type: "power", cost: 1, rarity: "rare",
    target: "self", power: "palimpsest", art: "scroll",
    text: "Power: the first card you play each turn is copied into your hand.",
    up: { cost: 0, text: "Power: the first card you play each turn is copied into your hand." },
  },

  // ---- tide: flow, energy, cycling -----------------------------------------
  undertow: {
    name: "Undertow", suit: "tide", type: "attack", cost: 1, rarity: "common",
    target: "enemy", dmg: 4, draw: 1, art: "wave",
    text: "Deal 4 damage. Draw 1 card.",
    up: { dmg: 6, text: "Deal 6 damage. Draw 1 card." },
  },
  surge: {
    name: "Surge", suit: "tide", type: "skill", cost: 0, rarity: "common",
    target: "self", energy: 1, exhaust: true, art: "surge",
    text: "Gain 1 Energy. Exhaust.",
    up: { energy: 2, text: "Gain 2 Energy. Exhaust." },
  },
  riptide: {
    name: "Riptide Flurry", suit: "tide", type: "attack", cost: 1, rarity: "uncommon",
    target: "enemy", dmg: 3, hits: 3, art: "riptide",
    text: "Deal 3 damage 3 times.",
    up: { dmg: 4, text: "Deal 4 damage 3 times." },
  },
  moonpool: {
    name: "Moonpool", suit: "tide", type: "skill", cost: 1, rarity: "uncommon",
    target: "self", draw: 2, energyIfFlow: 1, art: "moon",
    text: "Draw 2 cards. If you played a Tide card this turn, gain 1 Energy.",
    up: { draw: 3, text: "Draw 3 cards. If you played a Tide card this turn, gain 1 Energy." },
  },
  leviathan: {
    name: "Leviathan's Ledger", suit: "tide", type: "attack", cost: 3, rarity: "rare",
    target: "all", dmg: 7, hits: 2, art: "leviathan",
    text: "Deal 7 damage to ALL enemies twice.",
    up: { dmg: 9, text: "Deal 9 damage to ALL enemies twice." },
  },

  // ---- ward: block that hits back -------------------------------------------
  bulwark: {
    name: "Harbour Bulwark", suit: "ward", type: "skill", cost: 2, rarity: "common",
    target: "self", block: 11, art: "bulwark",
    text: "Gain 11 Block.",
    up: { block: 15, text: "Gain 15 Block." },
  },
  aegis: {
    name: "Aegis Slam", suit: "ward", type: "attack", cost: 1, rarity: "uncommon",
    target: "enemy", dmgFromBlock: 1, art: "aegis",
    text: "Deal damage equal to your Block.",
    up: { cost: 0, text: "Deal damage equal to your Block." },
  },
  lighthouse: {
    name: "Lighthouse Stance", suit: "ward", type: "power", cost: 2, rarity: "uncommon",
    target: "self", power: "lighthouse", art: "lighthouse",
    text: "Power: your Block no longer expires at end of turn.",
    up: { cost: 1, text: "Power: your Block no longer expires at end of turn." },
  },
  mirrorreef: {
    name: "Mirror Reef", suit: "ward", type: "skill", cost: 1, rarity: "rare",
    target: "self", block: 6, thorns: 4, art: "reef",
    text: "Gain 6 Block and 4 Thorns this combat.",
    up: { block: 9, thorns: 6, text: "Gain 9 Block and 6 Thorns this combat." },
  },
  secondwind: {
    name: "Second Wind", suit: "ward", type: "skill", cost: 1, rarity: "common",
    target: "self", heal: 4, exhaust: true, art: "wind",
    text: "Heal 4 HP. Exhaust.",
    up: { heal: 7, text: "Heal 7 HP. Exhaust." },
  },

  // ---- plain strength ---------------------------------------------------------
  whetstone: {
    name: "Whetstone Ritual", suit: "plain", type: "power", cost: 1, rarity: "uncommon",
    target: "self", strength: 2, art: "whetstone",
    text: "Gain 2 Strength. Attacks deal +2 damage.",
    up: { strength: 3, text: "Gain 3 Strength. Attacks deal +3 damage." },
  },
  grandchart: {
    name: "The Grand Chart", suit: "plain", type: "skill", cost: 2, rarity: "rare",
    target: "self", draw: 3, energy: 1, art: "grandchart",
    text: "Draw 3 cards. Gain 1 Energy.",
    up: { cost: 1, text: "Draw 3 cards. Gain 1 Energy." },
  },
};

export const STARTER_DECK = [
  "strike", "strike", "strike", "strike",
  "guard", "guard", "guard",
  "spark", "spark", "chart",
];

export const REWARD_POOL = Object.keys(CARDS).filter(
  (id) => CARDS[id].rarity !== "starter",
);

// One concrete card in a deck / hand / pile. `uid` keeps copies distinct
// so the renderer can animate the exact card that was played.
let nextUid = 1;
export function makeCard(id, upgraded = false) {
  const base = CARDS[id];
  if (!base) throw new Error(`unknown card ${id}`);
  const card = { uid: nextUid++, id, upgraded, ...base };
  delete card.up;
  if (upgraded && base.up) Object.assign(card, base.up);
  if (upgraded) card.name = `${base.name}+`;
  return card;
}

export function cardCostLabel(card) {
  return String(card.cost);
}

export function rarityWeight(rarity, floor) {
  if (rarity === "rare") return 4 + floor;
  if (rarity === "uncommon") return 14;
  return 30;
}
