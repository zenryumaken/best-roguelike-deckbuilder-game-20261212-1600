// run.js: one run of GHOSTLINE. The run holds the Conductor (HP, gold, deck,
// relics), the map, and which screen the player is on. It owns everything
// that lasts between battles; battle.js owns everything inside one.
import { BATTLE_GOLD_MAX, BATTLE_GOLD_MIN, BOSS_GOLD, ELITE_GOLD_MAX, ELITE_GOLD_MIN, REST_HEAL, START_GOLD, START_HP } from './config.js';
import { ALL_CARD_IDS, STARTER_DECK, makeCardInstance } from './cards.js';
import { bossEncounter, eliteEncounter, normalEncounter } from './enemies.js';
import { ALL_RELIC_IDS, RELICS } from './relics.js';
import { createMap, findNode, reachableNodes } from './map.js';
import { createBattle } from './battle.js';
import { createRng, pickDistinct, rollInt } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_MAP = 'map';
export const SCREEN_BATTLE = 'battle';
export const SCREEN_REWARD = 'reward';
export const SCREEN_REST = 'rest';
export const SCREEN_TREASURE = 'treasure';
export const SCREEN_VICTORY = 'victory';
export const SCREEN_DEFEAT = 'defeat';

/** A fresh run: a new Conductor, a new line, a new deck. */
export function createRun(seed) {
  const rng = createRng(seed);
  const run = {
    seed,
    rng,
    hp: START_HP,
    maxHp: START_HP,
    gold: START_GOLD,
    deck: STARTER_DECK.map((id) => makeCardInstance(id)),
    relics: [],
    map: createMap(rng),
    screen: SCREEN_TITLE,
    battle: null,
    battleNode: null,
    reward: null,
    treasureRelic: null,
    restUsed: false,
    battlesWon: 0,
    cardsPlayed: 0,
    deckViewerOpen: false,
    upgradeMode: false,
    message: '',
  };
  return run;
}

/** Begin the run: leave the title screen for the map. */
export function beginRun(run) {
  run.screen = SCREEN_MAP;
  run.message = 'The last ghost train leaves at midnight. Choose your first station.';
}

/** Travel to a reachable map node and open what it holds. */
export function enterNode(run, nodeId) {
  const node = findNode(run.map, nodeId);
  if (!node) return { ok: false, reason: 'No such station.' };
  const reachable = reachableNodes(run.map);
  if (!reachable.some((n) => n.id === nodeId)) return { ok: false, reason: 'That station is not on your line.' };
  node.visited = true;
  run.map.currentCol = node.col;
  run.map.currentNodeId = node.id;
  run.battleNode = node;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    const enemyIds = node.type === 'boss'
      ? bossEncounter()
      : node.type === 'elite'
        ? eliteEncounter(run.rng)
        : normalEncounter(run.rng, node.col);
    run.battle = createBattle(run, enemyIds);
    run.screen = SCREEN_BATTLE;
    return { ok: true };
  }
  if (node.type === 'rest') {
    run.restUsed = false;
    run.screen = SCREEN_REST;
    return { ok: true };
  }
  if (node.type === 'treasure') {
    const unowned = ALL_RELIC_IDS.filter((id) => !run.relics.includes(id));
    run.treasureRelic = unowned.length > 0 ? unowned[Math.floor(run.rng() * unowned.length)] : null;
    if (run.treasureRelic) run.relics.push(run.treasureRelic);
    run.screen = SCREEN_TREASURE;
    return { ok: true };
  }
  return { ok: false, reason: 'Nothing here.' };
}

/** Called when a battle ends in victory: gold, relic hooks, then the card
 *  reward (or the victory screen when the boss falls). */
export function onBattleWon(run) {
  run.battlesWon += 1;
  const node = run.battleNode;
  let gold = rollInt(run.rng, BATTLE_GOLD_MIN, BATTLE_GOLD_MAX);
  if (node && node.type === 'elite') gold = rollInt(run.rng, ELITE_GOLD_MIN, ELITE_GOLD_MAX);
  if (node && node.type === 'boss') gold = BOSS_GOLD;
  run.gold += gold;
  for (const relicId of run.relics) {
    const relic = RELICS[relicId];
    if (relic && relic.onBattleWon) relic.onBattleWon(run);
  }
  run.battle = null;
  if (node && node.type === 'boss') {
    run.screen = SCREEN_VICTORY;
    run.message = `The Hollow Engineer is derailed. The line is yours — ${run.gold} gold in the strongbox.`;
    return { gold, boss: true };
  }
  if (node && node.type === 'elite') {
    const unowned = ALL_RELIC_IDS.filter((id) => !run.relics.includes(id));
    if (unowned.length > 0) {
      const relicId = unowned[Math.floor(run.rng() * unowned.length)];
      run.relics.push(relicId);
      run.treasureRelic = relicId;
    }
  }
  const pool = ALL_CARD_IDS.filter((id) => !run.deck.some((c) => c.id === id && !c.upgraded));
  const choices = pickDistinct(run.rng, ALL_CARD_IDS, 3);
  run.reward = { choices, gold, relic: node && node.type === 'elite' ? run.treasureRelic : null };
  run.screen = SCREEN_REWARD;
  return { gold, boss: false };
}

/** Take one of the three reward cards (or null to skip) and return to the map. */
export function pickRewardCard(run, cardId) {
  if (!run.reward) return { ok: false, reason: 'No reward waiting.' };
  if (cardId) run.deck.push(makeCardInstance(cardId));
  run.reward = null;
  run.treasureRelic = null;
  run.screen = SCREEN_MAP;
  run.message = cardId
    ? 'A new card joins the deck. The line rolls on.'
    : 'No new card. The line rolls on.';
  return { ok: true };
}

/** Rest car: heal, once per visit. */
export function restHeal(run) {
  if (run.screen !== SCREEN_REST || run.restUsed) return { ok: false, reason: 'The rest car is spent.' };
  const healed = Math.min(REST_HEAL, run.maxHp - run.hp);
  run.hp += healed;
  run.restUsed = true;
  run.message = `You rest in the warm car. +${healed} HP.`;
  return { ok: true, healed };
}

/** Rest car: open the deck viewer in upgrade mode (pick a card to upgrade). */
export function restUpgradeOpen(run) {
  if (run.screen !== SCREEN_REST || run.restUsed) return { ok: false, reason: 'The rest car is spent.' };
  run.upgradeMode = true;
  run.deckViewerOpen = true;
  return { ok: true };
}

/** Upgrade one card (from the rest car's upgrade mode). */
export function upgradeCard(run, uid) {
  const card = run.deck.find((c) => c.uid === uid);
  if (!card) return { ok: false, reason: 'No such card.' };
  if (card.upgraded) return { ok: false, reason: 'That card is already upgraded.' };
  card.upgraded = true;
  run.restUsed = true;
  run.upgradeMode = false;
  run.deckViewerOpen = false;
  run.message = 'The card is polished brass-bright. Upgraded.';
  return { ok: true };
}

/** Leave a rest car or a treasure room for the map. */
export function leaveRoom(run) {
  run.deckViewerOpen = false;
  run.upgradeMode = false;
  run.screen = SCREEN_MAP;
  run.message = '';
}

/** Start over after victory or defeat. */
export function restartRun(run) {
  const fresh = createRun(run.seed + 1);
  return fresh;
}
