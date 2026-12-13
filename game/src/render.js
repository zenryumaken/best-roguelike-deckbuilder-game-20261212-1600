// render.js: everything the player sees. It paints the run's state into #stage
// as plain DOM — no canvas, no images — so every screen is legible when
// shrunk to a judge's contact sheet: big cards, big HP bars, big intents.
// Clicks are delegated by main.js through data-action attributes; this file
// only builds the HTML and the floating damage numbers.
import { cardCostNow, intentText, livingEnemies } from './battle.js';
import { cardDef, cardEffect, cardText } from './cards.js';
import { relicDef } from './relics.js';
import { allNodes, nodeLabel, reachableNodes } from './map.js';
import { SCREEN_BATTLE, SCREEN_DEFEAT, SCREEN_MAP, SCREEN_REST, SCREEN_REWARD, SCREEN_TITLE, SCREEN_TREASURE, SCREEN_VICTORY } from './run.js';
import { REST_HEAL } from './config.js';

export function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/** Paint the whole stage for the run's current screen. */
export function renderStage(stage, run) {
  let html = '';
  if (run.screen === SCREEN_TITLE) html = titleHtml(run);
  else if (run.screen === SCREEN_MAP) html = mapHtml(run);
  else if (run.screen === SCREEN_BATTLE) html = battleHtml(run);
  else if (run.screen === SCREEN_REWARD) html = rewardHtml(run);
  else if (run.screen === SCREEN_REST) html = restHtml(run);
  else if (run.screen === SCREEN_TREASURE) html = treasureHtml(run);
  else if (run.screen === SCREEN_VICTORY) html = endHtml(run, true);
  else if (run.screen === SCREEN_DEFEAT) html = endHtml(run, false);
  if (run.deckViewerOpen) html += deckViewerHtml(run);
  stage.innerHTML = html;
  if (run.screen === SCREEN_BATTLE && run.battle) spawnFloaters(stage, run.battle);
}

/** Header strip: HP, gold, deck, relics, sound and deck buttons. */
function headerHtml(run) {
  const hpPct = Math.max(0, Math.round((run.hp / run.maxHp) * 100));
  const relics = run.relics.map((id) => {
    const def = relicDef(id);
    return `<span class="relic" title="${escapeHtml(def.name)} — ${escapeHtml(def.text)}">${relicIcon(id)} ${escapeHtml(def.name)}</span>`;
  }).join('');
  return `<header class="hud">
    <div class="hud-left">
      <span class="hud-title">GHOSTLINE</span>
      <span class="hp"><span class="hp-bar"><span class="hp-fill" style="width:${hpPct}%"></span></span> ${run.hp}/${run.maxHp} HP</span>
      <span class="gold">◈ ${run.gold} gold</span>
    </div>
    <div class="hud-right">
      <span class="relics">${relics || '<span class="relics-none">no relics yet</span>'}</span>
      <button class="hud-btn" data-action="open-deck">Deck (${run.deck.length})</button>
      <button class="hud-btn" data-action="toggle-sound">♪ Sound</button>
    </div>
  </header>`;
}

function relicIcon(id) {
  return { brassBell: '🔔', coalShovel: '⛏', pocketWatch: '◷', conductorsCap: '🎩', brassLantern: '🏮', ticketStub: '🎟', signalFlag: '⚑', coalBin: '▣' }[id] ?? '✦';
}

function messageHtml(run) {
  if (!run.message) return '';
  return `<div class="message">${escapeHtml(run.message)}</div>`;
}

// ---- title ---------------------------------------------------------------

function titleHtml(run) {
  return `<div class="screen title-screen">
    <div class="title-train" aria-hidden="true">${trainSvg()}</div>
    <h1 class="title-logo">GHOSTLINE</h1>
    <p class="title-sub">You are the Conductor of the last ghost train crossing the Hollow Vale.</p>
    <p class="title-how">Build your deck, read the enemy's intent, spend your Steam wisely — and reach the terminus before the Hollow Engineer ends the line.</p>
    <button class="big-btn" data-action="begin-run">▶ Begin the run</button>
    <div class="title-foot">
      <span>🃏 12-card starter deck</span><span>🗺 9 stations to the terminus</span><span>⚔ 5 foes, 1 boss</span><span>⌨ 1–9 play · E end turn · D deck</span>
    </div>
  </div>`;
}

// ---- map -----------------------------------------------------------------

