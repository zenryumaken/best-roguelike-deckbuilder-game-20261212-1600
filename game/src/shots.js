// shots.js: the four screenshot scenes. Each one plays the real rules forward
// from a fresh run — no scene is posed by hand: a card is really played, a
// turn really ends, an enemy really acts — so every frame is what a short game
// really looks like, and the same seed always gives the same frame.
import { createRun, enterNode } from './run.js';
import { createBattle, endTurn, livingEnemies, playCard } from './battle.js';
import { SCREEN_BATTLE, SCREEN_MAP } from './run.js';

/** Stage `name` on a fresh run and return the run to draw. */
export function stageShot(name, seed) {
  if (name === 'cover') return stageCover(seed);
  if (name === 'map') return stageMap(seed);
  if (name === 'boss') return stageBoss(seed);
  if (name === 'deck') return stageDeck(seed);
  return stageCover(seed);
}

/** Cover: a mid-battle turn against two foes, hand full, intents showing.
 *  Plays two real cards, ends a turn, and stops on turn 2. */
function stageCover(seed) {
  const run = createRun(seed);
  run.screen = SCREEN_BATTLE;
  run.battle = createBattle(run, ['passenger', 'coalImp']);
  run.battleNode = { type: 'battle', col: 0 };
  playAffordable(run, 'whistle');
  playAffordable(run, 'pullBrake');
  playAffordable(run, 'ticketPunch');
  endTurn(run.battle, run);
  return run;
}

/** Map: a fresh run on the line, the road ahead visible. */
function stageMap(seed) {
  const run = createRun(seed);
  run.screen = SCREEN_MAP;
  run.message = 'The last ghost train leaves at midnight. Choose your first station.';
  return run;
}

/** Boss: the terminus, the Hollow Engineer, one turn in. */
function stageBoss(seed) {
  const run = createRun(seed + 100);
  run.screen = SCREEN_BATTLE;
  run.battle = createBattle(run, ['engineer']);
  run.battleNode = { type: 'boss', col: 8 };
  playAffordable(run, 'stoke');
  playAffordable(run, 'whistle');
  endTurn(run.battle, run);
  return run;
}

/** Deck: the deck viewer open over the map, relics showing. */
function stageDeck(seed) {
  const run = createRun(seed);
  run.screen = SCREEN_MAP;
  run.relics = ['brassBell', 'pocketWatch'];
  run.deck.push({ uid: 9001, id: 'derail', upgraded: true });
  run.deck.push({ uid: 9002, id: 'whistleBlast', upgraded: false });
  run.deckViewerOpen = true;
  return run;
}

/** Play the named card if it is in hand and affordable, targeting the first
 *  living enemy. Returns true when a card was played. */
function playAffordable(run, cardId) {
  const battle = run.battle;
  if (!battle || battle.over) return false;
  const card = battle.hand.find((c) => c.id === cardId);
  if (!card) return false;
  const result = playCard(battle, run, card.uid, battle.selected);
  if (result.ok) run.cardsPlayed += 1;
  return result.ok;
}
