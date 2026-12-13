// Emberwatch — shared constants, unit roster and the three night missions.
// Terrain legend: . stone pier   o low rocks (cover)   ^ high rock (blocks)
//                 r slick reef (slow)  ~ open sea   f fog bank   L lantern post

export const COLS = 12;
export const ROWS = 8;
export const TILE = 72;
export const BOARD_X = 36;
export const BOARD_Y = 96;
export const PANEL_X = 928;

export const COLORS = {
  ink: '#eaf3f8', dim: '#9db8c6', gold: '#ffc857', ember: '#ff9a3c',
  player: '#ffd166', enemy: '#7fe7dc', danger: '#ff5d73', move: '#4cc9f0',
  panel: '#0d2233', panelEdge: '#2b5876',
};

export const UNIT_TYPES = {
  keeper:   { name: 'Keeper',    side: 'player', hp: 22, move: 4, range: 1, dmg: 8,  hit: 90,
              blurb: 'Lantern swing. Stand by a lantern to relight it (Wait).' },
  harpooner:{ name: 'Harpooner', side: 'player', hp: 16, move: 4, range: 3, dmg: 7,  hit: 85,
              blurb: 'Harpoon, range 3. High rocks block the throw.' },
  oilhand:  { name: 'Oilhand',   side: 'player', hp: 18, move: 4, range: 2, dmg: 6,  hit: 85,
              blurb: 'Oil flask: splashes every wraith next to the target.' },
  scout:    { name: 'Gull Scout',side: 'player', hp: 14, move: 6, range: 1, dmg: 6,  hit: 95,
              blurb: 'Fast feet, sure knife. +2 damage from behind cover.' },
  drifter:  { name: 'Drifter',   side: 'enemy',  hp: 12, move: 4, range: 1, dmg: 6,  hit: 80,
              blurb: 'A drowned sailor still walking his watch.' },
  spitter:  { name: 'Spitter',   side: 'enemy',  hp: 10, move: 3, range: 2, dmg: 5,  hit: 80,
              blurb: 'Spits cold seawater from two tiles away.' },
  shade:    { name: 'Shade',     side: 'enemy',  hp: 9,  move: 6, range: 1, dmg: 7,  hit: 85,
              blurb: 'Quick and hard to hit outside lantern light.' },
  brute:    { name: 'Tide Brute',side: 'enemy',  hp: 30, move: 3, range: 1, dmg: 10, hit: 75,
              blurb: 'A hull full of seawater that learned to walk.' },
};

export const MISSIONS = [
  {
    name: 'Night 1 · Dusk Reef',
    objective: 'Defeat every wraith. Keep a lantern lit.',
    terrain: [
      '~~..o....o~~',
      '~..^..LL..^~',
      '..o..rr..o..',
      '.r..o..o..r.',
      '..o..rr..o..',
      '~..^....^..~',
      '~~..o..o..~~',
      '~~~......~~~',
    ],
    players: [['keeper', 4, 3], ['harpooner', 3, 4], ['oilhand', 7, 4], ['scout', 8, 3]],
    enemies: [['drifter', 1, 2], ['drifter', 10, 2], ['spitter', 5, 0], ['shade', 10, 5], ['drifter', 1, 5]],
    reinforcements: [],
  },
  {
    name: 'Night 2 · Fog Channel',
    objective: 'Fog hides wraiths — fight inside lantern light.',
    terrain: [
      '~~ff..o.ff~~',
      '~f.^..LL.^f~',
      '.ff.o..o.ff.',
      '..r.ffff.r..',
      '.o..ffff..o.',
      '~..^.ff.^..~',
      '~~.o....o.~~',
      '~~~..oo..~~~',
    ],
    players: [['keeper', 4, 2], ['harpooner', 3, 5], ['oilhand', 8, 5], ['scout', 7, 2]],
    enemies: [['shade', 1, 3], ['spitter', 10, 3], ['drifter', 5, 7], ['drifter', 6, 0],
              ['spitter', 1, 6], ['shade', 10, 6]],
    reinforcements: [{ turn: 3, spawns: [['drifter', 0, 4], ['drifter', 11, 4]] }],
  },
  {
    name: 'Night 3 · Storm Crown',
    objective: 'Break the Tide Brute before the lanterns drown.',
    terrain: [
      '~~.o....o.~~',
      '~..^.LL.^..~',
      '.o..rrrr..o.',
      '..^.r..r.^..',
      '.o..r..r..o.',
      '~..^.rr.^..~',
      '~~.o....o.~~',
      '~~~......~~~',
    ],
    players: [['keeper', 4, 3], ['harpooner', 2, 4], ['oilhand', 9, 4], ['scout', 7, 3]],
    enemies: [['brute', 5, 0], ['spitter', 1, 2], ['spitter', 10, 2], ['shade', 1, 5],
              ['shade', 10, 5], ['drifter', 6, 7]],
    reinforcements: [{ turn: 4, spawns: [['shade', 0, 3], ['shade', 11, 3]] }],
  },
];

export const BUTTONS = [
  { id: 'end',     label: 'END TURN  (E)', x: PANEL_X, y: 612, w: 150, h: 44 },
  { id: 'wait',    label: 'WAIT',          x: PANEL_X + 162, y: 612, w: 150, h: 44 },
  { id: 'help',    label: '?',             x: 1212, y: 18, w: 40, h: 40 },
  { id: 'restart', label: 'RESTART',       x: PANEL_X, y: 664, w: 312, h: 36 },
];
