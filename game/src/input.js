// input.js: keyboard play. Number keys play the card in that hand slot,
// E (or Space) ends the turn, D opens the deck, Esc closes overlays, Enter
// confirms on the title and reward screens. Clicks are handled by render.js
// through data-action attributes on #stage.
export const ACTION_END_TURN = 'end-turn';
export const ACTION_DECK = 'deck';
export const ACTION_CLOSE = 'close';
export const ACTION_CONFIRM = 'confirm';

/** Register the key handler; `onAction(action, index)` receives every action. */
export function createInput(onAction) {
  function onKey(event) {
    if (event.repeat) return;
    const key = event.key;
    if (key >= '1' && key <= '9') {
      onAction('play', Number(key) - 1);
      event.preventDefault();
      return;
    }
    if (key === '0') {
      onAction('play', 9);
      event.preventDefault();
      return;
    }
    if (key === 'e' || key === 'E' || key === ' ') {
      onAction(ACTION_END_TURN, -1);
      event.preventDefault();
      return;
    }
    if (key === 'd' || key === 'D') {
      onAction(ACTION_DECK, -1);
      return;
    }
    if (key === 'Escape') {
      onAction(ACTION_CLOSE, -1);
      return;
    }
    if (key === 'Enter') {
      onAction(ACTION_CONFIRM, -1);
      return;
    }
  }
  window.addEventListener('keydown', onKey);
  return () => window.removeEventListener('keydown', onKey);
}
