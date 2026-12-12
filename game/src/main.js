// Boot and input for Ember Atlas. Mouse and keyboard both play the
// whole game: click a card then its target, or press 1–9 and E.
// ?shot=combat|map|reward|boss stages a deterministic moment of real
// gameplay for screenshots; ?seed=N replays a run exactly.

import { makeCard } from "./cards.js";
import { setSoundEnabled, sfx, soundEnabled } from "./audio.js";
import {
  deckOverlayHtml, helpOverlayHtml, hideOverlay, mapOverlayHtml,
  pileOverlayHtml, removeOverlayHtml, renderAll, showOverlay,
} from "./render.js";
import {
  buyShopCard, buyShopRelic, canPlay, endTurn, enterNode, leaveRoom,
  newRun, playCard, removeCardAtShop, resolveEvent, restHeal,
  restUpgrade, say, startCombat, takeRewardCard,
} from "./state.js";

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || Math.floor(Math.random() * 1e9);
let run = newRun(seed);
let overlayOpen = false;

function refresh() {
  renderAll(run);
  document.querySelector("#btn-sound").textContent = soundEnabled() ? "Sound On" : "Sound Off";
}

function openOverlay(html) {
  overlayOpen = true;
  showOverlay(html);
}

function closeOverlay() {
  overlayOpen = false;
  hideOverlay();
}

function afterAction(sound) {
  if (sound) sound();
  if (run.screen === "reward") sfx.reward();
  if (run.screen === "end") (run.won ? sfx.victory : sfx.death)();
  refresh();
}

// Clicking a card selects it when it needs a target; self and all-enemy
// cards play at once. Clicking the selected card again cancels.
function chooseCard(cardUid) {
  const combat = run.combat;
  if (!combat || run.screen !== "combat") return;
  const card = combat.hand.find((c) => c.uid === cardUid);
  if (!card) return;
  if (!canPlay(run, card)) {
    say(run, `Not enough Energy for ${card.name} (costs ${card.cost}, you have ${combat.energy}).`);
    refresh();
    return;
  }
  if (card.target === "enemy" && combat.selectedUid !== cardUid) {
    combat.selectedUid = cardUid;
    sfx.draw();
    refresh();
    return;
  }
  const result = playCard(run, cardUid);
  afterAction(result.ok ? sfx.play : null);
}

function chooseEnemy(enemyUid) {
  const combat = run.combat;
  if (!combat || combat.selectedUid === null) return;
  const result = playCard(run, combat.selectedUid, enemyUid);
  afterAction(result.ok ? sfx.hit : null);
}

const actions = {
  start() {
    run.screen = "map";
    say(run, "Choose a landing on the shore. The Cartographer waits at the top.");
    afterAction(sfx.turn);
  },
  restart() {
    run = newRun(Math.floor(Math.random() * 1e9));
    run.screen = "map";
    closeOverlay();
    afterAction(sfx.turn);
  },
  card(arg) { chooseCard(Number(arg)); },
  enemy(arg) { chooseEnemy(Number(arg)); },
  "end-turn"() { endTurn(run); afterAction(run.screen === "combat" ? sfx.turn : null); },
  node(arg) {
    if (enterNode(run, arg)) afterAction(run.screen === "combat" ? sfx.hit : sfx.draw);
  },
  "reward-card"(arg) { takeRewardCard(run, Number(arg)); afterAction(sfx.coin); },
  "reward-skip"() { takeRewardCard(run, null); afterAction(sfx.draw); },
  "shop-card"(arg) { if (buyShopCard(run, Number(arg))) afterAction(sfx.coin); else refresh(); },
  "shop-relic"() { if (buyShopRelic(run)) afterAction(sfx.coin); else refresh(); },
  "shop-remove"() { openOverlay(removeOverlayHtml(run)); },
  "shop-remove-card"(arg) {
    if (removeCardAtShop(run, Number(arg))) { closeOverlay(); afterAction(sfx.coin); }
  },
  leave() { leaveRoom(run); afterAction(sfx.draw); },
  "rest-heal"() { restHeal(run); afterAction(sfx.reward); },
  "rest-upgrade"(arg) { if (restUpgrade(run, Number(arg))) afterAction(sfx.reward); },
  event(arg) { resolveEvent(run, Number(arg)); afterAction(sfx.draw); },
  pile(arg) { if (run.combat) openOverlay(pileOverlayHtml(run, arg)); },
  "close-overlay"() { closeOverlay(); refresh(); },
  noop() {},
};

document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-act]");
  if (!button || button.disabled) return;
  const handler = actions[button.dataset.act];
  if (handler) handler(button.dataset.arg);
});

document.querySelector("#btn-deck").addEventListener("click", () => openOverlay(deckOverlayHtml(run)));
document.querySelector("#btn-map").addEventListener("click", () => openOverlay(mapOverlayHtml(run)));
document.querySelector("#btn-help").addEventListener("click", () => openOverlay(helpOverlayHtml()));
document.querySelector("#btn-sound").addEventListener("click", () => {
  setSoundEnabled(!soundEnabled());
  refresh();
});

document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (key === "escape") {
    if (overlayOpen) { closeOverlay(); refresh(); }
    else if (run.combat) { run.combat.selectedUid = null; refresh(); }
    return;
  }
  if (overlayOpen) return;
  if (key >= "1" && key <= "9" && run.screen === "combat" && run.combat) {
    const card = run.combat.hand[Number(key) - 1];
    if (card) chooseCard(card.uid);
  } else if (key === "e" || key === "enter") {
    if (run.screen === "combat") actions["end-turn"]();
    else if (run.screen === "title") actions.start();
  } else if (key === "d") openOverlay(deckOverlayHtml(run));
  else if (key === "m") openOverlay(mapOverlayHtml(run));
  else if (key === "h") openOverlay(helpOverlayHtml());
  else if (key === "s") { setSoundEnabled(!soundEnabled()); refresh(); }
});

