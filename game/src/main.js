// Emberwatch — game loop and input: select, move, forecast, attack,
// then the wraiths answer. Keyboard and mouse both play the whole game.

import { TILE, BOARD_X, BOARD_Y, BUTTONS, UNIT_TYPES } from './config.js';
import {
  createState, unitAt, moveRange, attackTargets, forecast, applyAttack,
  checkOutcome, startPlayerTurn, key, dist,
} from './logic.js';
import { planEnemyAction, snuffLantern } from './enemy-ai.js';
import { draw } from './render.js';
import { sfx } from './night-audio.js';
import { shotState } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

let state = createState(0);
const view = {
  selected: null, moves: null, targets: null,
  hoverTarget: null, forecast: null, floaters: [], showHelp: true,
};
let busy = false;

function log(line) {
  state.log.push(line);
  if (state.log.length > 30) state.log.shift();
}

function refreshSelection() {
  const sel = view.selected;
  if (!sel || !sel.alive || sel.acted) {
    view.moves = null; view.targets = null;
    if (sel && sel.acted) view.selected = sel;
    return;
  }
  view.moves = sel.moved ? new Map() : moveRange(state, sel);
  view.targets = attackTargets(state, sel);
}

function select(unit) {
  view.selected = unit;
  view.hoverTarget = null; view.forecast = null;
  if (unit) {
    state.cursor = { x: unit.x, y: unit.y };
    sfx.select();
  }
  refreshSelection();
}

function addFloater(x, y, text, color) {
  view.floaters.push({ x, y, text, color, born: performance.now() });
}

function afterAction() {
  refreshSelection();
  if (checkOutcome(state)) {
    if (state.outcome === 'won') sfx.win(); else sfx.lose();
    return;
  }
  const anyLeft = state.units.some(u => u.alive && u.side === 'player' && !u.acted);
  if (!anyLeft && state.phase === 'player') endPlayerTurn();
}

function doAttack(attacker, defender) {
  const { events, forecast: f } = applyAttack(state, attacker, defender);
  for (const e of events) {
    addFloater(e.unit.x, e.unit.y, e.text,
      e.kind === 'miss' ? '#9db8c6' : attacker.side === 'player' ? '#ffd166' : '#ff5d73');
    if (!e.unit.alive) log(UNIT_TYPES[e.unit.type].name + ' is gone.');
  }
  const main = events[0];
  if (main.kind === 'miss') {
    sfx.miss();
    log(UNIT_TYPES[attacker.type].name + ' missed — ' + main.text.split('— ')[1] + '.');
  } else {
    sfx.hit();
    log(UNIT_TYPES[attacker.type].name + (f.flanked ? ' flanks ' : ' hits ') +
      UNIT_TYPES[defender.type].name + ' for ' + main.amount + '.');
  }
  view.hoverTarget = null; view.forecast = null;
}

function doWait(unit) {
  unit.acted = true;
  // The Keeper relights / mends a neighbouring lantern by waiting beside it.
  if (unit.type === 'keeper') {
    const lantern = state.lanterns.find(l => dist(unit, l) === 1 && (!l.lit || l.hp < l.maxHp));
    if (lantern) {
      lantern.lit = true;
      lantern.hp = Math.min(lantern.maxHp, lantern.hp + 8);
      addFloater(lantern.x, lantern.y, 'RELIT', '#ffc857');
      log('Keeper feeds the lantern. It flares up.');
      sfx.lantern();
    } else log('Keeper holds position.');
  } else {
    log(UNIT_TYPES[unit.type].name + ' waits.');
  }
  afterAction();
}

function endPlayerTurn() {
  if (busy || state.outcome || state.phase !== 'player') return;
  state.phase = 'enemy';
  view.selected = null; view.moves = null; view.targets = null;
  view.hoverTarget = null; view.forecast = null;
  log('The wraiths move…');
  busy = true;
  const queue = state.units.filter(u => u.alive && u.side === 'enemy');
  let i = 0;
  const step = () => {
    if (checkOutcome(state)) { busy = false; afterAction(); return; }
    if (i >= queue.length) {
      busy = false;
      startPlayerTurn(state);
      log('Turn ' + state.turn + ' — your move.');
      sfx.turn();
      const first = state.units.find(u => u.alive && u.side === 'player' && !u.acted);
      if (first) select(first);
      return;
    }
    const enemy = queue[i++];
    if (!enemy.alive) { step(); return; }
    const plan = planEnemyAction(state, enemy);
    if (plan.moveTo && (plan.moveTo.x !== enemy.x || plan.moveTo.y !== enemy.y)) {
      enemy.x = plan.moveTo.x; enemy.y = plan.moveTo.y;
      sfx.move();
    }
    select(enemy);
    setTimeout(() => {
      if (plan.target && plan.target.alive) doAttack(enemy, plan.target);
      else if (plan.lantern) {
        log(snuffLantern(state, enemy, plan.lantern));
        addFloater(plan.lantern.x, plan.lantern.y,
          plan.lantern.lit ? 'GUTTERING' : 'DARK!', '#7fe7dc');
        sfx.miss();
      } else enemy.acted = true;
      setTimeout(step, 420);
    }, 380);
  };
  setTimeout(step, 450);
}

