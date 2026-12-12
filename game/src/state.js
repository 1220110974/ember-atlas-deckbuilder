// Run and combat rules for Ember Atlas. This module owns every number
// that matters — energy, Block, Burn, Mark, intents — and knows nothing
// about the DOM. render.js draws the state; main.js feeds it clicks.

import { CARDS, REWARD_POOL, STARTER_DECK, makeCard, rarityWeight } from "./cards.js";
import { ENEMIES, encounterFor } from "./enemies.js";
import { generateMap, makeRng, nodeById, reachableIds } from "./map.js";

export const RELICS = {
  brasskey: { name: "Brass Key", glyph: "◆", text: "Start each combat with 6 Block." },
  oilflask: { name: "Oil Flask", glyph: "♨", text: "Your first attack each combat applies 3 Burn." },
  tidepearl: { name: "Tide Pearl", glyph: "●", text: "Draw 1 extra card on turn 1." },
  inkpot: { name: "Bottomless Inkpot", glyph: "✎", text: "Start each combat with 1 Mark on all enemies." },
  stormglass: { name: "Storm Glass", glyph: "◐", text: "Gain 1 Energy on turn 1." },
  barnacle: { name: "Barnacle Charm", glyph: "⬢", text: "Heal 2 HP after each combat." },
  goldcompass: { name: "Gold Compass", glyph: "✦", text: "Enemies drop 50% more gold." },
  embercore: { name: "Ember Core", glyph: "♥", text: "Burn deals +1 damage." },
};

let enemyUid = 1;

export function newRun(seed) {
  const rng = makeRng(seed);
  return {
    seed,
    rng,
    screen: "title", // title | map | combat | reward | shop | rest | event | end
    hp: 72,
    maxHp: 72,
    gold: 99,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: ["brasskey"],
    map: generateMap(rng),
    currentNodeId: null,
    floor: 0,
    combat: null,
    reward: null,
    shop: null,
    event: null,
    log: ["The tide left a chart on the shore. It is still wet."],
    stats: { kills: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0 },
    won: false,
  };
}

export function say(run, line) {
  run.log.unshift(line);
  run.log = run.log.slice(0, 6);
}

// ---- entering rooms -------------------------------------------------------

export function enterNode(run, nodeId) {
  const node = nodeById(run.map, nodeId);
  if (!node || !reachableIds(run.map, run.currentNodeId).includes(nodeId)) return false;
  node.visited = true;
  run.currentNodeId = nodeId;
  run.floor = node.row + 1;
  if (node.type === "battle" || node.type === "elite" || node.type === "boss") {
    startCombat(run, node);
  } else if (node.type === "shop") {
    run.shop = makeShop(run);
    run.screen = "shop";
    say(run, "The Tide Market: everything the sea gave back, priced.");
  } else if (node.type === "rest") {
    run.screen = "rest";
    say(run, "A lamp room. The flame is small and entirely yours.");
  } else if (node.type === "treasure") {
    const gold = run.rng.int(35, 60);
    run.gold += gold;
    run.stats.goldEarned += gold;
    const relic = grantRelic(run);
    run.reward = { gold, relic, cards: [], fromTreasure: true };
    run.screen = "reward";
    say(run, `A sunken cache: ${gold} gold${relic ? ` and the ${RELICS[relic].name}` : ""}.`);
  } else {
    run.event = makeEvent(run);
    run.screen = "event";
  }
  return true;
}

function grantRelic(run) {
  const pool = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
  if (!pool.length) return null;
  const relic = run.rng.pick(pool);
  run.relics.push(relic);
  return relic;
}

function makeShop(run) {
  const cards = drawRewardCards(run, 3).map((card) => ({
    card,
    price: card.rarity === "rare" ? 145 : card.rarity === "uncommon" ? 95 : 55,
    sold: false,
  }));
  const relicPool = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
  return {
    cards,
    relic: relicPool.length ? { id: run.rng.pick(relicPool), price: 160, sold: false } : null,
    removePrice: 75,
    removed: false,
  };
}

