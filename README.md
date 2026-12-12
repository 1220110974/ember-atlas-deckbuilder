# ember-atlas-deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/1220110974/ember-atlas-deckbuilder/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/1220110974/ember-atlas-deckbuilder/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Ember Atlas** — a roguelike deckbuilder about a lantern cartographer
climbing a drowned lighthouse. Chart a branching atlas of battles,
elites, lamp rooms, tide markets and strange shores; build a deck of
Ember, Ink, Tide and Ward; read every enemy's intent before it hits;
and defeat The Drowned Cartographer on the eighth floor.

- **Complete run loop:** branching map → turn-based card combat →
  choose 1 of 3 reward cards (or skip) → shop / rest / event → boss
- **Four suits, four plans:** Ember stacks Burn and cashes it in with
  Kindle; Ink Marks (+50% damage taken) and draws; Tide refunds energy
  and cycles the hand; Ward builds Block and spends it with Aegis Slam
- **Readable fights:** energy orb, draw/discard/exhaust piles, enemy
  intents with exact damage, status chips, incoming-vs-Block readout
- **Keyboard and mouse:** click a card then its target, or keys 1–9,
  E end turn, D deck, M map, H help, S sound
- **No assets, no network:** portraits are inline SVG, sound is
  synthesised with WebAudio, everything is static files under `game/`

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or serve the `game/` folder with any static HTTP server and open
`index.html`. Add `?seed=N` to replay a run; screenshot staging lives
at `?shot=combat`, `?shot=map`, `?shot=reward`, `?shot=boss`.

Source layout: `game/src/cards.js` (the card catalogue and suits),
`enemies.js` (bestiary and intent patterns), `map.js` (the branching
atlas), `state.js` (run and combat rules), `render.js` (DOM cards,
portraits and panels), `audio.js` (synthesised sound), `main.js`
(input and screenshot staging). `main.ts` hands the game in;
`vendor/makefun-game.ts` is the make.fun kit library, copied unchanged.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
