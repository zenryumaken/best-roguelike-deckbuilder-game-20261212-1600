// cards.js: every card in GHOSTLINE, as data. A card is a name, a Steam cost, a
// type (attack / skill / power) and an effect object battle.js knows how to
// apply; `up` is the upgraded effect. Nothing here touches the DOM, so the
// battle rules can be simulated headlessly in Node.
//
// Effect fields:
//   damage  — damage to the target (or to ALL enemies when aoe is set)
//   block, draw, steam, strength, heal, gold — applied to the player
//   vulnerable, weak — statuses applied to the target
//   selfHp  — HP the player loses (the price of Derail)
//   aoe     — damage hits every living enemy
//   cheapIfAttacking — this card costs 0 while its target intends to attack
//   exhaust — the card is exhausted for the rest of the battle (powers)
export const CARDS = {
  shovelCoal: {
    name: 'Shovel Coal', cost: 0, type: 'skill',
    text: 'Gain 2 Steam.',
    effect: { steam: 2 }, up: { steam: 3 },
  },
  pullBrake: {
    name: 'Pull the Brake', cost: 1, type: 'skill',
    text: 'Gain 7 Block.',
    effect: { block: 7 }, up: { block: 10 },
  },
  whistle: {
    name: 'Sound the Whistle', cost: 1, type: 'attack',
    text: 'Deal 6 damage. Draw 1 card.',
    effect: { damage: 6, draw: 1 }, up: { damage: 9, draw: 1 },
  },
  ticketPunch: {
    name: 'Ticket Punch', cost: 1, type: 'attack',
    text: 'Deal 8 damage. Costs 0 if the enemy intends to attack.',
    effect: { damage: 8, cheapIfAttacking: true }, up: { damage: 11, cheapIfAttacking: true },
  },
  stoke: {
    name: 'Stoke the Furnace', cost: 1, type: 'power',
    text: 'Gain 2 Strength. Exhaust.',
    effect: { strength: 2, exhaust: true }, up: { strength: 3, exhaust: true },
  },
  coupling: {
    name: 'Coupling', cost: 1, type: 'skill',
    text: 'Apply 2 Vulnerable.',
    effect: { vulnerable: 2 }, up: { vulnerable: 3 },
  },
  derail: {
    name: 'Derail', cost: 2, type: 'attack',
    text: 'Deal 18 damage. Lose 4 HP.',
    effect: { damage: 18, selfHp: -4 }, up: { damage: 24, selfHp: -4 },
  },
  nightMail: {
    name: 'Night Mail', cost: 1, type: 'skill',
    text: 'Draw 2 cards. Gain 6 gold.',
    effect: { draw: 2, gold: 6 }, up: { draw: 3, gold: 6 },
  },
  coalToss: {
    name: 'Coal Toss', cost: 1, type: 'attack',
    text: 'Deal 5 damage.',
    effect: { damage: 5 }, up: { damage: 8 },
  },
  oilWheels: {
    name: 'Oil the Wheels', cost: 0, type: 'skill',
    text: 'Draw 1 card.',
    effect: { draw: 1 }, up: { draw: 2 },
  },
  lanternSwing: {
    name: 'Lantern Swing', cost: 1, type: 'attack',
    text: 'Deal 4 damage. Apply 1 Weak.',
    effect: { damage: 4, weak: 1 }, up: { damage: 7, weak: 1 },
  },
  emergencyBrake: {
    name: 'Emergency Brake', cost: 2, type: 'skill',
    text: 'Gain 14 Block.',
    effect: { block: 14 }, up: { block: 18 },
  },
  whistleBlast: {
    name: 'Whistle Blast', cost: 2, type: 'attack',
    text: 'Deal 7 damage to ALL enemies.',
    effect: { damage: 7, aoe: true }, up: { damage: 10, aoe: true },
  },
  inspector: {
    name: 'Ticket Inspector', cost: 1, type: 'attack',
    text: 'Deal 5 damage. Gain 4 gold.',
    effect: { damage: 5, gold: 4 }, up: { damage: 8, gold: 6 },
  },
  greaseAxle: {
    name: 'Grease the Axle', cost: 0, type: 'skill',
    text: 'Gain 3 Block. Draw 1 card.',
    effect: { block: 3, draw: 1 }, up: { block: 5, draw: 1 },
  },
  signalFlare: {
    name: 'Signal Flare', cost: 1, type: 'skill',
    text: 'Apply 3 Vulnerable. Deal 3 damage.',
    effect: { vulnerable: 3, damage: 3 }, up: { vulnerable: 4, damage: 5 },
  },
  phantomFare: {
    name: 'Phantom Fare', cost: 2, type: 'attack',
    text: 'Deal 12 damage. Heal 4 HP.',
    effect: { damage: 12, heal: 4 }, up: { damage: 16, heal: 6 },
  },
  lastCarriage: {
    name: 'Last Carriage', cost: 0, type: 'attack',
    text: 'Deal 3 damage. Draw 1 card.',
    effect: { damage: 3, draw: 1 }, up: { damage: 5, draw: 1 },
  },
};

/** The twelve cards a new Conductor starts with. */
export const STARTER_DECK = [
  'shovelCoal', 'pullBrake', 'pullBrake', 'whistle', 'ticketPunch',
  'coalToss', 'coalToss', 'oilWheels', 'lanternSwing', 'greaseAxle',
  'lastCarriage', 'nightMail',
];

/** Every card id, for reward pools and the deck viewer. */
export const ALL_CARD_IDS = Object.keys(CARDS);

let uidCounter = 1;

/** A card instance in a deck: its definition id, an upgrade flag and a uid. */
export function makeCardInstance(id, upgraded = false) {
  return { uid: uidCounter, id, upgraded };
}

/** Fresh uids after a reload (the counter is per page load, so keep it moving). */
export function nextUid() {
  uidCounter += 1;
  return uidCounter;
}

export function cardDef(instance) {
  return CARDS[instance.id];
}

/** The effect object that applies: the upgraded one when upgraded. */
export function cardEffect(instance) {
  const def = CARDS[instance.id];
  return instance.upgraded ? def.up : def.effect;
}

/** The text shown on the card: the upgraded numbers, written out in full. */
export function cardText(instance) {
  const def = CARDS[instance.id];
  if (!instance.upgraded) return def.text;
  return upgradedText(instance.id);
}

function upgradedText(id) {
  const texts = {
    shovelCoal: 'Gain 3 Steam.',
    pullBrake: 'Gain 10 Block.',
    whistle: 'Deal 9 damage. Draw 1 card.',
    ticketPunch: 'Deal 11 damage. Costs 0 if the enemy intends to attack.',
    stoke: 'Gain 3 Strength. Exhaust.',
    coupling: 'Apply 3 Vulnerable.',
    derail: 'Deal 24 damage. Lose 4 HP.',
    nightMail: 'Draw 3 cards. Gain 6 gold.',
    coalToss: 'Deal 8 damage.',
    oilWheels: 'Draw 2 cards.',
    lanternSwing: 'Deal 7 damage. Apply 1 Weak.',
    emergencyBrake: 'Gain 18 Block.',
    whistleBlast: 'Deal 10 damage to ALL enemies.',
    inspector: 'Deal 8 damage. Gain 6 gold.',
    greaseAxle: 'Gain 5 Block. Draw 1 card.',
    signalFlare: 'Apply 4 Vulnerable. Deal 5 damage.',
    phantomFare: 'Deal 16 damage. Heal 6 HP.',
    lastCarriage: 'Deal 5 damage. Draw 1 card.',
  };
  return texts[id] ?? CARDS[id].text;
}
