// Bestiary of the drowned lighthouse. Every enemy telegraphs its next
// move as an intent, and its pattern is a fixed cycle the player can
// learn — planning around the intent is the heart of the game.
//
// Intent kinds: attack (dmg x hits), defend (block), buff (strength),
// debuff (weak/mark on the player), burn (adds Burn to the player),
// summon (calls a minion), charge (a heavy hit next turn).

export const ENEMIES = {
  gull: {
    name: "Grave Gull", kind: "gull", hp: [16, 20], tier: 1,
    blurb: "It nests in the bell tower and steals bright things.",
    pattern: [
      { kind: "attack", dmg: 5, label: "Peck" },
      { kind: "attack", dmg: 3, hits: 2, label: "Flurry" },
      { kind: "debuff", weak: 1, label: "Shriek" },
    ],
  },
  crab: {
    name: "Ledger Crab", kind: "crab", hp: [24, 30], tier: 1,
    blurb: "It counts every coin the tide has ever taken.",
    pattern: [
      { kind: "defend", block: 8, label: "Shell Up" },
      { kind: "attack", dmg: 7, label: "Claw Snap" },
      { kind: "attack", dmg: 9, label: "Crush" },
    ],
  },
  jelly: {
    name: "Lantern Jelly", kind: "jelly", hp: [18, 24], tier: 1,
    blurb: "A drifting light that is not a way home.",
    pattern: [
      { kind: "burn", burn: 2, label: "Sting" },
      { kind: "attack", dmg: 6, label: "Pulse" },
      { kind: "buff", strength: 2, label: "Glow Brighter" },
    ],
  },
  moth: {
    name: "Archive Moth", kind: "moth", hp: [20, 26], tier: 2,
    blurb: "It eats the maps first, so you cannot leave.",
    pattern: [
      { kind: "debuff", weak: 1, mark: 1, label: "Dust Wings" },
      { kind: "attack", dmg: 4, hits: 2, label: "Paper Cuts" },
      { kind: "attack", dmg: 10, label: "Devour" },
    ],
  },
  eel: {
    name: "Copper Eel", kind: "eel", hp: [26, 34], tier: 2,
    blurb: "It lives in the lightning rod and pays no rent.",
    pattern: [
      { kind: "attack", dmg: 8, label: "Arc Bite" },
      { kind: "charge", label: "Coiling…" },
      { kind: "attack", dmg: 16, label: "Discharge" },
    ],
  },
  keeper: {
    name: "Drowned Keeper", kind: "keeper", hp: [34, 42], tier: 2,
    blurb: "He still winds the lamp, every night, underwater.",
    pattern: [
      { kind: "attack", dmg: 9, label: "Lamp Swing" },
      { kind: "defend", block: 10, label: "Raise the Light" },
      { kind: "burn", burn: 3, label: "Spill the Oil" },
      { kind: "attack", dmg: 6, hits: 2, label: "Two Tolls" },
    ],
  },
  statue: {
    name: "Tide Statue", kind: "statue", hp: [44, 54], tier: 3, elite: true,
    blurb: "The harbour god, barnacled and taking notes.",
    pattern: [
      { kind: "defend", block: 14, label: "Stone Skin" },
      { kind: "attack", dmg: 12, label: "Harbour Slam" },
      { kind: "buff", strength: 3, label: "The Tide Rises" },
      { kind: "attack", dmg: 7, hits: 2, label: "Twin Waves" },
    ],
  },
  wisp: {
    name: "False Light", kind: "wisp", hp: [14, 18], tier: 2,
    blurb: "Sailors follow it. That is the whole trick.",
    pattern: [
      { kind: "attack", dmg: 6, label: "Lure" },
      { kind: "summon", summon: "gull", label: "Call the Wreckers" },
      { kind: "attack", dmg: 5, hits: 2, label: "Flicker" },
    ],
  },
  cartographer: {
    name: "The Drowned Cartographer", kind: "boss", hp: [118, 118], tier: 4, boss: true,
    blurb: "She charted this place, then became part of the chart.",
    pattern: [
      { kind: "attack", dmg: 11, label: "Redraw the Coast" },
      { kind: "debuff", weak: 1, mark: 2, label: "Ink Your Name" },
      { kind: "summon", summon: "jelly", label: "Release the Lanterns" },
      { kind: "defend", block: 16, label: "Fold the Map" },
      { kind: "attack", dmg: 7, hits: 3, label: "Three Soundings" },
      { kind: "buff", strength: 2, label: "The Deep Breathes" },
    ],
  },
};

export function intentText(intent, strength = 0) {
  if (!intent) return "";
  switch (intent.kind) {
    case "attack": {
      const dmg = intent.dmg + strength;
      return intent.hits > 1
        ? `Hits ${dmg}×${intent.hits} · ${intent.label}`
        : `Hits ${dmg} · ${intent.label}`;
    }
    case "defend": return `⬢ Block ${intent.block} · ${intent.label}`;
    case "buff": return `▲ +${intent.strength} Strength · ${intent.label}`;
    case "debuff": return `▼ ${intent.label}`;
    case "burn": return `♨ ${intent.burn} Burn · ${intent.label}`;
    case "summon": return `✦ ${intent.label}`;
    case "charge": return `◐ ${intent.label}`;
    default: return intent.label;
  }
}

export function intentDanger(intent, strength = 0) {
  if (!intent || intent.kind !== "attack") return 0;
  return (intent.dmg + strength) * (intent.hits || 1);
}

// Encounter tables by map row depth, so early rooms teach and late
// rooms test the deck the player actually built.
export function encounterFor(row, nodeType, rng) {
  if (nodeType === "boss") return ["cartographer"];
  if (nodeType === "elite") return [rng.pick(["statue", "keeper", "eel"])];
  if (row <= 1) return [rng.pick(["gull", "crab", "jelly"])];
  if (row <= 3) {
    return rng.pick([
      ["gull", "gull"], ["crab", "jelly"], ["moth"],
      ["eel"], ["jelly", "jelly"], ["wisp"],
    ]);
  }
  return rng.pick([
    ["keeper", "jelly"], ["moth", "gull"], ["eel", "crab"],
    ["wisp", "moth"], ["keeper"], ["statue"],
  ]);
}