const EVENTS = [
  {
    id: "shrine",
    title: "The Salt Shrine",
    body: "A shrine of white salt. Something glitters inside, and the tide is coming in.",
    choices: [
      { label: "Reach in (−8 HP, gain a relic)", apply(run) { hurt(run, 8); const r = grantRelic(run); return r ? `You take the ${RELICS[r].name}.` : "Only salt."; } },
      { label: "Leave an offering (−30 gold, heal 14)", apply(run) { run.gold = Math.max(0, run.gold - 30); heal(run, 14); return "The salt turns sweet on the air."; } },
      { label: "Walk away", apply() { return "The tide takes the shrine instead."; } },
    ],
  },
  {
    id: "wreck",
    title: "A Wrecked Chart-Room",
    body: "Charts everywhere, most of them ruined. One page is still legible, if you are quick.",
    choices: [
      { label: "Study the page (gain a random card)", apply(run) { const c = drawRewardCards(run, 1)[0]; run.deck.push(c); return `You memorise ${c.name}.`; } },
      { label: "Strip the brass (gain 55 gold)", apply(run) { run.gold += 55; run.stats.goldEarned += 55; return "Brass sells anywhere."; } },
      { label: "Burn it for warmth (heal 10)", apply(run) { heal(run, 10); return "Warm, briefly. The maps curl like leaves."; } },
    ],
  },
  {
    id: "mirror",
    title: "The Still Pool",
    body: "The pool shows you, older, holding a deck you do not recognise. It offers a trade.",
    choices: [
      { label: "Trade a memory (remove a random card, upgrade 2)", apply(run) {
          if (run.deck.length > 5) run.deck.splice(run.rng.int(0, run.deck.length - 1), 1);
          upgradeRandom(run); upgradeRandom(run);
          return "The reflection nods, satisfied.";
        } },
      { label: "Drink (heal 8, gain 20 gold)", apply(run) { heal(run, 8); run.gold += 20; return "It tastes of rain and pennies."; } },
    ],
  },
];

function makeEvent(run) {
  return run.rng.pick(EVENTS);
}

export function resolveEvent(run, choiceIndex) {
  const event = run.event;
  if (!event) return;
  const result = event.choices[choiceIndex].apply(run);
  say(run, `${event.title}: ${result}`);
  run.event = null;
  run.screen = run.hp <= 0 ? "end" : "map";
}

function upgradeRandom(run) {
  const plain = run.deck.filter((c) => !c.upgraded);
  if (!plain.length) return;
  const target = run.rng.pick(plain);
  const fresh = makeCard(target.id, true);
  run.deck[run.deck.indexOf(target)] = fresh;
}

export function heal(run, amount) {
  run.hp = Math.min(run.maxHp, run.hp + amount);
}

export function hurt(run, amount) {
  run.hp -= amount;
  if (run.hp <= 0) { run.hp = 0; run.screen = "end"; run.won = false; }
}

// ---- combat ----------------------------------------------------------------

function makeEnemy(run, id) {
  const base = ENEMIES[id];
  // The lighthouse gets meaner as you climb: later rooms test whether
  // the deck actually came together, not just whether it exists.
  const scale = base.boss ? 1.25 : 1 + Math.max(0, run.floor - 1) * 0.09;
  const hp = Math.round(run.rng.int(base.hp[0], base.hp[1]) * scale);
  return {
    uid: enemyUid++,
    id,
    name: base.name,
    kind: base.kind,
    blurb: base.blurb,
    hp,
    maxHp: hp,
    block: 0,
    burn: 0,
    mark: run.relics.includes("inkpot") ? 1 : 0,
    weak: 0,
    strength: 0,
    pattern: base.pattern,
    step: run.rng.int(0, base.pattern.length - 1),
    boss: Boolean(base.boss),
    elite: Boolean(base.elite),
    flash: 0,
  };
}

export function intentOf(enemy) {
  return enemy.pattern[enemy.step % enemy.pattern.length];
}

export function startCombat(run, node) {
  const ids = encounterFor(node.row, node.type, run.rng);
  run.combat = {
    nodeType: node.type,
    turn: 0,
    energy: 3,
    maxEnergy: 3,
    block: run.relics.includes("brasskey") ? 6 : 0,
    strength: 0,
    thorns: 0,
    burnOnPlayer: 0,
    weakOnPlayer: 0,
    powers: [],
    drawPile: run.rng.shuffle(run.deck.map((c) => makeCard(c.id, c.upgraded))),
    hand: [],
    discardPile: [],
    exhaustPile: [],
    enemies: ids.map((id) => makeEnemy(run, id)),
    selectedUid: null,
    playedThisTurn: [],
    firstAttackDone: false,
    copiedThisTurn: false,
    floaters: [],
    over: false,
  };
  run.screen = "combat";
  say(run, `${run.combat.enemies.map((e) => e.name).join(" and ")} block${ids.length > 1 ? "" : "s"} the stair.`);
  beginPlayerTurn(run, true);
}