function nextMissionOrRestart() {
  if (state.outcome === 'won' && state.missionIndex < 2) {
    state = createState(state.missionIndex + 1);
  } else {
    state = createState(state.outcome === 'won' ? 0 : state.missionIndex);
  }
  view.selected = null; view.floaters = [];
  const first = state.units.find(u => u.side === 'player');
  if (first) select(first);
}

function tileFromEvent(e) {
  const rect = canvas.getBoundingClientRect();
  const mx = (e.clientX - rect.left) * 1280 / rect.width;
  const my = (e.clientY - rect.top) * 720 / rect.height;
  return {
    mx, my,
    x: Math.floor((mx - BOARD_X) / TILE),
    y: Math.floor((my - BOARD_Y) / TILE),
  };
}

function handleClick(e) {
  const { mx, my, x, y } = tileFromEvent(e);
  if (view.showHelp) { view.showHelp = false; return; }
  const button = BUTTONS.find(b => mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h);
  if (button) {
    if (button.id === 'help') view.showHelp = true;
    else if (button.id === 'restart') { state = createState(state.missionIndex); select(state.units[0]); }
    else if (button.id === 'end') endPlayerTurn();
    else if (button.id === 'wait' && view.selected && view.selected.side === 'player' && !busy) doWait(view.selected);
    return;
  }
  if (state.outcome) { nextMissionOrRestart(); return; }
  if (busy || state.phase !== 'player') return;
  if (x < 0 || y < 0 || x >= 12 || y >= 8) return;
  state.cursor = { x, y };
  const clicked = unitAt(state, x, y);
  const sel = view.selected;

  if (sel && sel.side === 'player' && !sel.acted && clicked && clicked.side === 'enemy' &&
      view.targets && view.targets.some(t => t.id === clicked.id)) {
    doAttack(sel, clicked);
    afterAction();
    return;
  }
  if (clicked && clicked.side === 'player' && !clicked.acted) { select(clicked); return; }
  if (clicked) { select(clicked); return; }
  if (sel && sel.side === 'player' && !sel.acted && !sel.moved &&
      view.moves && view.moves.has(key(x, y))) {
    sel.x = x; sel.y = y; sel.moved = true;
    sfx.move();
    log(UNIT_TYPES[sel.type].name + ' moves' +
      (view.targets && attackTargets(state, sel).length ? ' — wraith in range!' : '.'));
    refreshSelection();
    // A move with no possible attack still leaves Wait / End Turn.
    if (!attackTargets(state, sel).length) { /* keep selected so player can Wait */ }
  }
}

function handleHover(e) {
  if (busy || state.phase !== 'player' || view.showHelp) return;
  const { x, y } = tileFromEvent(e);
  if (x < 0 || y < 0 || x >= 12 || y >= 8) return;
  state.cursor = { x, y };
  const sel = view.selected;
  const hovered = unitAt(state, x, y);
  if (sel && sel.side === 'player' && !sel.acted && hovered && hovered.side === 'enemy' &&
      view.targets && view.targets.some(t => t.id === hovered.id)) {
    view.hoverTarget = hovered;
    view.forecast = forecast(state, sel, hovered);
  } else {
    view.hoverTarget = null; view.forecast = null;
  }
}

canvas.addEventListener('click', handleClick);
canvas.addEventListener('mousemove', handleHover);

window.addEventListener('keydown', e => {
  if (view.showHelp) { view.showHelp = false; return; }
  const c = state.cursor;
  if (e.key === 'ArrowLeft') c.x = Math.max(0, c.x - 1);
  else if (e.key === 'ArrowRight') c.x = Math.min(11, c.x + 1);
  else if (e.key === 'ArrowUp') c.y = Math.max(0, c.y - 1);
  else if (e.key === 'ArrowDown') c.y = Math.min(7, c.y + 1);
  else if (e.key === 'Enter') {
    const rect = canvas.getBoundingClientRect();
    handleClick({
      clientX: rect.left + (BOARD_X + c.x * TILE + TILE / 2) * rect.width / 1280,
      clientY: rect.top + (BOARD_Y + c.y * TILE + TILE / 2) * rect.height / 720,
    });
  } else if (e.key === 'Tab') {
    e.preventDefault();
    const ready = state.units.filter(u => u.alive && u.side === 'player' && !u.acted);
    if (ready.length) {
      const idx = ready.findIndex(u => view.selected && u.id === view.selected.id);
      select(ready[(idx + 1) % ready.length]);
    }
  } else if (e.key === 'e' || e.key === 'E') endPlayerTurn();
  else if (e.key === 'Escape') select(null);
  else if (e.key === 'h' || e.key === 'H') view.showHelp = true;
});

// Screenshot setups: a real position, help dismissed, selection + forecast open.
const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  const setup = shotState(shot);
  state = setup.state;
  view.showHelp = false;
  const sel = state.units.find(u => u.type === setup.selectType && u.alive);
  if (sel) select(sel);
  if (setup.hoverType && sel) {
    const target = state.units.find(u => u.type === setup.hoverType && u.alive);
    if (target) { view.hoverTarget = target; view.forecast = forecast(state, sel, target); }
  }
  if (setup.floater) addFloater(setup.floater.x, setup.floater.y, setup.floater.text, setup.floater.color);
} else {
  select(state.units[0]);
}

function frame(time) {
  view.floaters = view.floaters.filter(f => time - f.born < 1150);
  draw(ctx, state, view, time);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
