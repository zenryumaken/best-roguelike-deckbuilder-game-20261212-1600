// enemies.js: the things riding the Hollow Vale line. Each enemy is a name, an
// HP range, a short line of flavour, an art key render.js draws, and a pattern:
// the intents it cycles through, one per turn, shown to the player BEFORE it
// acts so every turn is a planning problem.
//
// Intent kinds:
//   attack      — deal `amount` damage (`hits` times when set)
//   attackBlock — deal `amount` damage and gain `block` Block
//   block       — gain `block` Block
//   buff        — gain `strength` Strength
//   debuff      — apply `vulnerable` Vulnerable and/or `weak` Weak to the player
export const ENEMIES = {
  passenger: {
    name: 'Ticketless Passenger', hp: [30, 36], art: 'passenger',
    flavour: 'It never bought a ticket. It never will.',
    pattern: [
      { kind: 'attack', amount: 7 },
      { kind: 'debuff', weak: 1 },
      { kind: 'attack', amount: 9 },
    ],
  },
  coalImp: {
    name: 'Coal Imp', hp: [24, 28], art: 'imp',
    flavour: 'Small, sooty, and quick with a shovel.',
    pattern: [
      { kind: 'attack', amount: 4, hits: 2 },
      { kind: 'buff', strength: 2 },
      { kind: 'attack', amount: 6 },
    ],
  },
  wraith: {
    name: 'Signal Wraith', hp: [36, 41], art: 'wraith',
    flavour: 'A signalman who missed his last stop.',
    pattern: [
      { kind: 'attack', amount: 9 },
      { kind: 'debuff', vulnerable: 2 },
      { kind: 'attackBlock', amount: 7, block: 6 },
    ],
  },
  collector: {
    name: 'The Fare Collector', hp: [60, 66], art: 'collector', elite: true,
    flavour: 'ELITE — Every fare is collected. Eventually.',
    pattern: [
      { kind: 'attack', amount: 11 },
      { kind: 'attackBlock', amount: 6, block: 10 },
      { kind: 'buff', strength: 3 },
      { kind: 'attack', amount: 13 },
    ],
  },
  engineer: {
    name: 'The Hollow Engineer', hp: [96, 102], art: 'engineer', boss: true,
    flavour: 'BOSS — He built this line. He will not let it end.',
    pattern: [
      { kind: 'attack', amount: 15 },
      { kind: 'attackBlock', amount: 7, block: 12 },
      { kind: 'debuff', vulnerable: 2, weak: 1 },
      { kind: 'buff', strength: 2 },
      { kind: 'attack', amount: 17 },
    ],
  },
};

/** Which enemies a normal battle can hold, by how deep into the line you are. */
export function normalEncounter(rng, column) {
  const { pickOne } = { pickOne: (r, xs) => xs[Math.floor(r() * xs.length)] };
  const solo = ['passenger', 'coalImp', 'wraith'];
  const pairs = [['coalImp', 'passenger'], ['wraith', 'passenger'], ['coalImp', 'wraith']];
  if (column >= 2 && rng() < 0.55) return pickOne(rng, pairs);
  return [pickOne(rng, solo)];
}

/** An elite room always holds the Fare Collector, sometimes with an Imp. */
export function eliteEncounter(rng) {
  return rng() < 0.5 ? ['collector', 'coalImp'] : ['collector'];
}

/** The terminus holds one enemy: the Hollow Engineer. */
export function bossEncounter() {
  return ['engineer'];
}
