// main.js: boot and the one loop. The game is DOM, so there is no frame loop:
// every action mutates the run, then renderStage repaints it. Input arrives
// as clicks (delegated through data-action) and keys (input.js).
//
// ?seed=N fixes the run. ?shot=cover|map|boss|deck (with &seed=N) stages that
// scene instead of starting the game, paints it twice and sets
// window.__shotReady — the screenshot harness waits for that flag.
import { VIEW_H, VIEW_W } from './config.js';
import { createRun, beginRun, enterNode, leaveRoom, onBattleWon, pickRewardCard, restHeal, restUpgradeOpen, restartRun, upgradeCard, SCREEN_BATTLE, SCREEN_MAP, SCREEN_REST, SCREEN_REWARD, SCREEN_TITLE } from './run.js';
import { endTurn, livingEnemies, playCard } from './battle.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { renderStage } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const stage = document.getElementById('stage');
const status = document.getElementById('status');
const audio = createAudio();
let run = shot ? stageShot(shot, seed) : createRun(seed);

// Debug hook for local play-testing (read-only state, never used by the game).
window.__ghostline = { get run() { return run; } };

function fitStage() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  stage.style.transform = `scale(${scale})`;
}
window.addEventListener('resize', fitStage);
fitStage();

function announce(message) {
  status.textContent = message;
}

function repaint() {
  renderStage(stage, run);
}

function afterBattleCheck() {
  if (!run.battle) return;
  if (run.battle.over === 'victory') {
    audio.victory();
    const result = onBattleWon(run);
    announce(result.boss ? 'Victory! The Hollow Engineer is derailed.' : `Victory! +${result.gold} gold. Choose a card.`);
  } else if (run.battle.over === 'defeat') {
    audio.defeat();
    run.screen = 'defeat';
    run.message = 'The Conductor falls. The line goes dark — but the train always leaves again at midnight.';
    announce('Defeat. The run is over.');
  }
}

/** Every click in the stage, routed by data-action. */
function onClick(event) {
  const target = event.target.closest('[data-action]');
  if (!target) return;
  const action = target.dataset.action;
  audio.unlock();
  if (action === 'noop') return;
  run.message = '';
  switch (action) {
    case 'begin-run': {
      beginRun(run);
      announce('The run begins. Choose your first station.');
      break;
    }
    case 'enter-node': {
      const result = enterNode(run, target.dataset.node);
      if (!result.ok) {
        run.message = result.reason;
        audio.block();
      } else if (run.screen === SCREEN_BATTLE) {
        announce(`Battle! ${run.battle.enemies.map((e) => e.name).join(' and ')} block the line.`);
      }
      break;
    }
    case 'select-enemy': {
      if (run.screen !== SCREEN_BATTLE || !run.battle) break;
      const index = Number(target.dataset.index);
      const living = livingEnemies(run.battle);
      const pos = living.findIndex((e) => e.index === index);
      if (pos >= 0) run.battle.selected = pos;
      break;
    }
    case 'play-card': {
      if (run.screen !== SCREEN_BATTLE || !run.battle) break;
      const uid = Number(target.dataset.uid);
      const before = run.battle.events.length;
      const result = playCard(run.battle, run, uid, run.battle.selected);
      if (result.ok) {
        run.cardsPlayed += 1;
        audio.card();
        if (run.battle.events.length > before) audio.hit();
      } else {
        run.message = result.reason;
        audio.block();
      }
      afterBattleCheck();
      break;
    }
    case 'end-turn': {
      if (run.screen !== SCREEN_BATTLE || !run.battle) break;
      endTurn(run.battle, run);
      audio.draw();
      afterBattleCheck();
      break;
    }
    case 'pick-reward': {
      pickRewardCard(run, target.dataset.card);
      audio.gold();
      break;
    }
    case 'skip-reward': {
      pickRewardCard(run, null);
      break;
    }
    case 'rest-heal': {
      const result = restHeal(run);
      if (!result.ok) run.message = result.reason;
      else audio.gold();
      break;
    }
    case 'rest-upgrade': {
      restUpgradeOpen(run);
      break;
    }
    case 'upgrade-card': {
      const result = upgradeCard(run, Number(target.dataset.uid));
      if (!result.ok) run.message = result.reason;
      else audio.card();
      break;
    }
    case 'leave-room': {
      leaveRoom(run);
      break;
    }
    case 'open-deck': {
      run.deckViewerOpen = true;
      break;
    }
    case 'close-deck': {
      run.deckViewerOpen = false;
      run.upgradeMode = false;
      break;
    }
    case 'toggle-sound': {
      const muted = audio.toggleMute();
      run.message = muted ? 'Sound off.' : 'Sound on.';
      break;
    }
    case 'restart-run': {
      run = restartRun(run);
      window.__ghostline = { get run() { return run; } };
      announce('A new line. A new run.');
      break;
    }
    default:
      break;
  }
  repaint();
}
stage.addEventListener('click', onClick);

/** Keyboard: number keys play hand cards, E ends the turn, D opens the deck. */
createInput((action, index) => {
  audio.unlock();
  if (action === 'play') {
    if (run.screen !== SCREEN_BATTLE || !run.battle) return;
    const card = run.battle.hand[index];
    if (!card) return;
    run.message = '';
    const result = playCard(run.battle, run, card.uid, run.battle.selected);
    if (result.ok) {
      run.cardsPlayed += 1;
      audio.card();
    } else {
      run.message = result.reason;
      audio.block();
    }
    afterBattleCheck();
    repaint();
    return;
  }
  if (action === 'end-turn') {
    if (run.screen !== SCREEN_BATTLE || !run.battle) return;
    run.message = '';
    endTurn(run.battle, run);
    audio.draw();
    afterBattleCheck();
    repaint();
    return;
  }
  if (action === 'deck') {
    if (run.screen === SCREEN_TITLE) return;
    run.deckViewerOpen = !run.deckViewerOpen;
    if (!run.deckViewerOpen) run.upgradeMode = false;
    repaint();
    return;
  }
  if (action === 'close') {
    if (run.deckViewerOpen) {
      run.deckViewerOpen = false;
      run.upgradeMode = false;
      repaint();
    }
    return;
  }
  if (action === 'confirm') {
    if (run.screen === SCREEN_TITLE) {
      beginRun(run);
      repaint();
    }
  }
});

function runShot(name) {
  let painted = 0;
  function paint() {
    repaint();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

if (shot) runShot(shot);
else repaint();
