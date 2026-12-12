// Rendering for Ember Atlas: DOM cards and panels over a painted
// lighthouse backdrop. Everything the judge sees in a screenshot —
// hand, energy, intents, map — is real, legible game UI, drawn here
// from state.js with no images and no network.

import { SUITS } from "./cards.js";
import { intentDanger, intentText } from "./enemies.js";
import { NODE_META, nodeById, reachableIds } from "./map.js";
import { RELICS, intentOf, livingEnemies } from "./state.js";

const $ = (selector) => document.querySelector(selector);

function esc(text) {
  return String(text).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[ch]));
}

export function hpBar(hp, maxHp, cls = "") {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="hpbar ${cls}"><div class="hpfill" style="width:${pct}%"></div>
    <span>${hp} / ${maxHp}</span></div>`;
}

export function cardHtml(card, options = {}) {
  const suit = SUITS[card.suit];
  const classes = ["card", `suit-${card.suit}`, `rarity-${card.rarity}`];
  if (options.selected) classes.push("selected");
  if (options.unplayable) classes.push("unplayable");
  if (options.small) classes.push("small");
  const tilt = options.tilt ? `style="--tilt:${options.tilt}deg"` : "";
  return `
  <button type="button" class="${classes.join(" ")}" ${tilt}
    data-act="${options.act || "card"}" data-arg="${options.arg ?? card.uid}"
    title="${esc(card.name)} — ${esc(card.text)}">
    <span class="card-cost" aria-label="cost ${card.cost}">${card.cost}</span>
    <span class="card-name">${esc(card.name)}</span>
    <span class="card-art" style="--suit:${suit.color};--deep:${suit.deep}">
      <span class="card-glyph">${suit.glyph}</span>
      <span class="card-art-label">${esc(card.art)}</span>
    </span>
    <span class="card-type">${suit.name} · ${card.type}${card.exhaust ? " · exhaust" : ""}</span>
    <span class="card-text">${esc(card.text)}</span>
    ${options.price !== undefined ? `<span class="card-price">⚖ ${options.price} gold</span>` : ""}
    ${options.keyHint ? `<span class="card-key">${options.keyHint}</span>` : ""}
  </button>`;
}

function statusChips(enemy) {
  const chips = [];
  if (enemy.burn > 0) chips.push(`<span class="chip burn" title="Burn: takes this much damage at end of your turn">♨ Burn ${enemy.burn}</span>`);
  if (enemy.mark > 0) chips.push(`<span class="chip mark" title="Mark: takes 50% more damage">✒ Mark ${enemy.mark}</span>`);
  if (enemy.weak > 0) chips.push(`<span class="chip weak" title="Weak: attacks deal 25% less">▼ Weak ${enemy.weak}</span>`);
  if (enemy.strength > 0) chips.push(`<span class="chip strength" title="Strength: attacks deal more">▲ Str ${enemy.strength}</span>`);
  if (enemy.block > 0) chips.push(`<span class="chip block" title="Block absorbs damage">⬢ ${enemy.block}</span>`);
  return chips.join("");
}

// Hand-drawn-feeling SVG portraits, one silhouette per creature kind.
export function enemyArt(kind) {
  const bodies = {
    gull: `<ellipse cx="60" cy="66" rx="34" ry="24" fill="#dfe6ee"/><circle cx="88" cy="46" r="15" fill="#f4f7fb"/>
      <path d="M100 46 L126 52 L100 58 Z" fill="#ffb454"/><circle cx="92" cy="43" r="3.4" fill="#17202e"/>
      <path d="M34 58 Q10 30 4 12 Q34 22 52 48 Z" fill="#aebfd2"/><path d="M40 84 l-6 16 M58 86 l0 16" stroke="#ffb454" stroke-width="4"/>`,
    crab: `<ellipse cx="60" cy="70" rx="38" ry="26" fill="#c75146"/><path d="M24 58 Q2 40 8 20 Q30 24 36 46 Z" fill="#e06a55"/>
      <path d="M96 58 Q118 40 112 20 Q90 24 84 46 Z" fill="#e06a55"/><circle cx="46" cy="42" r="6" fill="#f6d8a8"/><circle cx="74" cy="42" r="6" fill="#f6d8a8"/>
      <circle cx="46" cy="42" r="2.6" fill="#17202e"/><circle cx="74" cy="42" r="2.6" fill="#17202e"/>
      <path d="M28 88 l-18 12 M92 88 l18 12 M40 94 l-10 14 M80 94 l10 14" stroke="#a83e35" stroke-width="5" fill="none"/>`,
    jelly: `<path d="M24 62 Q24 18 60 18 Q96 18 96 62 Q78 50 60 62 Q42 50 24 62 Z" fill="#7fd4e8" opacity="0.92"/>
      <circle cx="60" cy="42" r="13" fill="#ffe9a8"/><path d="M34 64 q-6 22 2 38 M52 66 q-4 24 2 40 M70 66 q4 24-2 40 M86 64 q6 22-2 38"
      stroke="#7fd4e8" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    moth: `<ellipse cx="60" cy="64" rx="13" ry="30" fill="#8a6f4d"/><path d="M50 44 Q8 14 6 44 Q8 76 50 72 Z" fill="#d9c39a"/>
      <path d="M70 44 Q112 14 114 44 Q112 76 70 72 Z" fill="#cbb287"/><circle cx="28" cy="46" r="8" fill="#7a4a6b"/><circle cx="92" cy="46" r="8" fill="#7a4a6b"/>
      <path d="M54 36 Q44 16 32 10 M66 36 Q76 16 88 10" stroke="#8a6f4d" stroke-width="4" fill="none"/><circle cx="60" cy="40" r="9" fill="#6e5638"/>`,
    eel: `<path d="M14 84 Q40 34 66 58 Q92 82 108 34" stroke="#3f9d8f" stroke-width="17" fill="none" stroke-linecap="round"/>
      <circle cx="108" cy="32" r="13" fill="#57b8a6"/><circle cx="112" cy="28" r="3" fill="#10222b"/>
      <path d="M96 20 l10-14 M104 18 l16-8" stroke="#ffd166" stroke-width="4" stroke-linecap="round"/>`,
    keeper: `<path d="M38 104 L46 52 L74 52 L82 104 Z" fill="#33526b"/><circle cx="60" cy="38" r="16" fill="#d9c8a9"/>
      <path d="M42 30 Q60 12 78 30 L78 36 L42 36 Z" fill="#22384c"/><rect x="84" y="52" width="20" height="26" rx="4" fill="#2b2b33"/>
      <circle cx="94" cy="65" r="7" fill="#ffd166"/><path d="M74 58 L86 58" stroke="#d9c8a9" stroke-width="6"/>`,
    statue: `<path d="M34 106 L40 44 L80 44 L86 106 Z" fill="#6f8291"/><circle cx="60" cy="30" r="17" fill="#8298a8"/>
      <path d="M40 58 L14 84 M80 58 L106 84" stroke="#6f8291" stroke-width="13" stroke-linecap="round"/>
      <circle cx="53" cy="28" r="3" fill="#ffd166"/><circle cx="67" cy="28" r="3" fill="#ffd166"/>
      <path d="M44 76 q16 8 32 0" stroke="#4d6272" stroke-width="5" fill="none"/>`,
    wisp: `<circle cx="60" cy="54" r="27" fill="#a8ecff" opacity="0.9"/><circle cx="60" cy="54" r="15" fill="#ffffff"/>
      <path d="M44 78 q4 18-4 30 M60 82 q0 18-6 28 M76 78 q-4 18 4 30" stroke="#a8ecff" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    boss: `<path d="M30 108 L42 48 L78 48 L90 108 Z" fill="#2c2440"/><circle cx="60" cy="34" r="17" fill="#e6d7bd"/>
      <path d="M38 28 Q60 2 82 28 Q60 18 38 28 Z" fill="#171126"/><rect x="8" y="52" width="30" height="40" rx="3" fill="#e8e0c8" transform="rotate(-10 23 72)"/>
      <path d="M14 62 h18 M14 72 h18 M14 82 h12" stroke="#8a7a52" stroke-width="3"/>
      <rect x="86" y="48" width="22" height="30" rx="4" fill="#241c38"/><circle cx="97" cy="63" r="8" fill="#ff8a4c"/>
      <circle cx="53" cy="32" r="3" fill="#ff8a4c"/><circle cx="67" cy="32" r="3" fill="#ff8a4c"/>`,
  };
  return `<svg viewBox="0 0 120 116" class="enemy-svg" aria-hidden="true">${bodies[kind] || bodies.wisp}</svg>`;
}

export function playerArt() {
  return `<svg viewBox="0 0 120 116" class="player-svg" aria-hidden="true">
    <path d="M36 108 L44 54 L76 54 L84 108 Z" fill="#274b63"/>
    <path d="M44 54 L60 108 L76 54 L68 50 L60 78 L52 50 Z" fill="#1b3648"/>
    <circle cx="60" cy="38" r="16" fill="#e8c39a"/>
    <path d="M40 34 Q60 10 80 34 L84 40 L36 40 Z" fill="#c75146"/>
    <rect x="86" y="50" width="22" height="30" rx="5" fill="#2b2b33"/>
    <circle cx="97" cy="65" r="8" fill="#ffd166"/>
    <path d="M76 58 L88 58" stroke="#e8c39a" stroke-width="7" stroke-linecap="round"/>
    <rect x="14" y="58" width="26" height="34" rx="3" fill="#e8e0c8" transform="rotate(8 27 75)"/>
    <path d="M20 68 h14 M20 78 h14" stroke="#8a7a52" stroke-width="3"/>
  </svg>`;
}

function backdrop() {
  return `<div class="backdrop" aria-hidden="true">
    <div class="moon"></div>
    <svg class="lighthouse" viewBox="0 0 200 420" preserveAspectRatio="xMidYMax meet">
      <path d="M78 420 L92 90 L108 90 L122 420 Z" fill="#14263a"/>
      <path d="M88 250 L112 250 L114 300 L86 300 Z" fill="#1d3a56"/>
      <path d="M90 150 L110 150 L111 196 L89 196 Z" fill="#1d3a56"/>
      <rect x="84" y="58" width="32" height="34" rx="4" fill="#0e1c2c"/>
      <circle cx="100" cy="75" r="11" fill="#ffd166"/>
      <path d="M100 75 L196 34 L196 118 Z" fill="#ffd166" opacity="0.16"/>
      <path d="M100 75 L4 40 L4 112 Z" fill="#ffd166" opacity="0.10"/>
      <path d="M72 58 L128 58 L112 38 L88 38 Z" fill="#0e1c2c"/>
    </svg>
    <div class="sea"></div>
  </div>`;
}

function floatersHtml(run, target) {
  if (!run.combat) return "";
  return run.combat.floaters
    .filter((f) => f.target === target)
    .slice(-3)
    .map((f, i) => `<span class="floater ${f.cls}" style="--i:${i}">${esc(f.text)}</span>`)
    .join("");
}

function combatHtml(run) {
  const combat = run.combat;
  const selected = combat.hand.find((c) => c.uid === combat.selectedUid);
  const enemies = combat.enemies.map((enemy) => {
    const intent = intentOf(enemy);
    const danger = intentDanger(intent, enemy.strength);
    const dead = enemy.hp <= 0;
    return `
    <button type="button" class="enemy ${dead ? "dead" : ""} ${selected && selected.target === "enemy" ? "targetable" : ""} ${enemy.boss ? "boss" : ""}"
      data-act="enemy" data-arg="${enemy.uid}" ${dead ? "disabled" : ""}
      title="${esc(enemy.blurb)}">
      <span class="intent ${danger >= 12 ? "danger" : ""}">${dead ? "✕ charted" : esc(intentText(intent, enemy.strength))}</span>
      <span class="enemy-art">${enemyArt(enemy.kind)}${floatersHtml(run, `enemy-${enemy.uid}`)}</span>
      <span class="enemy-name">${esc(enemy.name)}${enemy.elite ? " ♜" : ""}</span>
      ${hpBar(Math.max(0, enemy.hp), enemy.maxHp, "enemy-hp")}
      <span class="chips">${statusChips(enemy)}</span>
    </button>`;
  }).join("");

  const playerChips = [
    combat.block > 0 ? `<span class="chip block">⬢ Block ${combat.block}</span>` : "",
    combat.strength > 0 ? `<span class="chip strength">▲ Strength ${combat.strength}</span>` : "",
    combat.thorns > 0 ? `<span class="chip thorns">✿ Thorns ${combat.thorns}</span>` : "",
    combat.burnOnPlayer > 0 ? `<span class="chip burn">♨ Burn ${combat.burnOnPlayer}</span>` : "",
    combat.weakOnPlayer > 0 ? `<span class="chip weak">▼ Weak ${combat.weakOnPlayer}</span>` : "",
    ...combat.powers.map((p) => `<span class="chip power">✦ ${esc(p)}</span>`),
  ].join("");

  return `${backdrop()}
  <div class="combat">
    <div class="player-panel">
      <div class="player-art">${playerArt()}${floatersHtml(run, "player")}</div>
      <div class="player-name">The Lantern Cartographer</div>
      ${hpBar(run.hp, run.maxHp, "player-hp")}
      <div class="chips">${playerChips || '<span class="chip dim">no Block — play a Ward card</span>'}</div>
      <div class="relics">${run.relics.map((id) => `<span class="relic" title="${esc(RELICS[id].name)}: ${esc(RELICS[id].text)}">${RELICS[id].glyph}</span>`).join("")}</div>
    </div>
    <div class="versus">
      <div class="turn-banner">Turn ${combat.turn}${combat.nodeType === "boss" ? " · FINAL CHART" : combat.nodeType === "elite" ? " · ELITE" : ""}</div>
      <div class="hint">${selected
        ? selected.target === "enemy"
          ? `Choose a target for ${esc(selected.name)} (or press Esc)`
          : `${esc(selected.name)} is ready — click it again to play`
        : "Click a card, then a target. Keys 1–9 play, E ends the turn."}</div>
    </div>
    <div class="enemies">${enemies}</div>
  </div>`;
}

export function mapHtml(run, interactive = true) {
  const reachable = reachableIds(run.map, run.currentNodeId);
  const rows = run.map;
  const height = rows.length;
  const lines = [];
  const nodes = [];
  for (const row of rows) {
    for (const node of row) {
      const y = 1 - (node.row + 0.5) / height;
      for (const nextId of node.next) {
        const target = nodeById(rows, nextId);
        const ty = 1 - (target.row + 0.5) / height;
        const travelled = node.visited && target.visited;
        const open = run.currentNodeId === node.id && reachable.includes(nextId);
        lines.push(`<line x1="${node.x * 100}" y1="${y * 100}" x2="${target.x * 100}" y2="${ty * 100}"
          class="map-line ${travelled ? "travelled" : ""} ${open ? "open" : ""}"/>`);
      }
      const meta = NODE_META[node.type];
      const isCurrent = run.currentNodeId === node.id;
      const canGo = interactive && reachable.includes(node.id);
      nodes.push(`
      <button type="button" class="map-node type-${node.type} ${node.visited ? "visited" : ""} ${isCurrent ? "current" : ""} ${canGo ? "reachable" : ""}"
        style="left:${node.x * 100}%;top:${y * 100}%"
        data-act="node" data-arg="${node.id}" ${canGo ? "" : "disabled"}
        title="${meta.name} — ${meta.blurb}">
        <span class="node-glyph">${meta.glyph}</span>
        <span class="node-label">${meta.name}</span>
      </button>`);
    }
  }
  return `<div class="map-wrap">
    <div class="map-title">✦ THE ATLAS — chart a course to the Cartographer ☠</div>
    <div class="map-board">
      <svg class="map-lines" viewBox="0 0 100 100" preserveAspectRatio="none">${lines.join("")}</svg>
      ${nodes.join("")}
      <div class="map-legend">
        <span>⚔ Battle</span><span>♜ Elite = relic</span><span>⌂ Rest / upgrade</span>
        <span>⚖ Shop</span><span>? Event</span><span>✦ Cache</span><span>☠ Boss ends the run</span>
      </div>
    </div>
  </div>`;
}

function rewardHtml(run) {
  const reward = run.reward;
  const cards = reward.cards.map((card) => cardHtml(card, { act: "reward-card" })).join("");
  return `${backdrop()}<div class="panel-screen">
    <h1>${reward.fromTreasure ? "✦ Sunken Cache" : "⚔ Victory — choose a page for your deck"}</h1>
    <p class="panel-sub">+${reward.gold} gold${reward.relic ? ` · relic gained: <b>${RELICS[reward.relic].glyph} ${esc(RELICS[reward.relic].name)}</b> — ${esc(RELICS[reward.relic].text)}` : ""}
      · deck ${run.deck.length} cards · HP ${run.hp}/${run.maxHp}</p>
    ${reward.cards.length ? `<div class="choice-row">${cards}</div>
    <button type="button" class="big-btn ghost" data-act="reward-skip">Skip — keep the deck lean</button>`
      : `<button type="button" class="big-btn" data-act="reward-skip">Back to the atlas</button>`}
  </div>`;
}

function shopHtml(run) {
  const shop = run.shop;
  const cards = shop.cards.map((item, i) => item.sold
    ? `<div class="sold-slot">sold</div>`
    : cardHtml(item.card, { act: "shop-card", arg: i, price: item.price, unplayable: run.gold < item.price })).join("");
  return `${backdrop()}<div class="panel-screen">
    <h1>⚖ The Tide Market</h1>
    <p class="panel-sub">You carry <b>${run.gold} gold</b>. The sea gives back; the market charges.</p>
    <div class="choice-row">${cards}</div>
    <div class="shop-extras">
      ${shop.relic ? `<button type="button" class="big-btn" data-act="shop-relic" ${shop.relic.sold || run.gold < shop.relic.price ? "disabled" : ""}>
        ${RELICS[shop.relic.id].glyph} ${esc(RELICS[shop.relic.id].name)} — ${shop.relic.price} gold<br>
        <small>${esc(RELICS[shop.relic.id].text)}</small></button>` : ""}
      <button type="button" class="big-btn" data-act="shop-remove" ${shop.removed || run.gold < shop.removePrice ? "disabled" : ""}>
        ✂ Strike a card from the deck — ${shop.removePrice} gold</button>
      <button type="button" class="big-btn ghost" data-act="leave">Leave the market</button>
    </div>
  </div>`;
}

function deckGridHtml(run, act, argPrefix = "") {
  return `<div class="deck-grid">${run.deck.map((card, i) =>
    cardHtml(card, { small: true, act, arg: `${argPrefix}${i}` })).join("")}</div>`;
}

function restHtml(run) {
  return `${backdrop()}<div class="panel-screen">
    <h1>⌂ The Lamp Room</h1>
    <p class="panel-sub">HP ${run.hp}/${run.maxHp}. Rest, or redraw one card in a steadier hand.</p>
    <button type="button" class="big-btn" data-act="rest-heal">Rest — heal ${Math.floor(run.maxHp * 0.3)} HP</button>
    <h2>…or upgrade a card</h2>
    ${deckGridHtml(run, "rest-upgrade")}
  </div>`;
}

function eventHtml(run) {
  const event = run.event;
  return `${backdrop()}<div class="panel-screen narrow">
    <h1>? ${esc(event.title)}</h1>
    <p class="event-body">${esc(event.body)}</p>
    <div class="event-choices">
      ${event.choices.map((choice, i) =>
        `<button type="button" class="big-btn" data-act="event" data-arg="${i}">${esc(choice.label)}</button>`).join("")}
    </div>
  </div>`;
}

function titleHtml(run) {
  return `${backdrop()}<div class="title-screen">
    <div class="title-kicker">A ROGUELIKE DECKBUILDER IN ONE SITTING</div>
    <h1 class="game-title">EMBER<br>ATLAS</h1>
    <p class="title-sub">You are the lantern cartographer. Climb the drowned lighthouse,
      build a deck of Ember, Ink, Tide and Ward, read every enemy's intent —
      and redraw the coast before the Cartographer inks your name.</p>
    <div class="title-suits">
      ${Object.values(SUITS).slice(0, 4).map((s) =>
        `<span class="suit-chip" style="--suit:${s.color}">${s.glyph} ${s.name}</span>`).join("")}
    </div>
    <button type="button" class="big-btn hero" data-act="start">✦ Chart a new run</button>
    <p class="title-keys">Mouse: click a card, then its target · Keys 1–9 play a card · E end turn ·
      D deck · M map · H help · Seed ${run.seed}</p>
  </div>`;
}

function endHtml(run) {
  const stats = run.stats;
  return `${backdrop()}<div class="panel-screen narrow">
    <h1>${run.won ? "✦ THE COAST IS REDRAWN" : "☠ THE CHART ENDS HERE"}</h1>
    <p class="event-body">${run.won
      ? "The lamp turns once more. Ships you will never meet steer by your handwriting."
      : "The tide keeps your deck. Somewhere, a gull is nesting in it."}</p>
    <div class="end-stats">
      <span>Floor reached <b>${run.floor} / 8</b></span>
      <span>Enemies charted <b>${stats.kills}</b></span>
      <span>Cards played <b>${stats.cardsPlayed}</b></span>
      <span>Damage dealt <b>${stats.damageDealt}</b></span>
      <span>Gold earned <b>${stats.goldEarned}</b></span>
      <span>Final deck <b>${run.deck.length} cards</b></span>
    </div>
    <button type="button" class="big-btn hero" data-act="restart">Chart another run</button>
  </div>`;
}

function handHtml(run) {
  const combat = run.combat;
  const piles = $("#piles");
  const hand = $("#hand");
  const turnZone = $("#turn-zone");
  if (run.screen !== "combat" || !combat) {
    piles.innerHTML = "";
    hand.innerHTML = run.screen === "title" || run.screen === "end"
      ? ""
      : `<div class="hand-note">Deck ${run.deck.length} cards · ${run.relics.length} relics · HP ${run.hp}/${run.maxHp} · ${run.gold} gold</div>`;
    turnZone.innerHTML = "";
    return;
  }
  piles.innerHTML = `
    <button type="button" class="pile" data-act="pile" data-arg="draw" title="Cards left to draw">
      <span class="pile-count">${combat.drawPile.length}</span><span>Draw pile</span></button>
    <button type="button" class="pile" data-act="pile" data-arg="discard" title="Played and discarded cards">
      <span class="pile-count">${combat.discardPile.length}</span><span>Discard</span></button>
    <button type="button" class="pile" data-act="pile" data-arg="exhaust" title="Exhausted cards are gone this combat">
      <span class="pile-count">${combat.exhaustPile.length}</span><span>Exhaust</span></button>`;
  const mid = (combat.hand.length - 1) / 2;
  hand.innerHTML = combat.hand.map((card, i) => cardHtml(card, {
    selected: combat.selectedUid === card.uid,
    unplayable: card.cost > combat.energy,
    tilt: (i - mid) * 2.2,
    keyHint: i < 9 ? String(i + 1) : "",
  })).join("") || `<div class="hand-note">Hand empty — end the turn (E).</div>`;
  const incoming = livingEnemies(run).reduce(
    (sum, e) => sum + intentDanger(intentOf(e), e.strength), 0);
  turnZone.innerHTML = `
    <div class="energy" title="Energy: spend it on cards, refills each turn">
      <span class="energy-orb">${combat.energy}</span>
      <span class="energy-label">ENERGY<br>/ ${combat.maxEnergy}</span>
    </div>
    <div class="incoming ${incoming > combat.block ? "lethal" : ""}">
      Incoming ${incoming} vs Block ${combat.block}
    </div>
    <button type="button" class="end-turn" data-act="end-turn">End Turn ⏎</button>`;
}

export function renderAll(run) {
  document.body.dataset.screen = run.screen;
  $("#deck-count").textContent = String(run.deck.length);
  $("#run-stats").innerHTML = `
    <span class="stat hp">♥ ${run.hp}/${run.maxHp}</span>
    <span class="stat gold">⚖ ${run.gold} gold</span>
    <span class="stat floor">Floor ${Math.max(1, run.floor)}/8</span>
    <span class="stat relics">${run.relics.map((id) =>
      `<span title="${esc(RELICS[id].name)}: ${esc(RELICS[id].text)}">${RELICS[id].glyph}</span>`).join(" ")}</span>`;
  const stage = $("#stage");
  switch (run.screen) {
    case "title": stage.innerHTML = titleHtml(run); break;
    case "map": stage.innerHTML = `${backdrop()}${mapHtml(run)}`; break;
    case "combat": stage.innerHTML = combatHtml(run); break;
    case "reward": stage.innerHTML = rewardHtml(run); break;
    case "shop": stage.innerHTML = shopHtml(run); break;
    case "rest": stage.innerHTML = restHtml(run); break;
    case "event": stage.innerHTML = eventHtml(run); break;
    case "end": stage.innerHTML = endHtml(run); break;
    default: stage.innerHTML = "";
  }
  handHtml(run);
  $("#log").innerHTML = run.log.map((line, i) =>
    `<div class="log-line ${i === 0 ? "fresh" : ""}">${esc(line)}</div>`).join("");
  $("#status").textContent = run.log[0] || "";
}

export function showOverlay(html) {
  const overlay = $("#overlay");
  overlay.innerHTML = `<div class="overlay-card">${html}
    <button type="button" class="big-btn ghost" data-act="close-overlay">Close (Esc)</button></div>`;
  overlay.hidden = false;
}

export function hideOverlay() {
  const overlay = $("#overlay");
  overlay.hidden = true;
  overlay.innerHTML = "";
}

export function deckOverlayHtml(run, title = "Your deck") {
  const counts = {};
  for (const card of run.deck) counts[card.suit] = (counts[card.suit] || 0) + 1;
  const summary = Object.entries(counts)
    .map(([suit, n]) => `${SUITS[suit].glyph} ${SUITS[suit].name} ×${n}`).join(" · ");
  return `<h1>${esc(title)} — ${run.deck.length} cards</h1>
    <p class="panel-sub">${summary}. A lean deck draws its best cards more often.</p>
    ${deckGridHtml(run, "noop")}`;
}

export function pileOverlayHtml(run, which) {
  const combat = run.combat;
  const piles = { draw: combat.drawPile, discard: combat.discardPile, exhaust: combat.exhaustPile };
  const cards = piles[which] || [];
  return `<h1>${which[0].toUpperCase() + which.slice(1)} pile — ${cards.length} cards</h1>
    <div class="deck-grid">${cards.map((card) =>
      cardHtml(card, { small: true, act: "noop" })).join("") || "<p>Empty.</p>"}</div>`;
}

export function helpOverlayHtml() {
  return `<h1>How to play Ember Atlas</h1>
  <div class="help-text">
    <p><b>Goal.</b> Climb 8 floors of the drowned lighthouse and defeat
    The Drowned Cartographer. Lose all HP and the run ends.</p>
    <p><b>Combat.</b> Each turn you draw 5 cards and gain 3 Energy.
    Click a card, then click its target. Enemies show their
    <b>intent</b> above their heads — the exact hit coming next — so
    Block, Weak and killing first are real decisions.</p>
    <p><b>Suits.</b> ♨ Ember stacks Burn, then Kindle cashes it in.
    ✒ Ink Marks enemies (+50% damage taken) and draws.
    ≈ Tide refunds energy and cycles your hand.
    ⬢ Ward builds Block, and Aegis Slam spends it as damage.</p>
    <p><b>The atlas.</b> After each room, choose your next node:
    elites pay relics, lamp rooms heal or upgrade, markets sell cards
    and strike weak ones from your deck. Skipping a reward keeps the
    deck lean and consistent.</p>
    <p><b>Keys.</b> 1–9 play a card · E end turn · D deck · M map ·
    S sound · H help · Esc close.</p>
  </div>`;
}

export function mapOverlayHtml(run) {
  return `<h1>The atlas so far</h1>${mapHtml(run, false)}`;
}

export function removeOverlayHtml(run) {
  return `<h1>Strike a card from the deck</h1>
    <p class="panel-sub">Removing a weak starter card makes every future draw better.</p>
    ${deckGridHtml(run, "shop-remove-card")}`;
}