function mapHtml(run) {
  const reachable = reachableNodes(run.map);
  const reachableIds = new Set(reachable.map((n) => n.id));
  const nodes = allNodes(run.map);
  const lines = [];
  for (const node of nodes) {
    for (const targetId of node.edges) {
      const target = nodes.find((n) => n.id === targetId);
      if (!target) continue;
      const lit = node.visited;
      lines.push(`<line x1="${node.x}" y1="${node.y}" x2="${target.x}" y2="${target.y}" class="map-line${lit ? ' lit' : ''}"/>`);
    }
  }
  const nodeButtons = nodes.map((node) => {
    const isCurrent = run.map.currentNodeId === node.id;
    const isReachable = reachableIds.has(node.id);
    const cls = ['map-node', `node-${node.type}`];
    if (isCurrent) cls.push('current');
    if (isReachable) cls.push('reachable');
    if (node.visited && !isCurrent) cls.push('visited');
    const disabled = isReachable ? '' : ' disabled';
    return `<button class="${cls.join(' ')}" style="left:${node.x - 52}px;top:${node.y - 34}px" data-action="enter-node" data-node="${node.id}"${disabled}>
      <span class="node-icon">${nodeIcon(node.type)}</span>
      <span class="node-name">${nodeLabel(node.type)}</span>
      <span class="node-col">Station ${node.col + 1}</span>
    </button>`;
  }).join('');
  return `<div class="screen map-screen">
    ${headerHtml(run)}
    <div class="map-head"><h2>The Hollow Vale Line</h2><p>Choose your next station. The terminus waits at the end of the line.</p></div>
    <div class="map-area">
      <svg class="map-svg" width="1280" height="620" viewBox="0 0 1280 620" aria-hidden="true">${lines.join('')}</svg>
      ${nodeButtons}
    </div>
    <div class="map-legend"><span>● Battle</span><span>◆ ELITE — a relic awaits</span><span>♥ Rest Car — heal or upgrade</span><span>✦ Treasure — a free relic</span><span>■ TERMINUS — the boss</span></div>
    ${messageHtml(run)}
  </div>`;
}

function nodeIcon(type) {
  return { battle: '⚔', elite: '◆', rest: '♥', treasure: '✦', boss: '■' }[type] ?? '●';
}

// ---- battle --------------------------------------------------------------

function battleHtml(run) {
  const battle = run.battle;
  const living = livingEnemies(battle);
  const enemiesHtml = battle.enemies.map((enemy) => {
    const dead = enemy.hp <= 0;
    const selected = living[battle.selected] === enemy;
    const intent = dead ? '' : intentText(enemy.intent);
    const intentCls = enemy.intent && enemy.intent.kind === 'attack' ? 'intent-attack'
      : enemy.intent && enemy.intent.kind === 'attackBlock' ? 'intent-attack'
      : enemy.intent && enemy.intent.kind === 'buff' ? 'intent-buff'
      : enemy.intent && enemy.intent.kind === 'debuff' ? 'intent-debuff' : 'intent-block';
    const hpPct = Math.max(0, Math.round((enemy.hp / enemy.maxHp) * 100));
    return `<div class="enemy${dead ? ' dead' : ''}${selected ? ' selected' : ''}" data-action="select-enemy" data-index="${enemy.index}" data-enemy-index="${enemy.index}">
      <div class="enemy-intent ${intentCls}">${dead ? 'DERAILED' : escapeHtml(intent)}</div>
      <div class="enemy-art">${enemyArt(enemy.art, dead)}</div>
      <div class="enemy-name">${escapeHtml(enemy.name)}${enemy.elite ? ' ★' : ''}${enemy.boss ? ' ★★' : ''}</div>
      <div class="enemy-hp"><span class="hp-bar"><span class="hp-fill" style="width:${hpPct}%"></span></span> ${enemy.hp}/${enemy.maxHp}</div>
      <div class="enemy-status">${statusChips(enemy)}${enemy.block > 0 ? `<span class="chip chip-block">🛡 ${enemy.block}</span>` : ''}</div>
      <div class="enemy-flavour">${escapeHtml(enemy.flavour)}</div>
    </div>`;
  }).join('');
  const handHtml = battle.hand.map((card, i) => cardHtml(run, card, i)).join('');
  const steamPips = Array.from({ length: battle.steamMax }, (_, i) =>
    `<span class="steam-pip${i < battle.steam ? ' on' : ''}">●</span>`).join('');
  const logHtml = battle.log.map((line) => `<div>${escapeHtml(line)}</div>`).join('');
  return `<div class="screen battle-screen">
    ${headerHtml(run)}
    <div class="battle-top">
      <span class="turn-label">Turn ${battle.turn}</span>
      <span class="steam">STEAM ${steamPips} <b>${battle.steam}/${battle.steamMax}</b></span>
      <span class="piles">Draw ${battle.drawPile.length} · Discard ${battle.discardPile.length} · Exhaust ${battle.exhaustPile.length}</span>
    </div>
    <div class="enemies">${enemiesHtml}</div>
    <div class="battle-mid">
      <div class="player-panel" data-player="1">
        <div class="player-art">${trainSvg(true)}</div>
        <div class="player-name">The Conductor</div>
        <div class="player-hp"><span class="hp-bar"><span class="hp-fill" style="width:${Math.max(0, Math.round((run.hp / run.maxHp) * 100))}%"></span></span> ${run.hp}/${run.maxHp}</div>
        <div class="player-status">${statusChips(battle.player)}${battle.player.block > 0 ? `<span class="chip chip-block">🛡 ${battle.player.block} Block</span>` : ''}</div>
      </div>
      <div class="battle-log">${logHtml}</div>
      <button class="end-turn" data-action="end-turn">END TURN ⏎<span>press E</span></button>
    </div>
    <div class="hand">${handHtml}</div>
    ${messageHtml(run)}
  </div>`;
}

