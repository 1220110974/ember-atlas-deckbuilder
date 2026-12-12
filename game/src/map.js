// The atlas: a branching chart of rooms up the drowned lighthouse.
// Each run rolls a fresh chart from its seed, so the route — safe
// rests and shops, or greedy elites for relics — is a real decision.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  const next = () => {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
  return {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    shuffle: (arr) => {
      const a = [...arr];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    chance: (p) => next() < p,
  };
}

export const NODE_META = {
  battle: { glyph: "⚔", name: "Battle", blurb: "Fight for gold and a card." },
  elite: { glyph: "♜", name: "Elite", blurb: "A hard fight. Win a relic." },
  rest: { glyph: "⌂", name: "Lamp Room", blurb: "Rest to heal, or upgrade a card." },
  shop: { glyph: "⚖", name: "Tide Market", blurb: "Spend gold on cards and relics." },
  event: { glyph: "?", name: "Strange Shore", blurb: "Something washed up. Choose." },
  treasure: { glyph: "✦", name: "Sunken Cache", blurb: "Free gold and a relic." },
  boss: { glyph: "☠", name: "The Cartographer", blurb: "End the run, one way or another." },
};

const ROWS = 8;

// Rows are drawn bottom (row 0, the shore) to top (the boss). Every
// node links to one or two nodes in the row above it, and the chart
// guarantees at least one rest and one shop before the boss.
export function generateMap(rng) {
  const rows = [];
  for (let row = 0; row < ROWS; row++) {
    const width = row === ROWS - 1 ? 1 : rng.int(2, 4);
    const nodes = [];
    for (let col = 0; col < width; col++) {
      nodes.push({
        id: `${row}-${col}`,
        row,
        col,
        // Spread columns across the chart with a little wobble.
        x: width === 1 ? 0.5 : 0.14 + (0.72 * col) / (width - 1) + (rng.next() - 0.5) * 0.05,
        type: nodeTypeFor(row, rng),
        next: [],
        visited: false,
      });
    }
    rows.push(nodes);
  }
  // Guarantees that keep every chart fair.
  rows[3][0].type = "rest";
  rows[5][rows[5].length - 1].type = "shop";
  rows[ROWS - 2].forEach((n) => { if (n.type === "elite") n.type = "battle"; });
  rows[ROWS - 1][0].type = "boss";

  for (let row = 0; row < ROWS - 1; row++) {
    const above = rows[row + 1];
    for (const node of rows[row]) {
      const sorted = [...above].sort(
        (a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x),
      );
      node.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].id);
    }
    // No orphan rooms: every node above is reachable from somewhere.
    for (const target of above) {
      const linked = rows[row].some((n) => n.next.includes(target.id));
      if (!linked) {
        const nearest = [...rows[row]].sort(
          (a, b) => Math.abs(a.x - target.x) - Math.abs(b.x - target.x),
        )[0];
        nearest.next.push(target.id);
      }
    }
  }
  return rows;
}

function nodeTypeFor(row, rng) {
  if (row === 0) return "battle";
  const roll = rng.next();
  if (row >= 2 && roll < 0.14) return "elite";
  if (roll < 0.30) return "event";
  if (roll < 0.42) return "rest";
  if (roll < 0.52) return "shop";
  if (roll < 0.58) return "treasure";
  return "battle";
}

export function nodeById(rows, id) {
  for (const row of rows) {
    for (const node of row) if (node.id === id) return node;
  }
  return null;
}

// Which rooms the player may sail to right now: the shore row at the
// start, then whatever the current room links to.
export function reachableIds(rows, currentId) {
  if (!currentId) return rows[0].map((n) => n.id);
  const current = nodeById(rows, currentId);
  return current ? current.next : [];
}