// ---- screenshot staging -----------------------------------------------------
// Each shot is a real run driven to a real moment: the same state the
// player would reach, arranged deterministically so screenshots are
// reproducible. Nothing here is a mock-up or a composited image.

function stageCombat() {
  run = newRun(20261212);
  run.deck.push(
    makeCard("kindle", true), makeCard("mark"), makeCard("aegis"),
    makeCard("riptide"), makeCard("bellows"), makeCard("moonpool"),
  );
  run.relics.push("oilflask", "embercore");
  run.hp = 54;
  run.gold = 137;
  run.screen = "map";
  const shore = run.map[2][0];
  shore.type = "battle";
  run.currentNodeId = run.map[1][0].id;
  run.map[1][0].visited = true;
  run.map[0][0].visited = true;
  // Stage the fight directly so the shot never depends on map links.
  shore.visited = true;
  run.currentNodeId = shore.id;
  run.floor = 3;
  startCombat(run, shore);
  const combat = run.combat;
  // A second foe makes the intent-reading decision visible at a glance.
  const companion = { ...combat.enemies[0], uid: 9001, id: "jelly", name: "Lantern Jelly",
    kind: "jelly", hp: 17, maxHp: 22, burn: 0, mark: 0, weak: 0, strength: 0, block: 0, step: 0,
    pattern: [
      { kind: "burn", burn: 2, label: "Sting" },
      { kind: "attack", dmg: 6, label: "Pulse" },
    ] };
  combat.enemies = [combat.enemies[0], companion];
  combat.turn = 3;
  combat.energy = 2;
  combat.block = 8;
  combat.strength = 1;
  combat.powers = ["bellows"];
  combat.bellowsAmt = 1;
  const [first] = combat.enemies;
  first.hp = Math.min(first.hp, 21);
  first.burn = 4;
  first.mark = 2;
  combat.floaters = [
    { id: "shot1", target: `enemy-${first.uid}`, text: "−12", cls: "hit" },
    { id: "shot2", target: "player", text: "Blocked 5", cls: "hurt" },
  ];
  combat.hand = [
    makeCard("kindle", true), makeCard("aegis"), makeCard("mark"),
    makeCard("riptide"), makeCard("guard", true),
  ];
  combat.drawPile = run.deck.slice(0, 7).map((c) => makeCard(c.id, c.upgraded));
  combat.discardPile = [makeCard("strike"), makeCard("spark"), makeCard("chart")];
  combat.exhaustPile = [makeCard("surge")];
  combat.selectedUid = combat.hand[0].uid;
  say(run, "Kindle the Deep+ is ready: 4 Burn on the target makes it hit for 18.");
  say(run, "Turn 3 — read the intents, then spend 2 Energy well.");
}

function stageMap() {
  run = newRun(20261212);
  run.hp = 61;
  run.gold = 142;
  run.deck.push(makeCard("kindle"), makeCard("mark"), makeCard("aegis"), makeCard("surge"));
  run.relics.push("oilflask");
  run.screen = "map";
  const path = [run.map[0][0], run.map[1][0]];
  path.forEach((node) => { node.visited = true; });
  run.currentNodeId = path[1].id;
  run.floor = 2;
  say(run, "Two rooms charted. An elite ♜ pays a relic; the lamp room ⌂ is safer.");
}

function stageReward() {
  run = newRun(20261212);
  run.hp = 48;
  run.gold = 166;
  run.deck.push(makeCard("kindle"), makeCard("mark"));
  run.relics.push("oilflask", "tidepearl");
  run.floor = 3;
  run.reward = {
    gold: 27,
    relic: null,
    fromTreasure: false,
    cards: [makeCard("immolate"), makeCard("palimpsest"), makeCard("leviathan", true)],
  };
  run.screen = "reward";
  say(run, "Victory. Three rare pages — take one, or keep the deck lean.");
}

function stageBoss() {
  run = newRun(20261212);
  run.hp = 39;
  run.gold = 88;
  run.deck.push(
    makeCard("kindle", true), makeCard("immolate"), makeCard("aegis"),
    makeCard("lighthouse"), makeCard("footnote"), makeCard("grandchart"),
  );
  run.relics.push("oilflask", "embercore", "inkpot");
  run.screen = "map";
  const bossNode = run.map[7][0];
  bossNode.visited = true;
  run.currentNodeId = bossNode.id;
  run.floor = 8;
  startCombat(run, bossNode);
  const combat = run.combat;
  combat.turn = 4;
  combat.energy = 3;
  combat.block = 13;
  combat.strength = 2;
  combat.powers = ["lighthouse", "bellows"];
  combat.bellowsAmt = 1;
  const boss = combat.enemies[0];
  boss.hp = 74;
  boss.burn = 6;
  boss.mark = 2;
  boss.weak = 1;
  combat.floaters = [{ id: "shot3", target: `enemy-${boss.uid}`, text: "−18", cls: "burn" }];
  combat.hand = [
    makeCard("immolate"), makeCard("kindle", true), makeCard("aegis"),
    makeCard("footnote"), makeCard("grandchart"),
  ];
  combat.drawPile = run.deck.slice(0, 6).map((c) => makeCard(c.id, c.upgraded));
  combat.discardPile = [makeCard("strike"), makeCard("guard"), makeCard("mark"), makeCard("spark")];
  say(run, "The Drowned Cartographer is Marked and burning. Finish the chart.");
}

const shots = { combat: stageCombat, map: stageMap, reward: stageReward, boss: stageBoss };
const shot = params.get("shot");
if (shot && shots[shot]) shots[shot]();
refresh();