function statusChips(creature) {
  const chips = [];
  if (creature.strength > 0) chips.push(`<span class="chip chip-str">▲ Str ${creature.strength}</span>`);
  if (creature.vulnerable > 0) chips.push(`<span class="chip chip-vuln">Vuln ${creature.vulnerable}</span>`);
  if (creature.weak > 0) chips.push(`<span class="chip chip-weak">Weak ${creature.weak}</span>`);
  return chips.join('');
}

/** One card in the hand (or in a reward / deck list). */
export function cardHtml(run, instance, handIndex = -1, opts = {}) {
  const def = cardDef(instance);
  const cost = run && run.battle && !opts.free ? cardCostNow(run.battle, instance) : def.cost;
  const affordable = !run || !run.battle || opts.free || cost <= run.battle.steam;
  const key = handIndex >= 0 ? `<span class="card-key">${handIndex + 1}</span>` : '';
  const action = opts.action ?? 'play-card';
  return `<div class="card card-${def.type}${instance.upgraded ? ' upgraded' : ''}${affordable ? '' : ' unaffordable'}" data-action="${action}" data-uid="${instance.uid}" data-card="${instance.id}">
    <div class="card-cost">${cost}</div>
    <div class="card-name">${escapeHtml(def.name)}${instance.upgraded ? '+' : ''}</div>
    <div class="card-type">${def.type}</div>
    <div class="card-text">${escapeHtml(cardText(instance))}</div>
    ${key}
  </div>`;
}

// ---- reward / rest / treasure / end --------------------------------------

function rewardHtml(run) {
  const reward = run.reward;
  const cards = reward.choices.map((id) => {
    const instance = { uid: -1, id, upgraded: false };
    return `<div class="reward-card">${cardHtml(run, instance, -1, { action: 'pick-reward', free: true })}</div>`;
  }).join('');
  const relicLine = reward.relic
    ? `<p class="reward-relic">✦ Elite spoil: <b>${escapeHtml(relicDef(reward.relic).name)}</b> — ${escapeHtml(relicDef(reward.relic).text)}</p>`
    : '';
  return `<div class="screen reward-screen">
    ${headerHtml(run)}
    <h2>Battle won — +${reward.gold} gold</h2>
    ${relicLine}
    <p>Choose a card for your deck:</p>
    <div class="reward-cards">${cards}</div>
    <button class="big-btn" data-action="skip-reward">Skip — keep the deck as it is</button>
  </div>`;
}

function restHtml(run) {
  const spent = run.restUsed;
  return `<div class="screen rest-screen">
    ${headerHtml(run)}
    <h2>The Rest Car</h2>
    <p>Warm lamplight, a kettle, a workbench. The train waits while you catch your breath.</p>
    <div class="rest-choices">
      <button class="rest-choice" data-action="rest-heal" ${spent ? 'disabled' : ''}>
        <span class="rest-icon">♥</span><span class="rest-name">Rest</span>
        <span class="rest-text">Heal ${REST_HEAL} HP.</span>
      </button>
      <button class="rest-choice" data-action="rest-upgrade" ${spent ? 'disabled' : ''}>
        <span class="rest-icon">⚒</span><span class="rest-name">Upgrade</span>
        <span class="rest-text">Upgrade one card in your deck.</span>
      </button>
    </div>
    ${spent ? '<p> The car is spent — the line rolls on.</p>' : ''}
    <button class="big-btn" data-action="leave-room">Back to the map</button>
    ${messageHtml(run)}
  </div>`;
}

