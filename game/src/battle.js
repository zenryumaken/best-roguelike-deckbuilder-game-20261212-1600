// battle.js: the fight, as pure rules — no DOM, no canvas, no audio. A battle
// is a state object; these functions move it. render.js paints it, main.js
// drives it, and a Node script can play a whole run through it headlessly.
//
// The turn: the player gets Steam, draws cards, plays what they can afford,
// then ends the turn and every enemy acts on the intent it showed last turn.
// Block soaks damage and resets at the start of its owner's turn. Strength
// adds to attacks, Vulnerable makes a creature take 50% more, Weak makes it
// deal 25% less. Damage numbers are always whole (floored).
import { CARDS_PER_TURN, HAND_LIMIT, STEAM_PER_TURN } from './config.js';
import { ENEMIES } from './enemies.js';
import { cardDef, cardEffect } from './cards.js';
import { RELICS } from './relics.js';
import { rollInt, shuffle } from './random.js';

/** Start a battle: build the enemies from `enemyIds`, shuffle the deck into a
 *  draw pile, apply relic openers, and deal the first hand. */
export function createBattle(run, enemyIds) {
  const battle = {
    rng: run.rng,
    enemies: enemyIds.map((id, i) => spawnEnemy(run.rng, id, i)),
    player: { block: 0, strength: 0, vulnerable: 0, weak: 0 },
    steam: 0,
    steamMax: steamPerTurn(run),
    drawPile: shuffle(run.rng, run.deck.map((c) => ({ ...c }))),
    discardPile: [],
    exhaustPile: [],
    hand: [],
    turn: 0,
    selected: 0,
    over: null, // 'victory' | 'defeat' | null
    events: [],
    log: [],
  };
  for (const relicId of run.relics) {
    const relic = RELICS[relicId];
    if (relic && relic.onBattleStart) relic.onBattleStart(battle);
  }
  startPlayerTurn(battle, run);
  return battle;
}

function steamPerTurn(run) {
  let steam = STEAM_PER_TURN;
  for (const relicId of run.relics) {
    const relic = RELICS[relicId];
    if (relic && relic.steamPerTurn) steam = Math.max(steam, relic.steamPerTurn);
  }
  return steam;
}

function spawnEnemy(rng, id, index) {
  const def = ENEMIES[id];
  const hp = rollInt(rng, def.hp[0], def.hp[1]);
  const enemy = {
    index, id, name: def.name, art: def.art, elite: !!def.elite, boss: !!def.boss,
    flavour: def.flavour, hp, maxHp: hp, block: 0, strength: 0,
    vulnerable: 0, weak: 0, patternIndex: 0, intent: null,
  };
  enemy.intent = nextIntent(enemy);
  return enemy;
}

/** The enemy's next intent from its pattern, cycling with its turn count. */
export function nextIntent(enemy) {
  const def = ENEMIES[enemy.id];
  return { ...def.pattern[enemy.patternIndex % def.pattern.length] };
}

/** Steam refills, Block clears, cards are drawn. Called at battle start and
 *  after every enemy turn. */
export function startPlayerTurn(battle, run) {
  battle.turn += 1;
  battle.steam = battle.steamMax;
  battle.player.block = 0;
  let drawCount = CARDS_PER_TURN;
  for (const relicId of run.relics) {
    const relic = RELICS[relicId];
    if (relic && relic.extraDraw) drawCount += relic.extraDraw;
  }
  drawCards(battle, drawCount);
  pushLog(battle, `Turn ${battle.turn} — ${battle.steam} Steam, drew ${drawCount}.`);
}

/** Draw `count` cards, reshuffling the discard pile when the draw pile runs dry. */
export function drawCards(battle, count) {
  for (let i = 0; i < count; i += 1) {
    if (battle.hand.length >= HAND_LIMIT) return;
    if (battle.drawPile.length === 0) {
      if (battle.discardPile.length === 0) return;
      battle.drawPile = shuffle(battle.rng, battle.discardPile);
      battle.discardPile = [];
      pushLog(battle, 'Draw pile empty — discard reshuffled.');
    }
    battle.hand.push(battle.drawPile.pop());
  }
}

/** What a card costs right now (Ticket Punch is free against an attacker). */
export function cardCostNow(battle, instance) {
  const def = cardDef(instance);
  const effect = cardEffect(instance);
  if (effect.cheapIfAttacking) {
    const target = livingEnemies(battle)[battle.selected] ?? livingEnemies(battle)[0];
    if (target && target.intent && target.intent.kind === 'attack') return 0;
  }
  return def.cost;
}

