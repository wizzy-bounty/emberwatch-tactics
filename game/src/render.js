// Emberwatch — canvas rendering: pier grid, lantern glow, distinct unit
// silhouettes, range overlays, turn-order strip and the forecast panel.

import { COLS, ROWS, TILE, BOARD_X, BOARD_Y, PANEL_X, COLORS, UNIT_TYPES, BUTTONS } from './config.js';
import { tileAt, isLit, turnOrder } from './logic.js';

const px = x => BOARD_X + x * TILE;
const py = y => BOARD_Y + y * TILE;
const hash = (x, y, n) => ((x * 73856093) ^ (y * 19349663) ^ (n * 83492791)) % 100 / 100;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTerrain(ctx, state, time) {
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const ch = tileAt(state, x, y);
    const X = px(x), Y = py(y);
    if (ch === '~') {
      const g = ctx.createLinearGradient(X, Y, X, Y + TILE);
      g.addColorStop(0, '#0a3550'); g.addColorStop(1, '#062238');
      ctx.fillStyle = g; ctx.fillRect(X, Y, TILE, TILE);
      ctx.strokeStyle = 'rgba(127,231,220,0.35)'; ctx.lineWidth = 2;
      for (let i = 0; i < 2; i++) {
        const wy = Y + 18 + i * 30 + Math.sin(time / 700 + x + i * 2) * 3;
        ctx.beginPath(); ctx.moveTo(X + 8, wy);
        ctx.quadraticCurveTo(X + 24, wy - 6, X + 38, wy);
        ctx.quadraticCurveTo(X + 52, wy + 6, X + 64, wy); ctx.stroke();
      }
    } else {
      ctx.fillStyle = (x + y) % 2 ? '#274b5c' : '#2d5568';
      ctx.fillRect(X, Y, TILE, TILE);
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      for (let i = 0; i < 4; i++) ctx.fillRect(X + hash(x, y, i) * 62, Y + hash(y, x, i + 9) * 62, 4, 3);
      if (ch === 'r') {
        ctx.fillStyle = 'rgba(127,231,220,0.20)'; ctx.fillRect(X, Y, TILE, TILE);
        ctx.strokeStyle = 'rgba(190,255,248,0.5)';
        ctx.beginPath(); ctx.moveTo(X + 6, Y + 52); ctx.lineTo(X + 30, Y + 44); ctx.lineTo(X + 52, Y + 54); ctx.stroke();
      }
      if (ch === 'o') {
        ctx.fillStyle = '#5b7183';
        for (const [ox, oy, r] of [[20, 48, 13], [42, 42, 16], [56, 54, 10]]) {
          ctx.beginPath(); ctx.ellipse(X + ox, Y + oy, r, r * 0.72, 0, 0, 7); ctx.fill();
        }
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.beginPath(); ctx.ellipse(X + 38, Y + 34, 10, 5, -0.4, 0, 7); ctx.fill();
      }
      if (ch === '^') {
        ctx.fillStyle = '#42586b';
        ctx.beginPath(); ctx.moveTo(X + 8, Y + 64); ctx.lineTo(X + 36, Y + 8); ctx.lineTo(X + 64, Y + 64); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#6d8aa3';
        ctx.beginPath(); ctx.moveTo(X + 36, Y + 8); ctx.lineTo(X + 48, Y + 38); ctx.lineTo(X + 36, Y + 64); ctx.lineTo(X + 24, Y + 36); ctx.closePath(); ctx.fill();
      }
      if (ch === 'f') {
        ctx.fillStyle = 'rgba(205,225,235,0.34)'; ctx.fillRect(X, Y, TILE, TILE);
        ctx.fillStyle = 'rgba(235,245,250,0.30)';
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.ellipse(X + 18 + i * 18, Y + 24 + ((i * 17) % 30), 20, 8, 0, 0, 7); ctx.fill();
        }
      }
    }
    ctx.strokeStyle = 'rgba(6,24,38,0.55)'; ctx.lineWidth = 1;
    ctx.strokeRect(X + 0.5, Y + 0.5, TILE - 1, TILE - 1);
  }
}

