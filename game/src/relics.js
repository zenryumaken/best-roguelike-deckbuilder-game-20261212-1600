// relics.js: the treasures of the line. A relic is a name, a line of text and
// hooks battle.js and run.js call at the right moment. Relics are the long
// memory of a run: they make the same deck play differently next battle.
export const RELICS = {
  brassBell: {
    name: 'Brass Bell',
    text: 'At battle start, all enemies gain 1 Vulnerable.',
    onBattleStart(battle) {
      for (const enemy of battle.enemies) enemy.vulnerable += 1;
    },
  },
  coalShovel: {
    name: 'Coal Shovel',
    text: 'At battle start, gain 1 Steam.',
    onBattleStart(battle) {
      battle.steam += 1;
    },
  },
  pocketWatch: {
    name: 'Pocket Watch',
    text: 'Draw 1 extra card each turn.',
    extraDraw: 1,
  },
  conductorsCap: {
    name: "Conductor's Cap",
    text: 'Heal 3 HP after each battle.',
    onBattleWon(run) {
      run.hp = Math.min(run.maxHp, run.hp + 3);
    },
  },
  brassLantern: {
    name: 'Brass Lantern',
    text: 'Start each battle with 6 Block.',
    onBattleStart(battle) {
      battle.player.block += 6;
    },
  },
  ticketStub: {
    name: 'Ticket Stub',
    text: 'Gain 12 gold after each battle.',
    onBattleWon(run) {
      run.gold += 12;
    },
  },
  signalFlag: {
    name: 'Signal Flag',
    text: 'Gain 1 Strength at the start of each battle.',
    onBattleStart(battle) {
      battle.player.strength += 1;
    },
  },
  coalBin: {
    name: 'Coal Bin',
    text: 'Your Steam refills to 4 each turn.',
    steamPerTurn: 4,
  },
};

/** Every relic id, for treasure rooms and elite rewards. */
export const ALL_RELIC_IDS = Object.keys(RELICS);

/** The relic definition, or undefined for an unknown id. */
export function relicDef(id) {
  return RELICS[id];
}