/** The living enemies, in order. */
export function livingEnemies(battle) {
  return battle.enemies.filter((e) => e.hp > 0);
}

/** Play a card from the hand at `targetIndex` (into living-enemy order).
 *  Returns { ok, reason } — the render layer shows the reason. */
export function playCard(battle, run, uid, targetIndex = 0) {
  if (battle.over) return { ok: false, reason: 'The battle is over.' };
  const handIndex = battle.hand.findIndex((c) => c.uid === uid);
  if (handIndex < 0) return { ok: false, reason: 'That card is not in hand.' };
  const instance = battle.hand[handIndex];
  const cost = cardCostNow(battle, instance);
  if (battle.steam < cost) return { ok: false, reason: 'Not enough Steam.' };
  const living = livingEnemies(battle);
  if (living.length === 0) return { ok: false, reason: 'No enemy stands.' };
  const target = living[Math.min(targetIndex, living.length - 1)] ?? living[0];

  battle.steam -= cost;
  battle.hand.splice(handIndex, 1);
  const effect = cardEffect(instance);
  const def = cardDef(instance);

  if (effect.steam) {
    battle.steam += effect.steam;
    pushEvent(battle, { kind: 'steam', amount: effect.steam, text: `+${effect.steam} Steam` });
  }
  if (effect.block) {
    battle.player.block += effect.block;
    pushEvent(battle, { kind: 'block', amount: effect.block, text: `+${effect.block} Block` });
  }
  if (effect.strength) {
    battle.player.strength += effect.strength;
    pushEvent(battle, { kind: 'strength', amount: effect.strength, text: `+${effect.strength} Strength` });
  }
  if (effect.draw) drawCards(battle, effect.draw);
  if (effect.gold) {
    run.gold += effect.gold;
    pushEvent(battle, { kind: 'gold', amount: effect.gold, text: `+${effect.gold} gold` });
  }
  if (effect.heal) {
    const healed = Math.min(effect.heal, run.maxHp - run.hp);
    run.hp += healed;
    pushEvent(battle, { kind: 'heal', amount: healed, text: `+${healed} HP` });
  }
  if (effect.selfHp) {
    run.hp += effect.selfHp;
    pushEvent(battle, { kind: 'damage', amount: -effect.selfHp, target: 'player', text: `${effect.selfHp} HP` });
    if (run.hp <= 0) {
      battle.over = 'defeat';
      pushLog(battle, 'The Conductor falls — Derail took the last of them.');
      return { ok: true };
    }
  }
  if (effect.vulnerable) {
    const targets = effect.aoe ? living : [target];
    for (const enemy of targets) {
      enemy.vulnerable += effect.vulnerable;
      pushEvent(battle, { kind: 'status', amount: effect.vulnerable, target: enemy.index, text: `Vulnerable ${effect.vulnerable}` });
    }
  }
  if (effect.weak) {
    const targets = effect.aoe ? living : [target];
    for (const enemy of targets) {
      enemy.weak += effect.weak;
      pushEvent(battle, { kind: 'status', amount: effect.weak, target: enemy.index, text: `Weak ${effect.weak}` });
    }
  }
  if (effect.damage) {
    const targets = effect.aoe ? living : [target];
    for (const enemy of targets) dealDamageToEnemy(battle, enemy, effect.damage + battle.player.strength);
  }
  pushLog(battle, `Played ${def.name}${instance.upgraded ? '+' : ''}.`);

  if (effect.exhaust) battle.exhaustPile.push(instance);
  else battle.discardPile.push(instance);
  if (livingEnemies(battle).length === 0) battle.over = 'victory';
  return { ok: true };
}

/** Deal damage to one enemy, through Block, with Vulnerable and the
 *  attacker's Weak already priced in. */