function drawLanterns(ctx, state, time) {
  for (const l of state.lanterns) {
    const cx = px(l.x) + TILE / 2, cy = py(l.y) + TILE / 2;
    if (l.lit) {
      const flicker = 178 + Math.sin(time / 160 + l.x) * 7;
      const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, flicker);
      g.addColorStop(0, 'rgba(255,200,87,0.50)');
      g.addColorStop(0.55, 'rgba(255,154,60,0.20)');
      g.addColorStop(1, 'rgba(255,154,60,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(cx, cy, flicker, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = '#1b2c3a'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(cx, cy + 26); ctx.lineTo(cx, cy - 14); ctx.stroke();
    ctx.fillStyle = l.lit ? '#ffc857' : '#3a4a57';
    roundRect(ctx, cx - 13, cy - 30, 26, 30, 6); ctx.fill();
    ctx.strokeStyle = '#1b2c3a'; ctx.lineWidth = 3; ctx.stroke();
    if (l.lit) {
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath(); ctx.ellipse(cx, cy - 15, 6, 9 + Math.sin(time / 120) * 1.5, 0, 0, 7); ctx.fill();
    }
    ctx.fillStyle = '#0a1c2b'; ctx.fillRect(cx - 18, cy + 28, 36, 6);
    ctx.fillStyle = l.lit ? COLORS.gold : '#5b7183';
    ctx.fillRect(cx - 18, cy + 28, 36 * l.hp / l.maxHp, 6);
  }
}

function drawUnitBody(ctx, u, cx, cy, time) {
  const bob = Math.sin(time / 420 + u.id * 1.7) * 2;
  cy += bob;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy + 26, 20, 6, 0, 0, 7); ctx.fill();
  const body = (color, w = 30, h = 38) => {
    ctx.fillStyle = color;
    roundRect(ctx, cx - w / 2, cy - h / 2, w, h, 12); ctx.fill();
  };
  const head = (color, r = 11) => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(cx, cy - 24, r, 0, 7); ctx.fill();
  };
  if (u.type === 'keeper') {
    body('#b3541e'); head('#f2c79b');
    ctx.fillStyle = '#5d3410'; ctx.fillRect(cx - 17, cy - 36, 34, 7);
    ctx.fillRect(cx - 10, cy - 46, 20, 11);
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx + 14, cy - 4); ctx.lineTo(cx + 26, cy + 8); ctx.stroke();
    ctx.fillStyle = '#ffc857'; roundRect(ctx, cx + 19, cy + 6, 15, 17, 4); ctx.fill();
  } else if (u.type === 'harpooner') {
    body('#1e6f7a'); head('#e8b48c');
    ctx.fillStyle = '#0f4650'; ctx.beginPath(); ctx.arc(cx, cy - 30, 12, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#d9e6ee'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx - 8, cy + 20); ctx.lineTo(cx + 30, cy - 34); ctx.stroke();
    ctx.fillStyle = '#d9e6ee';
    ctx.beginPath(); ctx.moveTo(cx + 30, cy - 40); ctx.lineTo(cx + 24, cy - 28); ctx.lineTo(cx + 36, cy - 28); ctx.closePath(); ctx.fill();
  } else if (u.type === 'oilhand') {
    body('#7a4a21'); head('#c98d64');
    ctx.fillStyle = '#3f6b35'; roundRect(ctx, cx - 24, cy - 12, 16, 30, 5); ctx.fill();
    ctx.strokeStyle = '#9fd66e'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(cx + 20, cy + 4, 8, 0, 7); ctx.fill();
  } else if (u.type === 'scout') {
    body('#e8eef2', 26, 34); head('#f2c79b', 10);
    ctx.fillStyle = '#c7d5df';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + s * 10, cy - 14);
      ctx.quadraticCurveTo(cx + s * 34, cy - 30, cx + s * 38, cy - 6);
      ctx.quadraticCurveTo(cx + s * 22, cy - 2, cx + s * 10, cy + 4);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#ff9a3c'; ctx.fillRect(cx - 12, cy - 36, 24, 6);
  } else {
    // Wraiths: translucent drowned shapes with glowing eyes.
    const palette = { drifter: '#3f8f96', spitter: '#5aa469', shade: '#6c5bb5', brute: '#2e6f79' };
    const scale = u.type === 'brute' ? 1.35 : 1;
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = palette[u.type];
    ctx.beginPath();
    ctx.moveTo(cx - 18 * scale, cy + 24);
    ctx.quadraticCurveTo(cx - 20 * scale, cy - 26 * scale, cx, cy - 34 * scale);
    ctx.quadraticCurveTo(cx + 20 * scale, cy - 26 * scale, cx + 18 * scale, cy + 24);
    for (let i = 0; i < 4; i++) ctx.lineTo(cx + 12 - i * 8, cy + 16 + (i % 2) * 8);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#b8fff4';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cx + s * 7 * scale, cy - 16 * scale, 3, 0, 7); ctx.fill(); }
    if (u.type === 'spitter') {
      ctx.fillStyle = '#b8fff4'; ctx.beginPath(); ctx.arc(cx, cy - 4, 6, 0, 7); ctx.fill();
    }
    if (u.type === 'brute') {
      ctx.strokeStyle = '#173f47'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(cx - 20, cy); ctx.lineTo(cx - 32, cy + 20); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 20, cy); ctx.lineTo(cx + 32, cy + 20); ctx.stroke();
    }
  }
}

