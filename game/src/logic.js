// Emberwatch — pure tactics rules: state, movement, forecasts, combat.
// No DOM here, so the same rules can be simulated headlessly in Node.

import { COLS, ROWS, UNIT_TYPES, MISSIONS } from './config.js';

let nextId = 1;

export function makeUnit(type, x, y) {
  const t = UNIT_TYPES[type];
  return {
    id: nextId++, type, side: t.side, x, y,
    hp: t.hp, maxHp: t.hp, move: t.move, range: t.range,
    dmg: t.dmg, hit: t.hit, acted: false, moved: false, alive: true,
  };
}

export function createState(missionIndex) {
  const m = MISSIONS[missionIndex];
  const lanterns = [];
  m.terrain.forEach((row, y) => {
    [...row].forEach((ch, x) => { if (ch === 'L') lanterns.push({ x, y, hp: 14, maxHp: 14, lit: true }); });
  });
  return {
    missionIndex, mission: m, turn: 1, phase: 'player',
    units: [
      ...m.players.map(([t, x, y]) => makeUnit(t, x, y)),
      ...m.enemies.map(([t, x, y]) => makeUnit(t, x, y)),
    ],
    lanterns, log: ['The tide brings them in. Hold the light.'],
    selectedId: null, cursor: { x: 4, y: 3 }, outcome: null,
    spawnedWaves: new Set(),
  };
}

export const key = (x, y) => x + ',' + y;
export const inBoard = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const tileAt = (state, x, y) => (inBoard(x, y) ? state.mission.terrain[y][x] : '~');
export const unitAt = (state, x, y) => state.units.find(u => u.alive && u.x === x && u.y === y) || null;
export const lanternAt = (state, x, y) => state.lanterns.find(l => l.x === x && l.y === y) || null;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function terrainCost(ch) {
  if (ch === '~' || ch === '^' || ch === 'L') return Infinity;
  if (ch === 'r') return 2;
  return 1;
}

// A tile glows if any lit lantern is within reach — light is the core resource.
export function isLit(state, x, y) {
  return state.lanterns.some(l => l.lit && Math.hypot(l.x - x, l.y - y) <= 2.6);
}

// Dijkstra over terrain costs; occupied tiles block both passing and stopping.
export function moveRange(state, unit) {
  const best = new Map([[key(unit.x, unit.y), 0]]);
  const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (!inBoard(x, y)) continue;
      const step = terrainCost(tileAt(state, x, y));
      if (!isFinite(step)) continue;
      const occupant = unitAt(state, x, y);
      if (occupant && occupant.id !== unit.id) continue;
      const cost = cur.cost + step;
      if (cost > unit.move) continue;
      if (cost < (best.get(key(x, y)) ?? Infinity)) {
        best.set(key(x, y), cost);
        queue.push({ x, y, cost });
      }
    }
  }
  best.delete(key(unit.x, unit.y));
  return best;
}

// High rocks block ranged throws; melee always connects tile to tile.
export function lineBlocked(state, a, b) {
  const steps = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y));
  for (let i = 1; i < steps; i++) {
    const x = Math.round(a.x + (b.x - a.x) * i / steps);
    const y = Math.round(a.y + (b.y - a.y) * i / steps);
    if (tileAt(state, x, y) === '^') return true;
  }
  return false;
}

export function attackTargets(state, unit) {
  return state.units.filter(u =>
    u.alive && u.side !== unit.side &&
    dist(unit, u) <= unit.range &&
    (unit.range === 1 || !lineBlocked(state, unit, u)));
}

// The forecast the player reads before committing — every modifier named.
export function forecast(state, attacker, defender) {
  const notes = [];
  let hit = attacker.hit;
  let dmg = attacker.dmg;
  if (isLit(state, defender.x, defender.y)) {
    if (attacker.side === 'player') { hit += 10; notes.push('lantern light +10 hit'); }
    else { dmg -= 2; notes.push('lantern light -2 dmg'); }
  } else if (defender.type === 'shade') {
    hit -= 20; notes.push('shade in darkness -20 hit');
  }
  if (tileAt(state, defender.x, defender.y) === 'o') { hit -= 15; notes.push('low rocks cover -15 hit'); }
  if (tileAt(state, defender.x, defender.y) === 'f' && !isLit(state, defender.x, defender.y)) {
    hit -= 20; notes.push('fog bank -20 hit');
  }
  if (attacker.type === 'scout' && tileAt(state, attacker.x, attacker.y) === 'o') {
    dmg += 2; notes.push('scout strikes from cover +2 dmg');
  }
  // Flanking: an ally already pressed against the defender splits its guard,
  // so positioning a second unit beside the target pays off for both sides.
  const flanked = state.units.some(u =>
    u.alive && u.side === attacker.side && u.id !== attacker.id && dist(u, defender) === 1);
  if (flanked) { hit += 15; dmg += 2; notes.push('flanked by ally +15 hit, +2 dmg'); }
  return { hit: Math.max(5, Math.min(100, hit)), dmg: Math.max(1, dmg), notes, flanked };
}

export function applyAttack(state, attacker, defender, rng = Math.random) {
  const f = forecast(state, attacker, defender);
  const roll = Math.floor(rng() * 100);
  const events = [];
  if (roll < f.hit) {
    defender.hp -= f.dmg;
    events.push({ kind: 'hit', unit: defender, amount: f.dmg, text: '-' + f.dmg });
    if (attacker.type === 'oilhand') {
      for (const u of state.units) {
        if (u.alive && u.side === 'enemy' && u.id !== defender.id && dist(u, defender) === 1) {
          u.hp -= 3;
          events.push({ kind: 'splash', unit: u, amount: 3, text: '-3 splash' });
        }
      }
    }
  } else {
    const why = f.notes.find(n => n.includes('cover')) ? 'cover'
      : f.notes.find(n => n.includes('fog')) ? 'fog'
      : f.notes.find(n => n.includes('darkness')) ? 'darkness' : 'luck';
    events.push({ kind: 'miss', unit: defender, amount: 0, text: 'MISS — ' + why });
  }
  for (const u of state.units) if (u.alive && u.hp <= 0) { u.alive = false; u.hp = 0; }
  attacker.acted = true;
  return { forecast: f, roll, events };
}

export function checkOutcome(state) {
  const players = state.units.filter(u => u.alive && u.side === 'player').length;
  const enemies = state.units.filter(u => u.alive && u.side === 'enemy').length;
  const lit = state.lanterns.filter(l => l.lit).length;
  if (enemies === 0) state.outcome = 'won';
  else if (players === 0 || lit === 0) state.outcome = 'lost';
  return state.outcome;
}

export function startPlayerTurn(state) {
  state.turn += 1;
  state.phase = 'player';
  for (const u of state.units) if (u.side === 'player') { u.acted = false; u.moved = false; }
  for (const wave of state.mission.reinforcements) {
    if (wave.turn === state.turn && !state.spawnedWaves.has(wave.turn)) {
      state.spawnedWaves.add(wave.turn);
      for (const [t, x, y] of wave.spawns) {
        if (!unitAt(state, x, y)) state.units.push(makeUnit(t, x, y));
      }
      state.log.push('More wraiths climb from the sea!');
    }
  }
}

export function turnOrder(state) {
  const alive = state.units.filter(u => u.alive);
  const ready = alive.filter(u => u.side === state.phase && !u.acted);
  const done = alive.filter(u => !(u.side === state.phase && !u.acted));
  return [...ready, ...done];
}
