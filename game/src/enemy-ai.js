// Emberwatch — wraith AI: each enemy picks the move+attack that hurts most,
// preferring wounded keepers, then lanterns, then closing the distance.

import { moveRange, attackTargets, forecast, dist, isLit, key } from './logic.js';

function scoreTarget(state, enemy, target) {
  const f = forecast(state, enemy, target);
  let score = f.dmg * f.hit / 100;
  if (target.hp <= f.dmg) score += 12;              // finish the wounded
  if (target.type === 'keeper') score += 2;         // hunt the light-keeper
  if (isLit(state, enemy.x, enemy.y)) score -= 1;   // wraiths dislike the glow
  return score;
}

// Returns { moveTo:{x,y}|null, target:unit|null, lantern:object|null }
export function planEnemyAction(state, enemy) {
  const reachable = moveRange(state, enemy);
  const spots = [{ x: enemy.x, y: enemy.y }, ...[...reachable.keys()].map(k => {
    const [x, y] = k.split(',').map(Number);
    return { x, y };
  })];
  const home = { x: enemy.x, y: enemy.y };
  let best = null;

  for (const spot of spots) {
    enemy.x = spot.x; enemy.y = spot.y;
    for (const target of attackTargets(state, enemy)) {
      const score = scoreTarget(state, enemy, target) + 20;
      if (!best || score > best.score) best = { score, moveTo: spot, target, lantern: null };
    }
    // Wraiths adjacent to a lit lantern may snuff it instead of chasing crew.
    for (const lantern of state.lanterns) {
      if (lantern.lit && dist(enemy, lantern) === 1) {
        const score = 16 + (state.lanterns.filter(l => l.lit).length === 1 ? 14 : 0);
        if (!best || score > best.score) best = { score, moveTo: spot, target: null, lantern };
      }
    }
  }
  enemy.x = home.x; enemy.y = home.y;
  if (best) return best;

  // Nothing in reach: advance toward the nearest keeper or lit lantern.
  const goals = [
    ...state.units.filter(u => u.alive && u.side === 'player'),
    ...state.lanterns.filter(l => l.lit),
  ];
  let bestSpot = home, bestDist = Infinity;
  for (const spot of spots) {
    const d = Math.min(...goals.map(g => dist(spot, g)));
    const litPenalty = isLit(state, spot.x, spot.y) ? 0.4 : 0;
    if (d + litPenalty < bestDist) { bestDist = d + litPenalty; bestSpot = spot; }
  }
  return { moveTo: bestSpot, target: null, lantern: null };
}

export function snuffLantern(state, enemy, lantern) {
  lantern.hp -= enemy.dmg;
  if (lantern.hp <= 0) { lantern.hp = 0; lantern.lit = false; }
  enemy.acted = true;
  return lantern.lit ? 'The lantern gutters but holds!' : 'A lantern goes dark!';
}