function drawCards(run, count) {
  const combat = run.combat;
  for (let i = 0; i < count; i++) {
    if (!combat.drawPile.length) {
      if (!combat.discardPile.length) return;
      combat.drawPile = run.rng.shuffle(combat.discardPile);
      combat.discardPile = [];
      say(run, "The discard pile is shuffled back into the deck.");
    }
    if (combat.hand.length >= 10) return;
    combat.hand.push(combat.drawPile.pop());
  }
}

function beginPlayerTurn(run, first = false) {
  const combat = run.combat;
  combat.turn += 1;
  combat.energy = combat.maxEnergy + (first && run.relics.includes("stormglass") ? 1 : 0);
  combat.playedThisTurn = [];
  combat.copiedThisTurn = false;
  if (!first && !combat.powers.includes("lighthouse")) combat.block = 0;
  // Powers tick before the draw so the new hand can plan around them.
  const bellows = combat.powers.filter((p) => p === "bellows").length;
  const bellowsAmt = combat.bellowsAmt || bellows;
  if (bellows && !first) {
    for (const enemy of livingEnemies(run)) enemy.burn += bellowsAmt;
    if (bellowsAmt) say(run, `Bellows Breath: ${bellowsAmt} Burn to all enemies.`);
  }
  if (combat.burnOnPlayer > 0) {
    hurt(run, combat.burnOnPlayer);
    say(run, `Burn bites you for ${combat.burnOnPlayer}.`);
    combat.burnOnPlayer = Math.max(0, combat.burnOnPlayer - 1);
    if (run.hp <= 0) return endCombat(run, false);
  }
  drawCards(run, 5 + (first && run.relics.includes("tidepearl") ? 1 : 0));
}

export function livingEnemies(run) {
  return run.combat.enemies.filter((e) => e.hp > 0);
}

function floater(run, target, text, cls) {
  run.combat.floaters.push({ id: Math.random().toString(36).slice(2), target, text, cls });
  run.combat.floaters = run.combat.floaters.slice(-14);
}

function damageEnemy(run, enemy, raw, source) {
  const combat = run.combat;
  let amount = raw;
  if (source === "attack") amount += combat.strength;
  if (source === "attack" && combat.weakOnPlayer > 0) amount = Math.floor(amount * 0.75);
  if (enemy.mark > 0 && source !== "burn") amount = Math.floor(amount * 1.5);
  amount = Math.max(0, amount);
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  const dealt = amount - blocked;
  enemy.hp -= dealt;
  enemy.flash = Date.now();
  run.stats.damageDealt += dealt;
  floater(run, `enemy-${enemy.uid}`, blocked && !dealt ? `Blocked ${blocked}` : `−${dealt}`, source === "burn" ? "burn" : "hit");
  if (enemy.hp <= 0) {
    run.stats.kills += 1;
    say(run, `${enemy.name} comes apart like wet paper.`);
  }
  return dealt;
}

function damagePlayer(run, raw, attacker) {
  const combat = run.combat;
  const blocked = Math.min(combat.block, raw);
  combat.block -= blocked;
  const dealt = raw - blocked;
  if (dealt > 0) hurt(run, dealt);
  floater(run, "player", blocked && !dealt ? `Blocked ${blocked}` : `−${dealt} HP`, "hurt");
  if (attacker && combat.thorns > 0 && attacker.hp > 0) {
    damageEnemy(run, attacker, combat.thorns, "thorns");
  }
  return dealt;
}

export function canPlay(run, card) {
  return run.combat && !run.combat.over && card.cost <= run.combat.energy;
}