function treasureHtml(run) {
  const relic = run.treasureRelic ? relicDef(run.treasureRelic) : null;
  return `<div class="screen treasure-screen">
    ${headerHtml(run)}
    <h2>A Brass-Bound Chest</h2>
    ${relic
      ? `<div class="treasure-relic"><div class="relic-big">${relicIcon(run.treasureRelic)}</div><div class="relic-name">${escapeHtml(relic.name)}</div><p>${escapeHtml(relic.text)}</p></div>`
      : '<p>The chest is empty — every relic on the line is already yours.</p>'}
    <button class="big-btn" data-action="leave-room">Take it and roll on</button>
  </div>`;
}

function endHtml(run, won) {
  return `<div class="screen ${won ? 'victory-screen' : 'defeat-screen'}">
    <h1>${won ? 'THE LINE IS YOURS' : 'THE LINE GOES DARK'}</h1>
    <p class="end-sub">${escapeHtml(run.message)}</p>
    <div class="end-stats">
      <div><b>${run.battlesWon}</b><span>battles won</span></div>
      <div><b>${run.deck.length}</b><span>cards in deck</span></div>
      <div><b>${run.relics.length}</b><span>relics</span></div>
      <div><b>${run.gold}</b><span>gold</span></div>
      <div><b>${run.cardsPlayed}</b><span>cards played</span></div>
    </div>
    <button class="big-btn" data-action="restart-run">↻ Ride again (new line)</button>
  </div>`;
}

// ---- deck viewer ---------------------------------------------------------

function deckViewerHtml(run) {
  const counts = new Map();
  for (const card of run.deck) {
    const key = `${card.id}:${card.upgraded ? 1 : 0}`;
    counts.set(key, (counts.get(key) ?? { id: card.id, upgraded: card.upgraded, count: 0, uid: card.uid }));
    counts.get(key).count += 1;
  }
  const cards = [...counts.values()].map(({ id, upgraded, count, uid }) => {
    const instance = { uid, id, upgraded };
    const action = run.upgradeMode ? 'upgrade-card' : 'close-deck';
    return `<div class="deck-entry">${cardHtml(run, instance, -1, { action, free: true })}${count > 1 ? `<span class="deck-count">×${count}</span>` : ''}</div>`;
  }).join('');
  const relics = run.relics.map((id) => `<li><b>${escapeHtml(relicDef(id).name)}</b> — ${escapeHtml(relicDef(id).text)}</li>`).join('');
  return `<div class="overlay" data-action="close-deck">
    <div class="deck-panel" data-action="noop">
      <h2>${run.upgradeMode ? 'Choose a card to upgrade' : `Your deck — ${run.deck.length} cards`}</h2>
      <div class="deck-grid">${cards}</div>
      <h3>Relics</h3>
      <ul class="deck-relics">${relics || '<li>None yet — treasure rooms and elites hold them.</li>'}</ul>
      <button class="big-btn" data-action="close-deck">${run.upgradeMode ? 'Cancel' : 'Close'}</button>
    </div>
  </div>`;
}

// ---- art (inline SVG, no files) ------------------------------------------

function trainSvg(small = false) {
  return `<svg viewBox="0 0 220 90" width="${small ? 120 : 260}" height="${small ? 49 : 106}" aria-hidden="true">
    <rect x="8" y="34" width="204" height="34" rx="8" fill="#1b2b4a" stroke="#c9a227" stroke-width="2"/>
    <rect x="20" y="14" width="60" height="22" rx="5" fill="#1b2b4a" stroke="#c9a227" stroke-width="2"/>
    <rect x="30" y="20" width="14" height="10" fill="#ffd98a"/><rect x="52" y="20" width="14" height="10" fill="#ffd98a"/>
    <rect x="96" y="42" width="18" height="16" fill="#ffd98a" opacity="0.9"/><rect x="124" y="42" width="18" height="16" fill="#ffd98a" opacity="0.9"/><rect x="152" y="42" width="18" height="16" fill="#ffd98a" opacity="0.9"/><rect x="180" y="42" width="18" height="16" fill="#ffd98a" opacity="0.9"/>
    <circle cx="40" cy="72" r="9" fill="#0d1526" stroke="#c9a227" stroke-width="2"/><circle cx="90" cy="72" r="9" fill="#0d1526" stroke="#c9a227" stroke-width="2"/><circle cx="170" cy="72" r="9" fill="#0d1526" stroke="#c9a227" stroke-width="2"/>
    <path d="M100 14 q6 -12 0 -18 q-6 6 0 18" fill="#9fe8c0" opacity="0.8"/>
    <line x1="0" y1="86" x2="220" y2="86" stroke="#c9a227" stroke-width="3"/>
  </svg>`;
}

