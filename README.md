# best-roguelike-deckbuilder-game-20261212-1600

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/zenryumaken/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/zenryumaken/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

GHOSTLINE — a roguelike deckbuilder on the last ghost train crossing the Hollow Vale. You are the Conductor: build your deck, read each enemy's telegraphed intent, spend your Steam wisely, and reach the terminus before the Hollow Engineer ends the line.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — no build step, no network, plain static files under `game/`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=eeggzeyh&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>

---

# GHOSTLINE — the last ghost train

An original roguelike deckbuilder built for the [Make.fun best roguelike deckbuilder game bounty](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600) — $100 shared by the 50 best entries.

## The game

You are the Conductor of the last ghost train crossing the Hollow Vale. Nine stations stand between you and the terminus, and something rides the line with you.

- **A real deckbuilder.** A 12-card starter deck, 18 distinct cards that combine — Shovel Coal feeds Steam into Stoke the Furnace, Coupling's Vulnerable doubles a Derail, Ticket Punch is free while the enemy winds up to attack. After every battle, pick 1 of 3 new cards; rest cars heal or upgrade.
- **Enemies that tell you their plan.** Every enemy shows its intent before it acts — attack, block, buff, or curse — so each turn is a decision: brake now, or punch through before the hit lands?
- **A line to travel.** A branching map of stations: battles, an elite Fare Collector guarding a relic, rest cars, treasure chests, and the boss terminus where the Hollow Engineer waits.
- **Relics that change the run.** A Brass Bell that curses every enemy at battle start, a Pocket Watch that draws an extra card each turn, a Coal Bin that refills your Steam to 4 — eight relics that make the same deck play differently.
- **Win or lose for real.** Statuses (Strength, Vulnerable, Weak, Block), energy management, draw and discard piles, a deck viewer, and a run that ends at the boss — or on the rails.

## Play

Mouse or keyboard: click a card (or press 1–9) to play it, click an enemy to target it, **E** ends the turn, **D** opens your deck, **Esc** closes overlays.

## Files

- `game/src/cards.js` — every card, as data
- `game/src/enemies.js` — the five foes and their intent patterns
- `game/src/battle.js` — the fight, as pure rules (no DOM)
- `game/src/map.js` — the train-line map generator
- `game/src/run.js` — one run: HP, gold, deck, relics, rewards
- `game/src/render.js` — everything the player sees (DOM)
- `game/src/audio.js` — Web Audio sounds, no files
- `game/src/input.js` — keyboard play
- `game/src/shots.js` — the four screenshot scenes, played by the real rules
- `game/src/config.js`, `game/src/random.js` — the knobs, and a seeded RNG
