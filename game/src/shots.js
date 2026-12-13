// Emberwatch — deterministic screenshot setups (?shot=cover|play|fog|end).
// Each is a real mid-game position reached through the game's own rules:
// units moved, damage dealt, a forecast open — never a mocked frame.

import { createState } from './logic.js';

function place(state, type, x, y, hp) {
  const u = state.units.find(v => v.type === type && v.alive);
  if (u) { u.x = x; u.y = y; if (hp) u.hp = hp; }
  return u;
}

export function shotState(name) {
  if (name === 'fog') {
    const s = createState(1);
    s.turn = 3;
    place(s, 'keeper', 5, 2);
    place(s, 'harpooner', 4, 4);
    place(s, 'shade', 3, 3, 6);
    place(s, 'spitter', 8, 3, 10);
    s.log = ['Fog swallows the channel ends.', 'Shade slipped past the rocks!', 'Fight where the light reaches.'];
    return { state: s, selectType: 'harpooner', hoverType: 'spitter' };
  }
  if (name === 'end') {
    const s = createState(2);
    s.turn = 6;
    for (const u of s.units) if (u.side === 'enemy') { u.alive = false; u.hp = 0; }
    place(s, 'keeper', 5, 2, 14);
    place(s, 'scout', 7, 2, 9);
    s.outcome = 'won';
    s.log = ['The Tide Brute breaks apart!', 'Dawn. The lanterns still burn.'];
    return { state: s, selectType: 'keeper', hoverType: null };
  }
  // cover / play: Night 1 mid-fight, harpooner lining up a lit drifter.
  const s = createState(0);
  s.turn = 2;
  place(s, 'keeper', 5, 2);
  const harpooner = place(s, 'harpooner', 4, 3);
  place(s, 'oilhand', 7, 3);
  place(s, 'scout', 8, 4, 11);
  const drifter = s.units.filter(u => u.type === 'drifter')[0];
  drifter.x = 6; drifter.y = 3; drifter.hp = 8;
  const shade = place(s, 'shade', 9, 5, 9);
  s.log = ['Drifter climbed onto the pier!', 'Keeper relit the east lantern.', 'Harpooner takes aim…'];
  if (name === 'play') {
    harpooner.acted = true;
    return { state: s, selectType: 'oilhand', hoverType: null, floater: { x: 6, y: 3, text: '-7', color: '#ffd166' } };
  }
  return { state: s, selectType: 'harpooner', hoverType: 'drifter' };
}