// Play a card. Targeted cards need an enemy uid; the renderer selects a
// card first, then the player clicks an enemy (or presses its number).
export function playCard(run, cardUid, targetUid = null) {
  const combat = run.combat;
  if (!combat || combat.over) return { ok: false, why: "no combat" };
  const index = combat.hand.findIndex((c) => c.uid === cardUid);
  if (index === -1) return { ok: false, why: "not in hand" };
  const card = combat.hand[index];
  if (card.cost > combat.energy) return { ok: false, why: "not enough energy" };
  let target = null;
  if (card.target === "enemy") {
    target = livingEnemies(run).find((e) => e.uid === targetUid) || livingEnemies(run)[0];
    if (!target) return { ok: false, why: "no target" };
  }
  combat.energy -= card.cost;
  combat.hand.splice(index, 1);
  combat.selectedUid = null;
  run.stats.cardsPlayed += 1;
  const tideBefore = combat.playedThisTurn.some((c) => c.suit === "tide");
  combat.playedThisTurn.push(card);

  const targets = card.target === "all" ? livingEnemies(run) : target ? [target] : [];
  if (card.dmg || card.dmgFromBlock || card.kindle) {
    for (const enemy of targets) {
      const hits = card.hits || 1;
      for (let h = 0; h < hits; h++) {
        let raw = card.dmg || 0;
        if (card.dmgFromBlock) raw += combat.block * card.dmgFromBlock;
        if (card.kindle) raw += card.kindle * enemy.burn;
        damageEnemy(run, enemy, raw, "attack");
      }
      if (!combat.firstAttackDone && run.relics.includes("oilflask")) {
        enemy.burn += 3;
        say(run, `Oil Flask: 3 Burn on ${enemy.name}.`);
      }
    }
    combat.firstAttackDone = true;
  }
  for (const enemy of targets) {
    if (card.burn) enemy.burn += card.burn;
    if (card.mark) enemy.mark += card.mark;
    if (card.weak) enemy.weak += card.weak;
  }
  if (card.block) combat.block += card.block;
  if (card.thorns) combat.thorns += card.thorns;
  if (card.strength) combat.strength += card.strength;
  if (card.heal) heal(run, card.heal);
  if (card.energy) combat.energy += card.energy;
  if (card.energyIfFlow && tideBefore) combat.energy += card.energyIfFlow;
  if (card.power) {
    combat.powers.push(card.power);
    if (card.power === "bellows") combat.bellowsAmt = (combat.bellowsAmt || 0) + (card.powerAmt || 1);
  }
  if (card.drawIfMarked && target && target.mark > 0) drawCards(run, card.drawIfMarked);
  if (card.draw) drawCards(run, card.draw);
  if (card.discardRandom && combat.hand.length) {
    const [gone] = combat.hand.splice(run.rng.int(0, combat.hand.length - 1), 1);
    combat.discardPile.push(gone);
    say(run, `Marginalia: ${gone.name} slips out of the hand.`);
  }
  say(run, `You play ${card.name}${target ? ` on ${target.name}` : ""}.`);

  // Palimpsest copies the first card of the turn back into the hand.
  if (combat.powers.includes("palimpsest") && !combat.copiedThisTurn && card.type !== "power") {
    combat.copiedThisTurn = true;
    if (combat.hand.length < 10) combat.hand.push(makeCard(card.id, card.upgraded));
    say(run, `Palimpsest copies ${card.name}.`);
  }

  if (card.type === "power" || card.exhaust) combat.exhaustPile.push(card);
  else combat.discardPile.push(card);

  if (!livingEnemies(run).length) endCombat(run, true);
  return { ok: true, card };
}

export function endTurn(run) {
  const combat = run.combat;
  if (!combat || combat.over) return;
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  combat.selectedUid = null;

  // Burn ticks at the end of the player's turn, then fades by one.
  for (const enemy of livingEnemies(run)) {
    if (enemy.burn > 0) {
      const tick = enemy.burn + (run.relics.includes("embercore") ? 1 : 0);
      damageEnemy(run, enemy, tick, "burn");
      if (combat.powers.includes("emberheart")) combat.block += 1;
      enemy.burn = Math.max(0, enemy.burn - 1);
    }
    if (enemy.mark > 0) enemy.mark -= 1;
  }
  if (!livingEnemies(run).length) return endCombat(run, true);

  for (const enemy of livingEnemies(run)) {
    enemy.block = 0;
    const intent = intentOf(enemy);
    enemy.step += 1;
    resolveIntent(run, enemy, intent);
    if (run.hp <= 0) return endCombat(run, false);
    if (!livingEnemies(run).length) return endCombat(run, true);
  }
  for (const enemy of livingEnemies(run)) {
    if (enemy.weak > 0) enemy.weak -= 1;
  }
  if (combat.weakOnPlayer > 0) combat.weakOnPlayer -= 1;
  beginPlayerTurn(run);
}