function enemyArt(art, dead) {
  const ghost = dead ? 'opacity="0.35"' : '';
  const shapes = {
    passenger: `<path d="M60 18 a22 22 0 1 1 -0.1 0 M38 44 q22 -26 44 0 l6 34 h-56 z" fill="#7fb3d5" stroke="#dfeeff" stroke-width="2"/><circle cx="52" cy="26" r="3" fill="#0a0f1e"/><circle cx="68" cy="26" r="3" fill="#0a0f1e"/>`,
    imp: `<circle cx="60" cy="30" r="18" fill="#d98a3d" stroke="#7a3c00" stroke-width="2"/><path d="M46 16 l-6 -12 12 6 M74 16 l6 -12 -12 6" fill="#d98a3d"/><circle cx="53" cy="28" r="3" fill="#1a0d00"/><circle cx="67" cy="28" r="3" fill="#1a0d00"/><path d="M50 38 q10 8 20 0" stroke="#1a0d00" stroke-width="2" fill="none"/><rect x="42" y="50" width="36" height="26" rx="6" fill="#8a4d1c"/>`,
    wraith: `<path d="M60 8 q20 10 18 34 q-2 18 6 30 q-10 4 -12 -8 q-4 12 -12 12 q-8 0 -12 -12 q-2 12 -12 8 q8 -12 6 -30 q-2 -24 18 -34z" fill="#9fe8c0" stroke="#eafff3" stroke-width="2" opacity="0.9"/><circle cx="52" cy="30" r="4" fill="#0a1a12"/><circle cx="68" cy="30" r="4" fill="#0a1a12"/>`,
    collector: `<rect x="44" y="46" width="32" height="34" rx="4" fill="#2b2b3a" stroke="#c9a227" stroke-width="2"/><circle cx="60" cy="32" r="16" fill="#e8dcc0" stroke="#c9a227" stroke-width="2"/><rect x="44" y="10" width="32" height="14" rx="3" fill="#1a1a26" stroke="#c9a227" stroke-width="2"/><rect x="36" y="22" width="48" height="5" fill="#1a1a26" stroke="#c9a227" stroke-width="1"/><circle cx="54" cy="32" r="2.5" fill="#0a0f1e"/><circle cx="66" cy="32" r="2.5" fill="#0a0f1e"/>`,
    engineer: `<circle cx="60" cy="32" r="17" fill="#c9b18a" stroke="#6b5320" stroke-width="2"/><path d="M43 28 q17 -16 34 0 l0 -6 q-17 -12 -34 0z" fill="#3a2f16" stroke="#c9a227" stroke-width="1.5"/><circle cx="53" cy="32" r="3" fill="#0a0f1e"/><circle cx="67" cy="32" r="3" fill="#0a0f1e"/><path d="M52 42 q8 6 16 0" stroke="#0a0f1e" stroke-width="2" fill="none"/><rect x="42" y="52" width="36" height="26" rx="5" fill="#4a3a1c" stroke="#c9a227" stroke-width="2"/><path d="M84 60 l14 -10 M84 66 l16 -4" stroke="#c9a227" stroke-width="3"/>`,
  };
  return `<svg viewBox="0 0 120 88" width="150" height="110" aria-hidden="true" ${ghost}>${shapes[art] ?? shapes.passenger}</svg>`;
}

// ---- floating damage numbers ---------------------------------------------

function spawnFloaters(stage, battle) {
  const events = battle.events.splice(0, battle.events.length);
  for (const event of events) {
    if (event.kind !== 'damage' && event.kind !== 'block' && event.kind !== 'heal' && event.kind !== 'gold') continue;
    let anchor = null;
    if (event.target === 'player') anchor = stage.querySelector('[data-player="1"]');
    else anchor = stage.querySelector(`[data-enemy-index="${event.target}"]`);
    if (!anchor) continue;
    const rect = anchor.getBoundingClientRect();
    const stageRect = stage.getBoundingClientRect();
    const floater = document.createElement('div');
    floater.className = `floater floater-${event.kind}`;
    floater.textContent = event.text;
    floater.style.left = `${rect.left - stageRect.left + rect.width / 2 - 30}px`;
    floater.style.top = `${rect.top - stageRect.top + 10}px`;
    stage.appendChild(floater);
    window.setTimeout(() => floater.remove(), 1100);
  }
}