function drawUnits(ctx, state, view, time) {
  for (const u of state.units) {
    if (!u.alive) continue;
    const cx = px(u.x) + TILE / 2, cy = py(u.y) + TILE / 2 + 4;
    if (view.selected && view.selected.id === u.id) {
      ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 4;
      roundRect(ctx, px(u.x) + 4, py(u.y) + 4, TILE - 8, TILE - 8, 10); ctx.stroke();
    }
    if (view.hoverTarget && view.hoverTarget.id === u.id) {
      ctx.strokeStyle = COLORS.danger; ctx.lineWidth = 4;
      roundRect(ctx, px(u.x) + 4, py(u.y) + 4, TILE - 8, TILE - 8, 10); ctx.stroke();
    }
    ctx.save();
    if (u.acted && u.side === 'player') ctx.globalAlpha = 0.45;
    drawUnitBody(ctx, u, cx, cy, time);
    ctx.restore();
    // HP bar + class initial chip
    ctx.fillStyle = 'rgba(4,16,26,0.85)'; ctx.fillRect(cx - 22, py(u.y) + 5, 44, 8);
    ctx.fillStyle = u.side === 'player' ? '#ffd166' : '#7fe7dc';
    ctx.fillRect(cx - 21, py(u.y) + 6, 42 * Math.max(0, u.hp) / u.maxHp, 6);
    ctx.font = 'bold 11px Georgia'; ctx.textAlign = 'center';
    ctx.fillStyle = '#07131f';
    ctx.beginPath(); ctx.arc(px(u.x) + 13, py(u.y) + 60, 9, 0, 7);
    ctx.fillStyle = u.side === 'player' ? COLORS.gold : COLORS.enemy; ctx.fill();
    ctx.fillStyle = '#07131f';
    ctx.fillText(UNIT_TYPES[u.type].name[0], px(u.x) + 13, py(u.y) + 64);
  }
}