function resolveIntent(run, enemy, intent) {
  const combat = run.combat;
  say(run, `${enemy.name}: ${intent.label}.`);
  switch (intent.kind) {
    case "attack": {
      let dmg = intent.dmg + enemy.strength;
      if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
      for (let h = 0; h < (intent.hits || 1); h++) {
        damagePlayer(run, dmg, enemy);
        if (run.hp <= 0) return;
      }
      break;
    }
    case "defend": enemy.block += intent.block; break;
    case "buff": enemy.strength += intent.strength; break;
    case "debuff":
      if (intent.weak) combat.weakOnPlayer += intent.weak;
      if (intent.mark) combat.burnOnPlayer += 0; // Mark on the player reads as exposure below.
      if (intent.mark) say(run, "Your name is inked in her chart: hits land harder next turn.");
      break;
    case "burn": combat.burnOnPlayer += intent.burn; break;
    case "summon":
      if (livingEnemies(run).length < 3) {
        combat.enemies.push(makeEnemy(run, intent.summon));
        say(run, `${enemy.name} calls for help.`);
      }
      break;
    case "charge":
      enemy.strength += 1;
      say(run, `${enemy.name} is coiling for something heavy.`);
      break;
    default: break;
  }
}

function endCombat(run, wonFight) {
  const combat = run.combat;
  combat.over = true;
  if (!wonFight || run.hp <= 0) {
    run.hp = 0;
    run.won = false;
    run.screen = "end";
    say(run, "The chart ends here, in a hand that is not yours.");
    return;
  }
  if (run.relics.includes("barnacle")) heal(run, 2);
  const node = nodeById(run.map, run.currentNodeId);
  if (node && node.type === "boss") {
    run.won = true;
    run.screen = "end";
    say(run, "The lamp turns once more, and the coast is yours to redraw.");
    return;
  }
  let gold = combat.nodeType === "elite" ? run.rng.int(45, 70) : run.rng.int(18, 34);
  if (run.relics.includes("goldcompass")) gold = Math.floor(gold * 1.5);
  run.gold += gold;
  run.stats.goldEarned += gold;
  run.reward = {
    gold,
    relic: combat.nodeType === "elite" ? grantRelic(run) : null,
    cards: drawRewardCards(run, 3),
    fromTreasure: false,
  };
  run.screen = "reward";
  say(run, `Victory. ${gold} gold, and the chart offers a new page.`);
}

export function drawRewardCards(run, count) {
  const weighted = [];
  for (const id of REWARD_POOL) {
    const weight = rarityWeight(CARDS[id].rarity, run.floor);
    for (let i = 0; i < weight; i++) weighted.push(id);
  }
  const chosen = new Set();
  const cards = [];
  while (cards.length < count && chosen.size < REWARD_POOL.length) {
    const id = run.rng.pick(weighted);
    if (chosen.has(id)) continue;
    chosen.add(id);
    cards.push(makeCard(id, run.rng.chance(0.12)));
  }
  return cards;
}

export function takeRewardCard(run, cardUid) {
  const reward = run.reward;
  if (!reward) return;
  const card = cardUid ? reward.cards.find((c) => c.uid === cardUid) : null;
  if (card) {
    run.deck.push(makeCard(card.id, card.upgraded));
    say(run, `${card.name} joins the deck (${run.deck.length} cards).`);
  } else {
    say(run, "You leave the page blank. A lean deck is a fast deck.");
  }
  run.reward = null;
  run.screen = "map";
}

// ---- shop and rest ----------------------------------------------------------

export function buyShopCard(run, index) {
  const item = run.shop && run.shop.cards[index];
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  run.deck.push(makeCard(item.card.id, item.card.upgraded));
  say(run, `Bought ${item.card.name} for ${item.price} gold.`);
  return true;
}

export function buyShopRelic(run) {
  const item = run.shop && run.shop.relic;
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  run.relics.push(item.id);
  say(run, `Bought the ${RELICS[item.id].name}.`);
  return true;
}

export function removeCardAtShop(run, deckIndex) {
  if (!run.shop || run.shop.removed || run.gold < run.shop.removePrice) return false;
  const [gone] = run.deck.splice(deckIndex, 1);
  if (!gone) return false;
  run.gold -= run.shop.removePrice;
  run.shop.removed = true;
  say(run, `${gone.name} is struck from the chart.`);
  return true;
}

export function restHeal(run) {
  const amount = Math.floor(run.maxHp * 0.3);
  heal(run, amount);
  say(run, `You rest by the lamp and recover ${amount} HP.`);
  run.screen = "map";
}

export function restUpgrade(run, deckIndex) {
  const card = run.deck[deckIndex];
  if (!card || card.upgraded) return false;
  run.deck[deckIndex] = makeCard(card.id, true);
  say(run, `${card.name} is redrawn in a steadier hand: ${run.deck[deckIndex].name}.`);
  run.screen = "map";
  return true;
}

export function leaveRoom(run) {
  run.shop = null;
  run.screen = "map";
}
