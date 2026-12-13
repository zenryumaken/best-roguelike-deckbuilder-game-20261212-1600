// map.js: the train line across the Hollow Vale. Nine columns of stations —
// battles, an elite, rest cars and treasure — ending at the boss terminus.
// A node knows its column, row, type and which next-column nodes it reaches,
// so the player always sees the road ahead and chooses it.
//
// Layout (columns 0..7, then the boss at 8):
//   0 battle · 1 battle · 2 battle/rest · 3 battle/elite · 4 battle/rest/treasure
//   5 battle/elite · 6 rest/battle · 7 battle/treasure · 8 BOSS
import { MAP_COLUMNS } from './config.js';
import { pickDistinct, shuffle } from './random.js';

const COLUMN_TYPES = [
  ['battle'],
  ['battle', 'battle'],
  ['battle', 'rest'],
  ['battle', 'elite'],
  ['battle', 'rest', 'treasure'],
  ['battle', 'elite'],
  ['rest', 'battle'],
  ['battle', 'treasure'],
];

const ROW_Y = [150, 330, 510];
const COL_X = (col) => 150 + col * 128;

/** Build a fresh map from the run's rng. */
export function createMap(rng) {
  const columns = [];
  for (let col = 0; col < MAP_COLUMNS - 1; col += 1) {
    const types = COLUMN_TYPES[col];
    const rows = pickDistinct(rng, [0, 1, 2], types.length);
    const nodes = types.map((type, i) => ({
      id: `c${col}r${rows[i]}`,
      col,
      row: rows[i],
      type,
      x: COL_X(col),
      y: ROW_Y[rows[i]],
      edges: [],
      visited: false,
    }));
    columns.push(nodes);
  }
  // The terminus: one boss node, row 1, every column-7 node reaches it.
  const boss = {
    id: 'boss', col: MAP_COLUMNS - 1, row: 1, type: 'boss',
    x: COL_X(MAP_COLUMNS - 1), y: ROW_Y[1], edges: [], visited: false,
  };
  columns.push([boss]);

  // Edges: each node reaches the next column's nodes within one row, and every
  // node gets at least one incoming edge so no station is stranded.
  for (let col = 0; col < MAP_COLUMNS - 1; col += 1) {
    const here = columns[col];
    const next = columns[col + 1];
    for (const node of here) {
      const targets = next.filter((n) => Math.abs(n.row - node.row) <= 1);
      node.edges = (targets.length > 0 ? targets : [nearestRow(next, node.row)])
        .map((n) => n.id);
    }
    for (const node of next) {
      const hasIncoming = here.some((n) => n.edges.includes(node.id));
      if (!hasIncoming) {
        const from = nearestRow(here, node.row);
        if (!from.edges.includes(node.id)) from.edges.push(node.id);
      }
    }
  }
  return { columns, currentCol: -1, currentNodeId: null };
}

function nearestRow(nodes, row) {
  let best = nodes[0];
  for (const node of nodes) {
    if (Math.abs(node.row - row) < Math.abs(best.row - row)) best = node;
  }
  return best;
}

/** All nodes in one flat list, in column order. */
export function allNodes(map) {
  return map.columns.flat();
}

/** Find a node by id. */
export function findNode(map, id) {
  return allNodes(map).find((n) => n.id === id);
}

/** The nodes the player may travel to next: column 0 when the run starts, else
 *  the edges out of the current node. */
export function reachableNodes(map) {
  if (map.currentCol < 0) return map.columns[0];
  const current = findNode(map, map.currentNodeId);
  if (!current) return [];
  return current.edges.map((id) => findNode(map, id)).filter(Boolean);
}

/** The label a node shows on the map. */
export function nodeLabel(type) {
  return {
    battle: 'Battle',
    elite: 'ELITE',
    rest: 'Rest Car',
    treasure: 'Treasure',
    boss: 'TERMINUS',
  }[type] ?? type;
}