function drawOverlays(ctx, state, view) {
  if (view.moves) {
    for (const k of view.moves.keys()) {
      const [x, y] = k.split(',').map(Number);
      ctx.fillStyle = 'rgba(76,201,240,0.38)';
      roundRect(ctx, px(x) + 5, py(y) + 5, TILE - 10, TILE - 10, 9); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.arc(px(x) + TILE / 2, py(y) + TILE / 2, 5, 0, 7); ctx.fill();
    }
  }
  if (view.targets) {
    for (const t of view.targets) {
      ctx.strokeStyle = COLORS.danger; ctx.lineWidth = 4;
      roundRect(ctx, px(t.x) + 6, py(t.y) + 6, TILE - 12, TILE - 12, 10); ctx.stroke();
      ctx.fillStyle = COLORS.danger;
      ctx.font = 'bold 20px Georgia'; ctx.textAlign = 'center';
      ctx.fillText('⚔', px(t.x) + TILE - 14, py(t.y) + 24);
    }
  }
  const c = state.cursor;
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2;
  ctx.setLineDash([6, 5]);
  roundRect(ctx, px(c.x) + 2, py(c.y) + 2, TILE - 4, TILE - 4, 8); ctx.stroke();
  ctx.setLineDash([]);
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = '#0a1e2e'; ctx.fillRect(0, 0, 1280, 84);
  ctx.fillStyle = COLORS.gold;
  ctx.font = 'bold 34px Georgia'; ctx.textAlign = 'left';
  ctx.fillText('EMBERWATCH', 36, 42);
  ctx.fillStyle = COLORS.dim; ctx.font = 'italic 16px Georgia';
  ctx.fillText(state.mission.name + ' — lanterns against the tide', 38, 68);
  // Turn-order strip: who still acts this phase, left to right.
  const order = turnOrder(state).slice(0, 11);
  ctx.font = 'bold 13px Georgia'; ctx.fillStyle = COLORS.dim;
  ctx.fillText(state.phase === 'player' ? 'YOUR TURN · order' : 'WRAITH TURN · order', 470, 26);
  order.forEach((u, i) => {
    const x = 470 + i * 46, y = 34;
    ctx.fillStyle = u.side === 'player' ? '#8a5a12' : '#14555c';
    if (u.acted) ctx.fillStyle = '#26343f';
    roundRect(ctx, x, y, 40, 40, 9); ctx.fill();
    ctx.strokeStyle = u.side === 'player' ? COLORS.gold : COLORS.enemy; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = COLORS.ink; ctx.font = 'bold 19px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(UNIT_TYPES[u.type].name[0], x + 20, y + 27);
    ctx.textAlign = 'left';
  });
  ctx.fillStyle = COLORS.ink; ctx.font = 'bold 20px Georgia';
  ctx.fillText('Turn ' + state.turn, 1010, 42);
  const enemies = state.units.filter(u => u.alive && u.side === 'enemy').length;
  const lit = state.lanterns.filter(l => l.lit).length;
  ctx.font = '15px Georgia'; ctx.fillStyle = COLORS.dim;
  ctx.fillText('Wraiths left ' + enemies + ' · Lanterns lit ' + lit + '/' + state.lanterns.length, 1010, 68);
}

function wrap(ctx, text, x, y, maxW, lineH, maxLines) {
  const words = text.split(' ');
  let line = '', lines = 0;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) {
      ctx.fillText(line, x, y); y += lineH; lines++; line = '';
      if (lines >= maxLines) return y;
    }
    line += w + ' ';
  }
  if (line && lines < maxLines) { ctx.fillText(line, x, y); y += lineH; }
  return y;
}