export function dealDamageToEnemy(battle, enemy, raw) {
  let amount = raw;
  if (enemy.vulnerable > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(enemy.block, amount);
  enemy.block -= blocked;
  amount -= blocked;
  enemy.hp = Math.max(0, enemy.hp - amount);
  pushEvent(battle, { kind: 'damage', amount, target: enemy.index, text: `-${amount}` });
  if (enemy.hp === 0) pushLog(battle, `${enemy.name} is derailed!`);
  return amount;
}

/** Deal damage to the player, through Block, with statuses priced in. */
export function dealDamageToPlayer(battle, run, raw, attacker) {
  let amount = raw;
  if (attacker && attacker.weak > 0) amount = Math.floor(amount * 0.75);
  if (battle.player.vulnerable > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(battle.player.block, amount);
  battle.player.block -= blocked;
  amount -= blocked;
  run.hp = Math.max(0, run.hp - amount);
  pushEvent(battle, { kind: 'damage', amount, target: 'player', text: `-${amount}` });
  return amount;
}

/** End the player's turn: the hand is discarded, every living enemy acts on
 *  its shown intent, then a new turn begins. Returns false when the battle
 *  ended during the enemy turn. */
export function endTurn(battle, run) {
  if (battle.over) return false;
  battle.discardPile.push(...battle.hand);
  battle.hand = [];
  pushLog(battle, '— End of turn —');
  for (const enemy of livingEnemies(battle)) {
    enemy.block = 0;
    actOnIntent(battle, run, enemy);
    if (run.hp <= 0) {
      battle.over = 'defeat';
      pushLog(battle, 'The Conductor falls. The line goes dark.');
      return false;
    }
  }
  for (const enemy of battle.enemies) {
    if (enemy.hp <= 0) continue;
    enemy.patternIndex += 1;
    enemy.intent = nextIntent(enemy);
  }
  if (livingEnemies(battle).length === 0) {
    battle.over = 'victory';
    return false;
  }
  startPlayerTurn(battle, run);
  return true;
}

/** One enemy acts on the intent it showed the player last turn. */
export function actOnIntent(battle, run, enemy) {
  const intent = enemy.intent;
  if (!intent) return;
  const hits = intent.hits ?? 1;
  if (intent.kind === 'attack' || intent.kind === 'attackBlock') {
    for (let i = 0; i < hits; i += 1) {
      dealDamageToPlayer(battle, run, intent.amount + enemy.strength, enemy);
      if (run.hp <= 0) return;
    }
    pushLog(battle, `${enemy.name} attacks for ${intent.amount + enemy.strength}${hits > 1 ? ` × ${hits}` : ''}.`);
  }
  if (intent.kind === 'attackBlock' || intent.kind === 'block') {
    enemy.block += intent.block ?? 0;
    pushLog(battle, `${enemy.name} gains ${intent.block} Block.`);
  }
  if (intent.kind === 'buff') {
    enemy.strength += intent.strength ?? 0;
    pushEvent(battle, { kind: 'strength', amount: intent.strength, target: enemy.index, text: `+${intent.strength} Str` });
    pushLog(battle, `${enemy.name} grows stronger (+${intent.strength} Strength).`);
  }
  if (intent.kind === 'debuff') {
    if (intent.vulnerable) {
      battle.player.vulnerable += intent.vulnerable;
      pushEvent(battle, { kind: 'status', amount: intent.vulnerable, target: 'player', text: `Vulnerable ${intent.vulnerable}` });
    }
    if (intent.weak) {
      battle.player.weak += intent.weak;
      pushEvent(battle, { kind: 'status', amount: intent.weak, target: 'player', text: `Weak ${intent.weak}` });
    }
    pushLog(battle, `${enemy.name} curses the Conductor.`);
  }
  // Weak and Vulnerable tick down one at the end of the owner's turn.
  if (battle.player.weak > 0) battle.player.weak -= 1;
  if (battle.player.vulnerable > 0) battle.player.vulnerable -= 1;
}

/** A short English line for an intent, shown above the enemy before it acts. */
export function intentText(intent) {
  if (!intent) return '';
  switch (intent.kind) {
    case 'attack': return `⚔ Attack ${intent.amount}${intent.hits > 1 ? ` ×${intent.hits}` : ''}`;
    case 'attackBlock': return `⚔ Attack ${intent.amount} · 🛡 ${intent.block}`;
    case 'block': return `🛡 Block ${intent.block}`;
    case 'buff': return `▲ Strength +${intent.strength}`;
    case 'debuff': {
      const parts = [];
      if (intent.vulnerable) parts.push(`Vulnerable ${intent.vulnerable}`);
      if (intent.weak) parts.push(`Weak ${intent.weak}`);
      return `✦ ${parts.join(' + ')}`;
    }
    default: return '';
  }
}

function pushEvent(battle, event) {
  battle.events.push(event);
}

function pushLog(battle, line) {
  battle.log.push(line);
  if (battle.log.length > 6) battle.log.shift();
}