function drawPanel(ctx, state, view) {
  ctx.fillStyle = COLORS.panel;
  roundRect(ctx, PANEL_X - 14, 96, 340, 612, 14); ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge; ctx.lineWidth = 2; ctx.stroke();
  let y = 128;
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.gold; ctx.font = 'bold 19px Georgia';
  ctx.fillText('OBJECTIVE', PANEL_X, y); y += 24;
  ctx.fillStyle = COLORS.ink; ctx.font = '16px Georgia';
  y = wrap(ctx, state.mission.objective, PANEL_X, y, 308, 21, 3) + 8;

  const sel = view.selected;
  if (sel) {
    const t = UNIT_TYPES[sel.type];
    ctx.fillStyle = sel.side === 'player' ? COLORS.gold : COLORS.enemy;
    ctx.font = 'bold 24px Georgia';
    ctx.fillText(t.name, PANEL_X, y); y += 26;
    ctx.fillStyle = COLORS.ink; ctx.font = '16px Georgia';
    ctx.fillText('HP ' + sel.hp + '/' + sel.maxHp + '   Move ' + sel.move +
      '   Range ' + sel.range + '   Dmg ' + sel.dmg, PANEL_X, y); y += 22;
    ctx.fillStyle = isLit(state, sel.x, sel.y) ? COLORS.gold : COLORS.dim;
    ctx.fillText(isLit(state, sel.x, sel.y) ? '☀ In lantern light' : '☾ In darkness', PANEL_X, y); y += 24;
    ctx.fillStyle = COLORS.dim; ctx.font = 'italic 15px Georgia';
    y = wrap(ctx, t.blurb, PANEL_X, y, 308, 20, 3) + 6;
  }

  if (view.forecast && view.hoverTarget) {
    const f = view.forecast;
    ctx.fillStyle = 'rgba(255,93,115,0.16)';
    roundRect(ctx, PANEL_X - 4, y - 18, 320, 62 + Math.max(1, f.notes.length) * 20, 10); ctx.fill();
    ctx.strokeStyle = COLORS.danger; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = COLORS.ink; ctx.font = 'bold 19px Georgia';
    ctx.fillText('⚔ ' + f.hit + '% to hit · ' + f.dmg + ' damage', PANEL_X + 6, y + 8); y += 32;
    ctx.font = '15px Georgia'; ctx.fillStyle = COLORS.dim;
    for (const n of f.notes) { ctx.fillText('· ' + n, PANEL_X + 6, y); y += 20; }
    if (!f.notes.length) { ctx.fillText('· clean shot, no modifiers', PANEL_X + 6, y); y += 20; }
    y += 16;
  } else {
    ctx.fillStyle = COLORS.dim; ctx.font = '15px Georgia';
    y = wrap(ctx, 'Click a keeper: blue tiles = move, red ⚔ = attack. ' +
      'Hover a wraith to preview damage. Light helps you, cover and fog help them.',
      PANEL_X, y, 308, 20, 4) + 8;
  }

  ctx.fillStyle = COLORS.gold; ctx.font = 'bold 16px Georgia';
  ctx.fillText('LOG', PANEL_X, Math.max(y, 452));
  ctx.fillStyle = COLORS.dim; ctx.font = '14.5px Georgia';
  let ly = Math.max(y, 452) + 22;
  for (const line of state.log.slice(-5)) ly = wrap(ctx, '· ' + line, PANEL_X, ly, 308, 19, 2);

  for (const b of BUTTONS) {
    if (b.id === 'help') continue;
    const active = b.id === 'end' && state.phase === 'player' && !state.outcome;
    ctx.fillStyle = active ? '#8a5a12' : '#16324a';
    roundRect(ctx, b.x, b.y, b.w, b.h, 10); ctx.fill();
    ctx.strokeStyle = active ? COLORS.gold : COLORS.panelEdge; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = COLORS.ink; ctx.font = 'bold 16px Georgia'; ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 6);
    ctx.textAlign = 'left';
  }
  const help = BUTTONS.find(b => b.id === 'help');
  ctx.fillStyle = '#16324a'; roundRect(ctx, help.x, help.y, help.w, help.h, 10); ctx.fill();
  ctx.strokeStyle = COLORS.panelEdge; ctx.stroke();
  ctx.fillStyle = COLORS.ink; ctx.font = 'bold 20px Georgia'; ctx.textAlign = 'center';
  ctx.fillText('?', help.x + 20, help.y + 28); ctx.textAlign = 'left';
}

function drawFloaters(ctx, view, time) {
  for (const f of view.floaters) {
    const age = (time - f.born) / 1100;
    if (age > 1) continue;
    ctx.globalAlpha = 1 - age;
    ctx.font = 'bold 24px Georgia'; ctx.textAlign = 'center';
    ctx.fillStyle = f.color;
    ctx.strokeStyle = 'rgba(4,16,26,0.9)'; ctx.lineWidth = 4;
    const x = px(f.x) + TILE / 2, y = py(f.y) - age * 44;
    ctx.strokeText(f.text, x, y); ctx.fillText(f.text, x, y);
    ctx.globalAlpha = 1;
  }
}

function drawOverlay(ctx, state, view) {
  if (view.showHelp) {
    ctx.fillStyle = 'rgba(4,14,24,0.88)'; ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = COLORS.panel; roundRect(ctx, 290, 110, 700, 500, 18); ctx.fill();
    ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = COLORS.gold; ctx.font = 'bold 40px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('EMBERWATCH', 640, 180);
    ctx.fillStyle = COLORS.ink; ctx.font = '19px Georgia'; ctx.textAlign = 'left';
    const lines = [
      'The tide sends drowned wraiths for your lanterns.',
      'Hold three nights. If every lantern dies, so do you.',
      '',
      '· Click a keeper — blue tiles are where they can move.',
      '· Red ⚔ tiles are attacks. Hover to preview hit % and damage.',
      '· Lantern light: +10 hit for you, -2 damage from wraiths.',
      '· Low rocks give cover. Fog and darkness hide wraiths.',
      '· Flank: an ally beside the target grants +15 hit, +2 damage.',
      '· A Keeper who Waits beside a lantern relights it.',
      '· Keys: arrows + Enter, Tab next keeper, E end turn, Esc cancel.',
      '',
      'Click anywhere to begin the watch.',
    ];
    lines.forEach((l, i) => ctx.fillText(l, 350, 232 + i * 32));
    return;
  }
  if (state.outcome) {
    ctx.fillStyle = 'rgba(4,14,24,0.72)'; ctx.fillRect(0, 84, 914, 636);
    ctx.textAlign = 'center';
    ctx.fillStyle = state.outcome === 'won' ? COLORS.gold : COLORS.danger;
    ctx.font = 'bold 50px Georgia';
    const last = state.missionIndex === 2;
    ctx.fillText(state.outcome === 'won'
      ? (last ? 'DAWN BREAKS — YOU HELD' : 'NIGHT HELD!') : 'THE LIGHT GOES OUT', 457, 330);
    ctx.fillStyle = COLORS.ink; ctx.font = '21px Georgia';
    ctx.fillText(state.outcome === 'won'
      ? 'Turns taken: ' + state.turn + ' · Lanterns still lit: ' +
        state.lanterns.filter(l => l.lit).length + '/' + state.lanterns.length
      : 'The wraiths keep the pier tonight.', 457, 376);
    ctx.font = 'bold 22px Georgia'; ctx.fillStyle = COLORS.gold;
    ctx.fillText(state.outcome === 'won' && !last ? 'Click for the next night ▸' : 'Click to play again', 457, 430);
    ctx.textAlign = 'left';
  }
}

export function draw(ctx, state, view, time) {
  ctx.fillStyle = '#07131f'; ctx.fillRect(0, 0, 1280, 720);
  drawTopBar(ctx, state);
  drawTerrain(ctx, state, time);
  drawOverlays(ctx, state, view);
  drawLanterns(ctx, state, time);
  drawUnits(ctx, state, view, time);
  drawFloaters(ctx, view, time);
  drawPanel(ctx, state, view);
  drawOverlay(ctx, state, view);
}
