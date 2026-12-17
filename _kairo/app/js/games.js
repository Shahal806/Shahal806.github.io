/* Kairo arcade — touch-first games */
(() => {
const { $, $$, esc, store } = E;
const G = (id, t, d, i, g, run, k = '') => E.reg({ id, t, d, i, s: 'games', g, k: k + ' game play', run });
const best = (id, v, low = false) => { const b = store.get('best.' + id, null); if (v == null) return b; if (b == null || (low ? v < b : v > b)) { store.set('best.' + id, v); return v; } return b; };
const col = () => { const d = document.createElement('div'); d.style.display = 'none'; document.body.append(d); const g = v => { d.style.color = `var(${v})`; return getComputedStyle(d).color; }; const o = { ink: g('--ink'), bg: g('--bg'), bg2: g('--bg2'), bg3: g('--bg3'), mut: g('--mut'), acc: '#b8f5d0', acc2: '#2fbf73', red: '#e0483e', gold: '#f2c14e', blue: '#4f8cff' }; d.remove(); return o; };
const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect ? x.roundRect(a, b, w, h, r) : x.rect(a, b, w, h); x.fill(); };

/* ---------- canvas harness ---------- */
const canvasGame = (el, o) => {
  const ar = o.ar || 1;
  el.innerHTML = `<div class="gwrap"><div class="ghud"><div class="stat"><span>${o.scoreLabel || 'Score'}</span><b id="gs">0</b></div><div class="stat"><span>Best</span><b id="gb">${best(o.id) ?? 0}</b></div><button class="ib" id="gpz" aria-label="Pause"><i class="ti ti-player-pause"></i></button></div>
  <div class="gbox" style="width:min(100%, calc(64dvh * ${ar}))"><canvas class="gcan" id="gc" style="--ar:${ar};max-width:none"></canvas><div class="over" id="gov"></div></div>
  ${o.pad ? `<div class="pad" id="gpad">${o.pad.map(([k, ic], i) => `<button data-k="${k}" aria-label="${k}" style="${o.pad.length === 4 ? { up: 'grid-area:1/2', left: 'grid-area:2/1', down: 'grid-area:2/2', right: 'grid-area:2/3' }[k] : ''}"><i class="ti ${ic}"></i></button>`).join('')}</div>` : ''}
  <p class="mut small" style="text-align:center;margin:0">${esc(o.help || '')}</p></div>`;
  const cv = $('#gc', el), ctx = cv.getContext('2d'), ov = $('#gov', el);
  const api = { W: 0, H: 0, ctx, score: 0, running: false, c: col(), t: 0,
    add(n = 1) { api.score += n; $('#gs', el).textContent = api.score; },
    set(n) { api.score = n; $('#gs', el).textContent = n; },
    end(msg) { api.running = false; const b = best(o.id, api.score); $('#gb', el).textContent = b; E.sfx('bad'); E.vibe([40, 60, 40]); overlay(msg || 'Game over', `Score ${api.score}${api.score >= b && api.score > 0 ? ' · New best!' : ''}`, 'Play again'); },
    win(msg) { api.running = false; const b = best(o.id, api.score); $('#gb', el).textContent = b; E.sfx('win'); overlay(msg || 'You win', `Score ${api.score}`, 'Play again'); }
  };
  const overlay = (t, s, btn) => { ov.style.display = 'grid'; ov.innerHTML = `<div><div class="disp" style="font-size:28px;font-weight:700">${esc(t)}</div><p class="mut" style="margin:6px 0 16px">${esc(s || '')}</p><button class="btn pri" id="gst"><i class="ti ti-player-play"></i>${esc(btn)}</button></div>`; $('#gst', el).onclick = e => { e.stopPropagation(); start(); }; };
  const resize = () => { const r = cv.getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1); api.W = r.width; api.H = r.height; cv.width = r.width * d; cv.height = r.height * d; ctx.setTransform(d, 0, 0, d, 0, 0); api.c = col(); o.draw && o.draw(ctx, api); };
  const start = () => { ov.style.display = 'none'; api.set(0); api.t = 0; o.init(api); api.running = true; api.paused = false; last = performance.now(); E.sfx('tap'); };
  let last = 0, raf = 0;
  const loop = t => { raf = requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000); last = t; if (api.running && !api.paused) { api.t += dt; o.update(dt, api); } o.draw(ctx, api); };
  const pause = on => { if (!api.running) return; api.paused = on; $('#gpz', el).innerHTML = `<i class="ti ${on ? 'ti-player-play' : 'ti-player-pause'}"></i>`; if (on) overlay('Paused', '', 'Resume'), $('#gst', el).onclick = e => { e.stopPropagation(); ov.style.display = 'none'; pause(false); last = performance.now(); }; };
  $('#gpz', el).onclick = () => pause(!api.paused);
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  let down = null;
  cv.onpointerdown = e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); const [x, y] = pos(e); down = { x, y, t: performance.now(), id: e.pointerId }; if (api.running && !api.paused) { o.press && o.press(x, y, api, e.pointerId); o.drag && o.drag(x, y, api, e.pointerId); } };
  cv.onpointermove = e => { if (!api.running || api.paused) return; const [x, y] = pos(e); if (o.drag && (e.buttons || e.pointerType === 'touch')) o.drag(x, y, api, e.pointerId); if (o.hover) o.hover(x, y, api); };
  cv.onpointerup = e => { const [x, y] = pos(e); if (down && api.running && !api.paused) { const dx = x - down.x, dy = y - down.y; if (Math.hypot(dx, dy) > 24 && o.swipe) o.swipe(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'), api); else if (o.tap) o.tap(x, y, api); } o.release && o.release(e.pointerId, api); down = null; };
  const KM = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down', ' ': 'action', Enter: 'action' };
  const kd = e => { const k = KM[e.key]; if (!k) { if (e.key === 'p' || e.key === 'Escape') pause(!api.paused); return; } e.preventDefault(); if (!api.running) { if (k === 'action') start(); return; } if (!api.paused) o.key && o.key(k, api, true); };
  const ku = e => { const k = KM[e.key]; if (k && api.running) o.keyup && o.keyup(k, api); };
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  const pad = $('#gpad', el); if (pad) { pad.onpointerdown = e => { const b = e.target.closest('[data-k]'); if (b && api.running && !api.paused) { e.preventDefault(); o.key(b.dataset.k, api, true); E.vibe(8); } }; pad.onpointerup = e => { const b = e.target.closest('[data-k]'); if (b && api.running) o.keyup && o.keyup(b.dataset.k, api); }; }
  const vis = () => { if (document.hidden) pause(true); }; document.addEventListener('visibilitychange', vis);
  const ro = new ResizeObserver(resize); ro.observe(cv);
  o.init(api); resize(); overlay(o.title || 'Ready', o.intro || 'Tap Play to start', 'Play');
  raf = requestAnimationFrame(t => { last = t; loop(t); });
  return () => { cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('keydown', kd); removeEventListener('keyup', ku); document.removeEventListener('visibilitychange', vis); };
};
const PAD4 = [['up', 'ti-arrow-up'], ['left', 'ti-arrow-left'], ['down', 'ti-arrow-down'], ['right', 'ti-arrow-right']];

/* ================= ARCADE ================= */
G('snake', 'Snake', 'Classic snake — swipe, arrows or pad', 'ti-route', 'Arcade', el => {
  const N = 20; let s, dir, nd, food, acc, step;
  const place = () => { do food = [E.rand(N), E.rand(N)]; while (s.some(p => p[0] === food[0] && p[1] === food[1])); };
  return canvasGame(el, { id: 'snake', title: 'Snake', intro: 'Eat, grow, don’t bite yourself', help: 'Swipe on the board, use arrow keys, or the pad.', pad: PAD4,
    init() { s = [[10, 10], [9, 10], [8, 10]]; dir = nd = [1, 0]; acc = 0; step = .14; place(); },
    key(k) { const m = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[k]; if (m && (m[0] !== -dir[0] || m[1] !== -dir[1])) nd = m; },
    swipe(d, a) { this.key(d, a); },
    update(dt, a) { acc += dt; if (acc < step) return; acc = 0; dir = nd; const h = [s[0][0] + dir[0], s[0][1] + dir[1]];
      if (h[0] < 0 || h[1] < 0 || h[0] >= N || h[1] >= N || s.some(p => p[0] === h[0] && p[1] === h[1])) return a.end();
      s.unshift(h); if (h[0] === food[0] && h[1] === food[1]) { a.add(1); E.sfx('good'); E.vibe(10); step = Math.max(.06, step * .97); place(); } else s.pop(); },
    draw(x, a) { const c = a.c, z = a.W / N; x.fillStyle = c.bg2; x.fillRect(0, 0, a.W, a.H); x.fillStyle = c.bg3; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if ((i + j) % 2) x.fillRect(i * z, j * z, z, z);
      x.fillStyle = c.red; x.beginPath(); x.arc(food[0] * z + z / 2, food[1] * z + z / 2, z * .38, 0, 7); x.fill();
      s.forEach((p, i) => { x.fillStyle = i ? c.acc2 : c.ink; rr(x, p[0] * z + 1, p[1] * z + 1, z - 2, z - 2, z * .3); }); }
  });
}, 'worm');

G('blocks', 'Block drop', 'Falling-block puzzle — clear lines', 'ti-layout-board', 'Arcade', el => {
  const Wd = 10, Ht = 20, SH = [[[1, 1, 1, 1]], [[1, 1], [1, 1]], [[0, 1, 0], [1, 1, 1]], [[1, 0, 0], [1, 1, 1]], [[0, 0, 1], [1, 1, 1]], [[1, 1, 0], [0, 1, 1]], [[0, 1, 1], [1, 1, 0]]], CL = ['#4fd1e8', '#f2c14e', '#a77bf3', '#4f8cff', '#ff9f43', '#2fbf73', '#e0483e'];
  let b, p, acc, spd, lines, bag = [];
  const next = () => { if (!bag.length) bag = E.shuffle([0, 1, 2, 3, 4, 5, 6]); const k = bag.pop(); return { k, m: SH[k].map(r => r.slice()), x: 3, y: 0 }; };
  const hit = (m, px, py) => m.some((r, i) => r.some((v, j) => v && (px + j < 0 || px + j >= Wd || py + i >= Ht || (py + i >= 0 && b[py + i][px + j] >= 0))));
  const rot = m => m[0].map((_, i) => m.map(r => r[i]).reverse());
  let api0;
  const lock = a => { p.m.forEach((r, i) => r.forEach((v, j) => { if (v && p.y + i >= 0) b[p.y + i][p.x + j] = p.k; })); let c = 0; for (let y = Ht - 1; y >= 0; y--) if (b[y].every(v => v >= 0)) { b.splice(y, 1); b.unshift(Array(Wd).fill(-1)); c++; y++; } if (c) { a.add([0, 100, 300, 500, 800][c]); lines += c; spd = Math.max(.08, .7 - lines * .025); E.sfx('good'); E.vibe(20); } p = next(); if (hit(p.m, p.x, p.y)) a.end(); };
  return canvasGame(el, { id: 'blocks', ar: .5, title: 'Block drop', intro: 'Tap sides to move, tap middle to rotate, swipe down to drop', pad: [['left', 'ti-arrow-left'], ['up', 'ti-rotate-clockwise'], ['right', 'ti-arrow-right'], ['down', 'ti-arrow-down'], ['action', 'ti-arrow-bar-to-down']],
    init(a) { api0 = a; b = Array.from({ length: Ht }, () => Array(Wd).fill(-1)); p = next(); acc = 0; spd = .7; lines = 0; },
    key(k, a) { if (k === 'left' && !hit(p.m, p.x - 1, p.y)) p.x--; if (k === 'right' && !hit(p.m, p.x + 1, p.y)) p.x++; if (k === 'down') { if (!hit(p.m, p.x, p.y + 1)) { p.y++; a.add(1); } } if (k === 'up') { const r = rot(p.m); for (const o of [0, -1, 1, -2, 2]) if (!hit(r, p.x + o, p.y)) { p.m = r; p.x += o; break; } } if (k === 'action') { while (!hit(p.m, p.x, p.y + 1)) { p.y++; a.add(2); } lock(a); } },
    tap(x, y, a) { this.key(x < a.W / 3 ? 'left' : x > a.W * 2 / 3 ? 'right' : 'up', a); }, swipe(d, a) { this.key(d === 'down' ? 'action' : d === 'up' ? 'up' : d, a); },
    update(dt, a) { acc += dt; if (acc > spd) { acc = 0; if (!hit(p.m, p.x, p.y + 1)) p.y++; else lock(a); } },
    draw(x, a) { const c = a.c, z = a.W / Wd; x.fillStyle = c.bg2; x.fillRect(0, 0, a.W, a.H); x.strokeStyle = c.bg3; for (let i = 1; i < Wd; i++) { x.beginPath(); x.moveTo(i * z, 0); x.lineTo(i * z, a.H); x.stroke(); }
      b.forEach((r, i) => r.forEach((v, j) => { if (v >= 0) { x.fillStyle = CL[v]; rr(x, j * z + 1, i * z + 1, z - 2, z - 2, 4); } }));
      if (p) { let gy = p.y; while (!hit(p.m, p.x, gy + 1)) gy++; x.globalAlpha = .22; p.m.forEach((r, i) => r.forEach((v, j) => { if (v) { x.fillStyle = CL[p.k]; rr(x, (p.x + j) * z + 1, (gy + i) * z + 1, z - 2, z - 2, 4); } })); x.globalAlpha = 1; p.m.forEach((r, i) => r.forEach((v, j) => { if (v) { x.fillStyle = CL[p.k]; rr(x, (p.x + j) * z + 1, (p.y + i) * z + 1, z - 2, z - 2, 4); } })); } }
  });
}, 'tetris lines');

G('breakout', 'Breakout', 'Drag the paddle, smash every brick', 'ti-brick', 'Arcade', el => {
  let pd, ball, bricks, lives, lvl;
  const build = a => { bricks = []; const cols = 8, rows = 4 + Math.min(4, lvl); const bw = a.W / cols; for (let r = 0; r < rows; r++) for (let c2 = 0; c2 < cols; c2++) bricks.push({ x: c2 * bw + 3, y: 40 + r * 22, w: bw - 6, h: 16, hp: r < 2 && lvl > 1 ? 2 : 1, c: ['#e0483e', '#ff9f43', '#f2c14e', '#2fbf73', '#4f8cff', '#a77bf3', '#4fd1e8', '#e0483e'][r] }); };
  const serve = a => { ball = { x: a.W / 2, y: a.H - 60, vx: (E.rand(2) ? 1 : -1) * a.W * .45, vy: -a.H * .55, r: 7, stuck: true }; };
  return canvasGame(el, { id: 'breakout', ar: .72, title: 'Breakout', intro: 'Drag anywhere to move the paddle. Tap to launch.',
    init(a) { lvl = 1; lives = 3; pd = { x: a.W / 2, w: a.W * .22 }; if (a.W) { build(a); serve(a); } },
    drag(x, y, a) { pd.x = Math.max(pd.w / 2, Math.min(a.W - pd.w / 2, x)); }, tap(x, y, a) { if (!ball) { build(a); serve(a); } ball.stuck = false; },
    key(k, a) { if (k === 'left') pd.x -= 30; if (k === 'right') pd.x += 30; if (k === 'action' || k === 'up') ball.stuck = false; pd.x = Math.max(pd.w / 2, Math.min(a.W - pd.w / 2, pd.x)); },
    update(dt, a) { if (!bricks) { build(a); serve(a); } if (ball.stuck) { ball.x = pd.x; ball.y = a.H - 34 - ball.r; return; } ball.x += ball.vx * dt; ball.y += ball.vy * dt;
      if (ball.x < ball.r || ball.x > a.W - ball.r) { ball.vx *= -1; ball.x = Math.max(ball.r, Math.min(a.W - ball.r, ball.x)); } if (ball.y < ball.r) { ball.vy = Math.abs(ball.vy); }
      if (ball.vy > 0 && ball.y > a.H - 34 - ball.r && ball.y < a.H - 20 && Math.abs(ball.x - pd.x) < pd.w / 2 + ball.r) { const o = (ball.x - pd.x) / (pd.w / 2), sp = Math.hypot(ball.vx, ball.vy) * 1.02; ball.vx = sp * Math.sin(o * 1.05); ball.vy = -sp * Math.cos(o * 1.05); E.sfx('hit'); }
      for (const br of bricks) if (br.hp > 0 && ball.x > br.x - ball.r && ball.x < br.x + br.w + ball.r && ball.y > br.y - ball.r && ball.y < br.y + br.h + ball.r) { br.hp--; const ox = Math.min(ball.x - br.x + ball.r, br.x + br.w - ball.x + ball.r), oy = Math.min(ball.y - br.y + ball.r, br.y + br.h - ball.y + ball.r); if (ox < oy) ball.vx *= -1; else ball.vy *= -1; a.add(br.hp ? 5 : 10); E.sfx('tap'); E.vibe(6); break; }
      if (bricks.every(b2 => b2.hp <= 0)) { lvl++; build(a); serve(a); E.sfx('win'); }
      if (ball.y > a.H + 20) { lives--; E.vibe(60); if (lives <= 0) return a.end(); serve(a); } },
    draw(x, a) { const c = a.c; x.fillStyle = c.bg2; x.fillRect(0, 0, a.W, a.H); if (!bricks || !ball) return; bricks.forEach(b2 => { if (b2.hp > 0) { x.fillStyle = b2.c; x.globalAlpha = b2.hp > 1 ? 1 : .85; rr(x, b2.x, b2.y, b2.w, b2.h, 4); } }); x.globalAlpha = 1; x.fillStyle = c.ink; rr(x, pd.x - pd.w / 2, a.H - 34, pd.w, 12, 6); x.beginPath(); x.arc(ball.x, ball.y, ball.r, 0, 7); x.fill(); x.fillStyle = c.mut; x.font = '600 13px Inter'; x.fillText('♥'.repeat(lives) + '  Level ' + lvl, 10, 22); }
  });
}, 'arkanoid bricks');

G('glide', 'Glide', 'Tap to flap through the gaps', 'ti-feather', 'Arcade', el => {
  let bird, pipes, sp, gap, timer;
  return canvasGame(el, { id: 'glide', ar: .66, title: 'Glide', intro: 'Tap or press space to flap',
    init(a) { bird = { y: a.H / 2 || 200, v: 0 }; pipes = []; sp = 150; timer = 0; gap = .3; },
    tap(x, y, a) { bird.v = -a.H * .9; E.sfx('tap'); }, press(x, y, a) { }, key(k, a) { if (k === 'action' || k === 'up') this.tap(0, 0, a); },
    update(dt, a) { bird.v += a.H * 2.4 * dt; bird.y += bird.v * dt; timer -= dt; if (timer <= 0) { timer = 1.45; const g = a.H * gap, top = a.H * .12 + Math.random() * (a.H * .76 - g); pipes.push({ x: a.W + 30, top, g, done: false }); }
      const bx = a.W * .28; for (const p of pipes) { p.x -= sp * dt; if (!p.done && p.x + 30 < bx) { p.done = true; a.add(1); E.sfx('good'); sp += 3; } if (bx + 14 > p.x - 30 && bx - 14 < p.x + 30 && (bird.y - 14 < p.top || bird.y + 14 > p.top + p.g)) return a.end(); }
      pipes = pipes.filter(p => p.x > -60); if (bird.y > a.H - 12 || bird.y < -40) a.end(); },
    draw(x, a) { const c = a.c; x.fillStyle = c.bg2; x.fillRect(0, 0, a.W, a.H); x.fillStyle = c.acc2; pipes.forEach(p => { rr(x, p.x - 30, -10, 60, p.top + 10, 10); rr(x, p.x - 30, p.top + p.g, 60, a.H, 10); });
      const bx = a.W * .28; x.save(); x.translate(bx, bird.y); x.rotate(Math.max(-.5, Math.min(1.2, bird.v / (a.H * 1.6)))); x.fillStyle = c.gold; x.beginPath(); x.ellipse(0, 0, 17, 14, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(6, -4, 5, 0, 7); x.fill(); x.fillStyle = '#111'; x.beginPath(); x.arc(7.5, -4, 2.2, 0, 7); x.fill(); x.fillStyle = '#ff7a3d'; x.beginPath(); x.moveTo(14, 1); x.lineTo(23, 4); x.lineTo(14, 7); x.fill(); x.restore(); }
  });
}, 'flappy bird');

G('pong', 'Pong', 'Beat the CPU — or play a friend on one phone', 'ti-ping-pong', 'Arcade', el => {
  let me, cpu, ball, two = store.get('pong2p', false), sc;
  const wrap = document.createElement('div');
  const serve = (a, dir) => { ball = { x: a.W / 2, y: a.H / 2, vx: (Math.random() - .5) * a.W * .6, vy: dir * a.H * .45 }; };
  const cleanup = canvasGame(el, { id: 'pong', ar: .62, title: 'Pong', intro: two ? 'Two players: each drags on their own half. First to 7.' : 'Drag to move. First to 7 wins.', scoreLabel: 'You',
    init(a) { me = { x: a.W / 2 }; cpu = { x: a.W / 2 }; sc = [0, 0]; if (a.W) serve(a, 1); },
    drag(x, y, a) { const w = a.W * .22; x = Math.max(w / 2, Math.min(a.W - w / 2, x)); if (two && y < a.H / 2) cpu.x = x; else me.x = x; },
    key(k) { if (k === 'left') me.x -= 30; if (k === 'right') me.x += 30; },
    update(dt, a) { if (!ball) serve(a, 1); const w = a.W * .22; ball.x += ball.vx * dt; ball.y += ball.vy * dt; if (ball.x < 8 || ball.x > a.W - 8) ball.vx *= -1;
      if (!two) { const t = ball.x + (ball.vy < 0 ? 0 : (a.W / 2 - ball.x) * .5); cpu.x += Math.max(-a.W * .9 * dt, Math.min(a.W * .9 * dt, t - cpu.x)); }
      if (ball.vy > 0 && ball.y > a.H - 30 && ball.y < a.H - 14 && Math.abs(ball.x - me.x) < w / 2 + 8) { ball.vy *= -1.06; ball.vx += (ball.x - me.x) * 4; E.sfx('hit'); }
      if (ball.vy < 0 && ball.y < 30 && ball.y > 14 && Math.abs(ball.x - cpu.x) < w / 2 + 8) { ball.vy *= -1.06; ball.vx += (ball.x - cpu.x) * 4; E.sfx('hit'); }
      if (ball.y > a.H + 10) { sc[1]++; serve(a, -1); E.vibe(40); } if (ball.y < -10) { sc[0]++; a.add(1); serve(a, 1); E.sfx('good'); }
      if (sc[0] >= 7) a.win(two ? 'Bottom player wins' : 'You win'); else if (sc[1] >= 7) { if (two) a.win('Top player wins'); else a.end('CPU wins'); } },
    draw(x, a) { const c = a.c, w = a.W * .22; x.fillStyle = c.bg2; x.fillRect(0, 0, a.W, a.H); x.setLineDash([8, 8]); x.strokeStyle = c.bg3; x.lineWidth = 3; x.beginPath(); x.moveTo(0, a.H / 2); x.lineTo(a.W, a.H / 2); x.stroke(); x.setLineDash([]);
      x.fillStyle = c.mut; x.font = '700 40px Space Grotesk'; x.textAlign = 'center'; x.fillText(sc ? sc[1] : 0, a.W / 2, a.H / 2 - 20); x.fillText(sc ? sc[0] : 0, a.W / 2, a.H / 2 + 52); x.textAlign = 'start';
      x.fillStyle = c.ink; if (me) rr(x, me.x - w / 2, a.H - 26, w, 10, 5); x.fillStyle = c.red; if (cpu) rr(x, cpu.x - w / 2, 16, w, 10, 5); if (ball) { x.fillStyle = c.acc2; x.beginPath(); x.arc(ball.x, ball.y, 8, 0, 7); x.fill(); } }
  });
  wrap.innerHTML = `<div class="row" style="justify-content:center;margin-top:10px"><label class="row" style="gap:8px"><input type="checkbox" id="p2" ${two ? 'checked' : ''}> Two players on this device</label></div>`;
  el.querySelector('.gwrap').append(wrap);
  $('#p2', el).onchange = e => { store.set('pong2p', e.target.checked); E.go('t-pong'); };
  return cleanup;
}, 'table tennis 2 player');

G('dodge', 'Dodge', 'Drag to dodge the falling blocks', 'ti-meteor', 'Arcade', el => {
  let px, rocks, spawn, lvl;
  return canvasGame(el, { id: 'dodge', ar: .66, title: 'Dodge', intro: 'Drag left and right. Survive as long as you can.', scoreLabel: 'Seconds',
    init(a) { px = a.W / 2; rocks = []; spawn = 0; lvl = 1; },
    drag(x, y, a) { px = Math.max(16, Math.min(a.W - 16, x)); }, key(k, a) { if (k === 'left') px -= 28; if (k === 'right') px += 28; },
    update(dt, a) { a.set(Math.floor(a.t)); lvl = 1 + a.t / 12; spawn -= dt; if (spawn <= 0) { spawn = Math.max(.18, .7 / lvl); const s = 14 + Math.random() * 30; rocks.push({ x: Math.random() * a.W, y: -s, s, v: (a.H * .35 + Math.random() * a.H * .3) * Math.min(2.4, lvl * .8) }); }
      rocks.forEach(r => r.y += r.v * dt); rocks = rocks.filter(r => r.y < a.H + 60); const py = a.H - 40; if (rocks.some(r => Math.abs(r.x - px) < r.s / 2 + 13 && Math.abs(r.y - py) < r.s / 2 + 13)) a.end(); },
    draw(x, a) { const c = a.c; x.fillStyle = c.bg2; x.fillRect(0, 0, a.W, a.H); x.fillStyle = c.red; rocks.forEach(r => rr(x, r.x - r.s / 2, r.y - r.s / 2, r.s, r.s, r.s * .25)); x.fillStyle = c.ink; x.beginPath(); x.moveTo(px, a.H - 58); x.lineTo(px + 16, a.H - 24); x.lineTo(px - 16, a.H - 24); x.closePath(); x.fill(); }
  });
}, 'avoid survive');

G('stack', 'Stack', 'Tap to drop the block — build the tallest tower', 'ti-stack-2', 'Arcade', el => {
  let tower, cur, dir, cam;
  const H0 = 26;
  return canvasGame(el, { id: 'stack', ar: .66, title: 'Stack', intro: 'Tap to place each block. Overhangs get sliced off.',
    init(a) { const w = (a.W || 300) * .6; tower = [{ x: ((a.W || 300) - w) / 2, w }]; cur = { x: 0, w, v: 1 }; dir = 1; cam = 0; },
    tap(x, y, a) { const top = tower[tower.length - 1]; const l = Math.max(top.x, cur.x), r = Math.min(top.x + top.w, cur.x + cur.w); if (r <= l) { a.end(); return; } const perfect = Math.abs(cur.x - top.x) < 4; const nb = perfect ? { x: top.x, w: top.w } : { x: l, w: r - l }; tower.push(nb); a.add(perfect ? 2 : 1); E.sfx(perfect ? 'good' : 'tap'); E.vibe(perfect ? 20 : 8); cur = { x: dir > 0 ? -nb.w : a.W, w: nb.w }; dir *= -1; },
    key(k, a) { if (k === 'action' || k === 'down') this.tap(0, 0, a); },
    update(dt, a) { const sp = a.W * (.55 + tower.length * .02); cur.x += (dir > 0 ? 1 : -1) * sp * dt; if (cur.x > a.W) { dir = -1; } if (cur.x + cur.w < 0) { dir = 1; } const target = Math.max(0, tower.length * H0 - a.H * .55); cam += (target - cam) * Math.min(1, dt * 6); },
    draw(x, a) { const c = a.c; x.fillStyle = c.bg2; x.fillRect(0, 0, a.W, a.H); const base = a.H - 20 + cam; tower.forEach((t, i) => { x.fillStyle = `hsl(${150 + i * 9} 55% ${i % 2 ? 58 : 50}%)`; rr(x, t.x, base - (i + 1) * H0, t.w, H0 - 2, 4); }); if (cur) { x.fillStyle = c.ink; rr(x, cur.x, base - (tower.length + 1) * H0, cur.w, H0 - 2, 4); } }
  });
}, 'tower tap');

G('invaders', 'Space defense', 'Drag the ship, auto-fire, clear the waves', 'ti-rocket', 'Arcade', el => {
  let ship, shots, foes, eshots, cool, dirx, wave, lives;
  const spawn = a => { foes = []; const cols = 7, rows = Math.min(5, 2 + wave); for (let r = 0; r < rows; r++) for (let c2 = 0; c2 < cols; c2++) foes.push({ x: 30 + c2 * (a.W - 60) / (cols - 1), y: 40 + r * 32, alive: true, t: r }); dirx = 1; };
  return canvasGame(el, { id: 'invaders', ar: .66, title: 'Space defense', intro: 'Drag to move. Your ship fires automatically.',
    init(a) { ship = { x: (a.W || 300) / 2 }; shots = []; eshots = []; cool = 0; wave = 1; lives = 3; if (a.W) spawn(a); },
    drag(x, y, a) { ship.x = Math.max(18, Math.min(a.W - 18, x)); }, key(k) { if (k === 'left') ship.x -= 24; if (k === 'right') ship.x += 24; },
    update(dt, a) { if (!foes) spawn(a); cool -= dt; if (cool <= 0) { cool = .32; shots.push({ x: ship.x, y: a.H - 50 }); }
      shots.forEach(s => s.y -= a.H * 1.1 * dt); shots = shots.filter(s => s.y > -10);
      const alive = foes.filter(f => f.alive); let edge = false; const sp = (24 + wave * 8 + (40 - alive.length)) * dt; alive.forEach(f => { f.x += dirx * sp; if (f.x < 16 || f.x > a.W - 16) edge = true; }); if (edge) { dirx *= -1; alive.forEach(f => f.y += 14); }
      if (Math.random() < dt * (.6 + wave * .25) && alive.length) { const f = alive[E.rand(alive.length)]; eshots.push({ x: f.x, y: f.y }); }
      eshots.forEach(s => s.y += a.H * .45 * dt); eshots = eshots.filter(s => s.y < a.H + 10);
      for (const s of shots) for (const f of alive) if (f.alive && Math.abs(s.x - f.x) < 15 && Math.abs(s.y - f.y) < 12) { f.alive = false; s.y = -99; a.add(10); E.sfx('tap'); }
      for (const s of eshots) if (Math.abs(s.x - ship.x) < 16 && Math.abs(s.y - (a.H - 36)) < 14) { s.y = a.H + 99; lives--; E.vibe(60); E.sfx('bad'); if (lives <= 0) return a.end(); }
      if (alive.some(f => f.y > a.H - 70)) return a.end('Invaded');
      if (!foes.some(f => f.alive)) { wave++; a.add(50); spawn(a); E.sfx('win'); } },
    draw(x, a) { const c = a.c; x.fillStyle = '#0b0d0c'; x.fillRect(0, 0, a.W, a.H); x.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 40; i++) x.fillRect((i * 97) % a.W, (i * 53 + (a.t * 20 * (1 + i % 3))) % a.H, 1.5, 1.5);
      if (!foes) return; foes.forEach(f => { if (!f.alive) return; x.fillStyle = ['#e0483e', '#f2c14e', '#a77bf3', '#4fd1e8', '#2fbf73'][f.t % 5]; rr(x, f.x - 13, f.y - 9, 26, 18, 6); x.fillStyle = '#0b0d0c'; x.fillRect(f.x - 7, f.y - 3, 4, 4); x.fillRect(f.x + 3, f.y - 3, 4, 4); });
      x.fillStyle = '#b8f5d0'; shots.forEach(s => x.fillRect(s.x - 1.5, s.y - 8, 3, 10)); x.fillStyle = '#ff8a8a'; eshots.forEach(s => x.fillRect(s.x - 2, s.y, 4, 9));
      x.fillStyle = '#fff'; x.beginPath(); x.moveTo(ship.x, a.H - 52); x.lineTo(ship.x + 17, a.H - 24); x.lineTo(ship.x - 17, a.H - 24); x.closePath(); x.fill(); x.fillStyle = '#9aa39e'; x.font = '600 13px Inter'; x.fillText('♥'.repeat(lives) + '  Wave ' + wave, 10, a.H - 6); }
  });
}, 'shooter invaders space');

/* ================= PUZZLE (DOM) ================= */
const hud = (el, items) => `<div class="ghud">${items.map(([id, t, v]) => `<div class="stat"><span>${t}</span><b id="${id}">${v}</b></div>`).join('')}</div>`;

G('2048', '2048', 'Swipe to merge tiles up to 2048', 'ti-square-number-2', 'Puzzle', el => {
  let g, sc, won;
  const C = { 2: '#eef2ef', 4: '#dff3e6', 8: '#b8f5d0', 16: '#7ee0a8', 32: '#2fbf73', 64: '#1f9d5c', 128: '#f2c14e', 256: '#f0a92e', 512: '#ff9f43', 1024: '#e0483e', 2048: '#0b0d0c' };
  el.innerHTML = `<div class="gwrap">${hud(el, [['s', 'Score', 0], ['b', 'Best', best('2048') ?? 0]])}<div class="gbox"><div class="cellgrid" id="bd" style="grid-template-columns:repeat(4,1fr);background:var(--bg3);padding:8px;border-radius:16px;touch-action:none"></div><div class="over" id="ov" style="display:none"></div></div><button class="btn" id="nw"><i class="ti ti-refresh"></i>New game</button><p class="mut small">Swipe on the board or use arrow keys.</p></div>`;
  const add = () => { const e = []; g.forEach((r, i) => r.forEach((v, j) => { if (!v) e.push([i, j]); })); if (!e.length) return null; const [i, j] = e[E.rand(e.length)]; g[i][j] = E.rand(10) ? 2 : 4; return i * 4 + j; };
  const draw = (pop = -1, merged = []) => { $('#bd', el).innerHTML = g.flat().map((v, k) => `<button tabindex="-1" style="background:${v ? C[v] || '#0b0d0c' : 'var(--bg2)'};color:${v >= 2048 || (v >= 32 && v <= 64) || v === 1024 ? '#fff' : '#0b0d0c'};font-size:${v >= 1024 ? 'clamp(14px,4.5vw,24px)' : ''};${k === pop ? 'animation:pop .2s' : merged.includes(k) ? 'animation:pop .15s' : ''}">${v || ''}</button>`).join(''); $('#s', el).textContent = sc; };
  const slide = row => { const a = row.filter(Boolean), out = [], mg = []; for (let i = 0; i < a.length; i++) { if (a[i] === a[i + 1]) { out.push(a[i] * 2); sc += a[i] * 2; mg.push(out.length - 1); if (a[i] * 2 === 2048 && !won) { won = true; setTimeout(() => { E.sfx('win'); E.toast('2048! Keep going for a high score'); }, 200); } i++; } else out.push(a[i]); } while (out.length < 4) out.push(0); return [out, mg]; };
  const move = d => { const before = JSON.stringify(g); const merged = [];
    for (let i = 0; i < 4; i++) { let line = [0, 1, 2, 3].map(j => d === 'left' ? g[i][j] : d === 'right' ? g[i][3 - j] : d === 'up' ? g[j][i] : g[3 - j][i]); const [o, mg] = slide(line); o.forEach((v, j) => { const [r, c2] = d === 'left' ? [i, j] : d === 'right' ? [i, 3 - j] : d === 'up' ? [j, i] : [3 - j, i]; g[r][c2] = v; if (mg.includes(j)) merged.push(r * 4 + c2); }); }
    if (JSON.stringify(g) === before) return; E.sfx(merged.length ? 'good' : 'tap'); const p = add(); draw(p, merged);
    if (!g.flat().includes(0) && ![0, 1, 2, 3].some(i => [0, 1, 2].some(j => g[i][j] === g[i][j + 1] || g[j][i] === g[j + 1][i]))) { const b = best('2048', sc); $('#b', el).textContent = b; $('#ov', el).style.display = 'grid'; $('#ov', el).innerHTML = `<div><div class="disp" style="font-size:28px;font-weight:700">No moves left</div><p class="mut">Score ${sc}</p><button class="btn pri" id="ag">Play again</button></div>`; $('#ag', el).onclick = nw; E.sfx('bad'); } else { $('#b', el).textContent = Math.max(sc, best('2048') || 0); best('2048', sc); }
    store.set('g2048', { g, sc, won }); };
  const nw = () => { g = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]; sc = 0; won = false; add(); add(); $('#ov', el).style.display = 'none'; draw(); store.set('g2048', { g, sc, won }); };
  const sv = store.get('g2048', null); if (sv) { ({ g, sc, won } = sv); draw(); } else nw();
  $('#nw', el).onclick = nw;
  let st = null; const bd = $('#bd', el);
  bd.onpointerdown = e => { st = [e.clientX, e.clientY]; }; bd.onpointerup = e => { if (!st) return; const dx = e.clientX - st[0], dy = e.clientY - st[1]; st = null; if (Math.hypot(dx, dy) < 22) return; move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')); };
  const kd = e => { const m = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[e.key]; if (m) { e.preventDefault(); move(m); } };
  addEventListener('keydown', kd); return () => removeEventListener('keydown', kd);
}, 'merge numbers');

G('mines', 'Minesweeper', 'Clear the field without hitting a mine', 'ti-bomb', 'Puzzle', el => {
  const L = { Easy: [9, 9, 10], Medium: [12, 12, 24], Hard: [14, 16, 40] }; let lv = store.get('minesLv', 'Easy'), R, Cc, M, b, open, flag, over, first, t0, iv, flagMode = false;
  el.innerHTML = `<div class="gwrap"><div class="seg" id="lv">${Object.keys(L).map(k => `<button aria-pressed="${k === lv}" data-l="${k}">${k}</button>`).join('')}</div>${hud(el, [['ml', 'Mines left', 0], ['mt', 'Time', 0], ['mb', 'Best', '—']])}<div class="cellgrid" id="mg" style="gap:3px"></div><div class="row"><button class="btn" id="mf"><i class="ti ti-flag"></i>Flag mode: off</button><button class="btn" id="mn"><i class="ti ti-refresh"></i>New</button></div><p class="mut small">Tap to reveal. Long-press or use flag mode to mark a mine.</p></div>`;
  const nb = (i, j) => [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]].map(([a, c2]) => [i + a, j + c2]).filter(([a, c2]) => a >= 0 && c2 >= 0 && a < R && c2 < Cc);
  const nw = () => { [R, Cc, M] = L[lv]; b = Array.from({ length: R }, () => Array(Cc).fill(0)); open = new Set(); flag = new Set(); over = false; first = true; clearInterval(iv); $('#mt', el).textContent = 0; const bb = best('mines-' + lv); $('#mb', el).textContent = bb == null ? '—' : bb + 's'; draw(); };
  const lay = (si, sj) => { let n = 0; while (n < M) { const i = E.rand(R), j = E.rand(Cc); if (b[i][j] === -1 || (Math.abs(i - si) <= 1 && Math.abs(j - sj) <= 1)) continue; b[i][j] = -1; n++; } for (let i = 0; i < R; i++) for (let j = 0; j < Cc; j++) if (b[i][j] !== -1) b[i][j] = nb(i, j).filter(([a, c2]) => b[a][c2] === -1).length; t0 = Date.now(); iv = setInterval(() => $('#mt', el).textContent = Math.floor((Date.now() - t0) / 1000), 500); };
  const reveal = (i, j) => { const k = i * Cc + j; if (open.has(k) || flag.has(k)) return; open.add(k); if (b[i][j] === 0) nb(i, j).forEach(([a, c2]) => reveal(a, c2)); };
  const NC = ['', '#2f7bff', '#1f9d5c', '#e0483e', '#6b3fd1', '#b5651d', '#0aa3a3', '#333', '#888'];
  const draw = () => { const g = $('#mg', el); g.style.gridTemplateColumns = `repeat(${Cc},1fr)`; g.style.maxWidth = Math.min(520, Cc * 40) + 'px';
    g.innerHTML = b.flatMap((r, i) => r.map((v, j) => { const k = i * Cc + j, o = open.has(k), f = flag.has(k); return `<button data-k="${k}" style="border-radius:6px;font-size:clamp(12px,3.6vw,18px);${o ? `background:var(--bg3);color:${NC[v] || '#e0483e'}` : 'background:var(--bg2)'}">${o ? (v === -1 ? '✸' : v || '') : f ? '<i class="ti ti-flag" style="color:#e0483e"></i>' : ''}</button>`; })).join(''); $('#ml', el).textContent = M - flag.size; };
  const act = (k, fl) => { if (over) return; const i = Math.floor(k / Cc), j = k % Cc; if (fl) { if (open.has(k)) return; flag.has(k) ? flag.delete(k) : flag.add(k); E.vibe(15); draw(); return; } if (flag.has(k)) return; if (first) { lay(i, j); first = false; }
    if (open.has(k) && b[i][j] > 0) { const ns = nb(i, j); if (ns.filter(([a, c2]) => flag.has(a * Cc + c2)).length === b[i][j]) ns.forEach(([a, c2]) => { if (!flag.has(a * Cc + c2)) { if (b[a][c2] === -1) { boom(); } reveal(a, c2); } }); }
    else if (b[i][j] === -1) return boom(); else reveal(i, j);
    E.sfx('tap'); draw(); if (open.size === R * Cc - M) { over = true; clearInterval(iv); const s = Math.floor((Date.now() - t0) / 1000); const bb = best('mines-' + lv, s, true); $('#mb', el).textContent = bb + 's'; E.sfx('win'); E.toast(`Cleared in ${s}s`); } };
  const boom = () => { over = true; clearInterval(iv); for (let i = 0; i < R; i++) for (let j = 0; j < Cc; j++) if (b[i][j] === -1) open.add(i * Cc + j); draw(); E.sfx('bad'); E.vibe([80, 40, 80]); E.toast('Boom — tap New to retry'); };
  let lp = null, lpk = null, fired = false;
  const g = $('#mg', el);
  g.onpointerdown = e => { const t = e.target.closest('[data-k]'); if (!t) return; fired = false; lpk = +t.dataset.k; lp = setTimeout(() => { fired = true; act(lpk, true); }, 420); };
  g.onpointerup = e => { clearTimeout(lp); const t = e.target.closest('[data-k]'); if (!t || fired) return; act(+t.dataset.k, flagMode); };
  g.onpointerleave = () => clearTimeout(lp); g.oncontextmenu = e => { e.preventDefault(); const t = e.target.closest('[data-k]'); if (t && !fired) act(+t.dataset.k, true); };
  $('#mf', el).onclick = e => { flagMode = !flagMode; e.currentTarget.innerHTML = `<i class="ti ti-flag"></i>Flag mode: ${flagMode ? 'on' : 'off'}`; e.currentTarget.classList.toggle('acc', flagMode); };
  $('#mn', el).onclick = nw; $('#lv', el).onclick = e => { const x = e.target.closest('[data-l]'); if (!x) return; lv = x.dataset.l; store.set('minesLv', lv); $$('#lv button', el).forEach(y => y.setAttribute('aria-pressed', y === x)); nw(); };
  nw(); return () => clearInterval(iv);
}, 'mines bomb flag');

G('sudoku', 'Sudoku', 'Fresh puzzles with notes and hints', 'ti-grid-dots', 'Puzzle', el => {
  let sol, puz, cur, notes, sel = -1, noteMode = false, lv = store.get('sudLv', 'Medium'), mistakes;
  el.innerHTML = `<div class="gwrap"><div class="seg" id="lv">${['Easy', 'Medium', 'Hard'].map(k => `<button aria-pressed="${k === lv}" data-l="${k}">${k}</button>`).join('')}</div><div id="sg" style="display:grid;grid-template-columns:repeat(9,1fr);width:100%;max-width:460px;aspect-ratio:1;border:2px solid var(--ink);border-radius:8px;overflow:hidden;touch-action:manipulation"></div><div class="cellgrid" id="np" style="grid-template-columns:repeat(9,1fr);max-width:460px;gap:4px"></div><div class="row"><button class="btn sm" id="nt"><i class="ti ti-pencil"></i>Notes: off</button><button class="btn sm" id="er"><i class="ti ti-eraser"></i>Erase</button><button class="btn sm" id="hn"><i class="ti ti-bulb"></i>Hint</button><button class="btn sm" id="nn"><i class="ti ti-refresh"></i>New</button></div><p class="mut small" id="sm"></p></div>`;
  const ok = (g, k, v) => { const r = Math.floor(k / 9), c2 = k % 9, br = r - r % 3, bc = c2 - c2 % 3; for (let i = 0; i < 9; i++) if (g[r * 9 + i] === v || g[i * 9 + c2] === v || g[(br + Math.floor(i / 3)) * 9 + bc + i % 3] === v) return false; return true; };
  const fill = g => { const k = g.indexOf(0); if (k < 0) return true; for (const v of E.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9])) if (ok(g, k, v)) { g[k] = v; if (fill(g)) return true; g[k] = 0; } return false; };
  const count = (g, lim = 2) => { const k = g.indexOf(0); if (k < 0) return 1; let n = 0; for (let v = 1; v <= 9 && n < lim; v++) if (ok(g, k, v)) { g[k] = v; n += count(g, lim - n); g[k] = 0; } return n; };
  const gen = () => { sol = Array(81).fill(0); fill(sol); puz = sol.slice(); const target = { Easy: 40, Medium: 32, Hard: 27 }[lv]; let clues = 81; for (const k of E.shuffle([...Array(81).keys()])) { if (clues <= target) break; const v = puz[k]; puz[k] = 0; if (count(puz.slice()) !== 1) puz[k] = v; else clues--; } cur = puz.slice(); notes = Array.from({ length: 81 }, () => new Set()); sel = -1; mistakes = 0; store.set('sud', { sol, puz, cur, lv }); draw(); };
  const draw = () => { const sv = sel >= 0 ? cur[sel] : 0; $('#sg', el).innerHTML = cur.map((v, k) => { const r = Math.floor(k / 9), c2 = k % 9, given = puz[k] !== 0, peer = sel >= 0 && (Math.floor(sel / 9) === r || sel % 9 === c2 || (Math.floor(sel / 27) === Math.floor(k / 27) && Math.floor(sel % 9 / 3) === Math.floor(c2 / 3))), wrong = v && v !== sol[k];
    return `<button data-k="${k}" style="border:0;border-right:${c2 % 3 === 2 && c2 < 8 ? '2px solid var(--ink)' : '1px solid var(--line)'};border-bottom:${r % 3 === 2 && r < 8 ? '2px solid var(--ink)' : '1px solid var(--line)'};background:${k === sel ? 'var(--acc)' : sv && v === sv ? 'color-mix(in srgb,var(--acc) 45%,var(--bg))' : peer ? 'var(--bg2)' : 'var(--bg)'};color:${wrong ? 'var(--bad)' : given ? 'var(--ink)' : 'var(--acctxt)'};font:${given ? 700 : 500} clamp(15px,4.6vw,24px) 'Space Grotesk';padding:0;cursor:pointer;display:grid;place-items:center">${v || (notes[k].size ? `<span style="display:grid;grid-template-columns:repeat(3,1fr);font-size:clamp(7px,2vw,10px);line-height:1.1;color:var(--mut);width:90%">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<span>${notes[k].has(n) ? n : ''}</span>`).join('')}</span>` : '')}</button>`; }).join('');
    $('#np', el).innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-n="${n}" style="aspect-ratio:.8;${cur.filter(v => v === n).length >= 9 ? 'opacity:.3' : ''}">${n}</button>`).join(''); $('#sm', el).textContent = `${lv} · ${cur.filter((v, k) => v === sol[k]).length}/81 · mistakes ${mistakes}`; };
  const put = n => { if (sel < 0 || puz[sel]) return; if (noteMode && n) { notes[sel].has(n) ? notes[sel].delete(n) : notes[sel].add(n); } else { cur[sel] = n; if (n) { notes[sel].clear(); if (n !== sol[sel]) { mistakes++; E.sfx('bad'); E.vibe(40); } else E.sfx('tap'); } } store.set('sud', { sol, puz, cur, lv }); draw(); if (cur.every((v, k) => v === sol[k])) { E.sfx('win'); E.toast('Solved!'); } };
  $('#sg', el).onclick = e => { const b = e.target.closest('[data-k]'); if (b) { sel = +b.dataset.k; draw(); } };
  $('#np', el).onclick = e => { const b = e.target.closest('[data-n]'); if (b) put(+b.dataset.n); };
  $('#er', el).onclick = () => put(0); $('#hn', el).onclick = () => { const e2 = cur.map((v, k) => v !== sol[k] ? k : -1).filter(k => k >= 0); if (!e2.length) return; const k = sel >= 0 && cur[sel] !== sol[sel] ? sel : e2[E.rand(e2.length)]; cur[k] = sol[k]; sel = k; draw(); };
  $('#nt', el).onclick = e => { noteMode = !noteMode; e.currentTarget.innerHTML = `<i class="ti ti-pencil"></i>Notes: ${noteMode ? 'on' : 'off'}`; e.currentTarget.classList.toggle('acc', noteMode); };
  $('#nn', el).onclick = () => { $('#sm', el).textContent = 'Generating…'; setTimeout(gen, 20); };
  $('#lv', el).onclick = e => { const x = e.target.closest('[data-l]'); if (!x) return; lv = x.dataset.l; store.set('sudLv', lv); $$('#lv button', el).forEach(y => y.setAttribute('aria-pressed', y === x)); setTimeout(gen, 20); };
  const kd = e => { if (/^[1-9]$/.test(e.key)) put(+e.key); if (e.key === 'Backspace' || e.key === '0') put(0); const mv = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -9, ArrowDown: 9 }[e.key]; if (mv && sel >= 0) { e.preventDefault(); sel = (sel + mv + 81) % 81; draw(); } };
  addEventListener('keydown', kd);
  const sv = store.get('sud', null); if (sv && sv.lv === lv) { ({ sol, puz, cur } = sv); notes = Array.from({ length: 81 }, () => new Set()); mistakes = 0; draw(); } else setTimeout(gen, 20);
  return () => removeEventListener('keydown', kd);
}, 'numbers logic');

G('fifteen', 'Sliding 15', 'Slide tiles into order', 'ti-layout-grid', 'Puzzle', el => {
  let t, moves, t0;
  el.innerHTML = `<div class="gwrap">${hud(el, [['fm', 'Moves', 0], ['fb', 'Best', best('fifteen') ?? '—']])}<div class="cellgrid" id="fg" style="grid-template-columns:repeat(4,1fr);background:var(--bg3);padding:8px;border-radius:16px"></div><button class="btn" id="fn"><i class="ti ti-refresh"></i>Shuffle</button></div>`;
  const draw = () => { $('#fg', el).innerHTML = t.map((v, k) => `<button data-k="${k}" style="${v ? (v === k + 1 ? 'background:var(--acc);color:var(--accink)' : 'background:var(--bg)') : 'background:transparent'}">${v || ''}</button>`).join(''); $('#fm', el).textContent = moves; };
  const nw = () => { t = [...Array(15).keys()].map(x => x + 1).concat(0); let e = 15, prev = -1; for (let i = 0; i < 300; i++) { const n = [e - 4, e + 4, e % 4 ? e - 1 : -1, e % 4 < 3 ? e + 1 : -1].filter(x => x >= 0 && x < 16 && x !== prev); const m = n[E.rand(n.length)]; [t[e], t[m]] = [t[m], t[e]]; prev = e; e = m; } moves = 0; draw(); };
  $('#fg', el).onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const k = +b.dataset.k, z = t.indexOf(0); if ((Math.abs(k - z) === 1 && Math.floor(k / 4) === Math.floor(z / 4)) || Math.abs(k - z) === 4) { [t[k], t[z]] = [t[z], t[k]]; moves++; E.sfx('tap'); draw(); if (t.slice(0, 15).every((v, i) => v === i + 1)) { const bb = best('fifteen', moves, true); $('#fb', el).textContent = bb; E.sfx('win'); E.toast(`Solved in ${moves} moves`); } } };
  $('#fn', el).onclick = nw; nw();
}, '15 puzzle slide');

G('lights', 'Lights out', 'Turn every light off', 'ti-bulb-off', 'Puzzle', el => {
  let g, moves;
  el.innerHTML = `<div class="gwrap">${hud(el, [['lm', 'Moves', 0], ['lb', 'Best', best('lights') ?? '—']])}<div class="cellgrid" id="lg" style="grid-template-columns:repeat(5,1fr);max-width:400px"></div><button class="btn" id="ln"><i class="ti ti-refresh"></i>New puzzle</button><p class="mut small">Tapping a light flips it and its neighbours.</p></div>`;
  const flip = (k, a = g) => [k, k - 5, k + 5, k % 5 ? k - 1 : -1, k % 5 < 4 ? k + 1 : -1].forEach(x => { if (x >= 0 && x < 25) a[x] = !a[x]; });
  const draw = () => { $('#lg', el).innerHTML = g.map((v, k) => `<button data-k="${k}" style="background:${v ? '#f2c14e' : 'var(--bg2)'};box-shadow:${v ? '0 0 18px rgba(242,193,78,.6)' : 'none'}"></button>`).join(''); $('#lm', el).textContent = moves; };
  const nw = () => { g = Array(25).fill(false); for (let i = 0; i < 10; i++) flip(E.rand(25)); if (!g.some(Boolean)) flip(12); moves = 0; draw(); };
  $('#lg', el).onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; flip(+b.dataset.k); moves++; E.sfx('tap'); draw(); if (!g.some(Boolean)) { $('#lb', el).textContent = best('lights', moves, true); E.sfx('win'); E.toast(`All dark in ${moves} moves`); } };
  $('#ln', el).onclick = nw; nw();
}, 'logic toggle');

G('memory', 'Memory match', 'Flip cards and find the pairs', 'ti-cards', 'Puzzle', el => {
  const I = ['ti-anchor', 'ti-ship', 'ti-truck', 'ti-plane', 'ti-package', 'ti-coin', 'ti-world', 'ti-key', 'ti-rocket', 'ti-moon'];
  let cards, open, found, moves, lock, size = store.get('memSize', 16), t0, iv;
  el.innerHTML = `<div class="gwrap"><div class="seg" id="ms"><button aria-pressed="${size === 16}" data-s="16">4×4</button><button aria-pressed="${size === 20}" data-s="20">4×5</button></div>${hud(el, [['mm', 'Moves', 0], ['mt', 'Time', 0], ['mb', 'Best', '—']])}<div class="cellgrid" id="mg" style="grid-template-columns:repeat(4,1fr);max-width:420px;perspective:800px"></div><button class="btn" id="mn"><i class="ti ti-refresh"></i>New game</button></div>`;
  const nw = () => { cards = E.shuffle([...I.slice(0, size / 2), ...I.slice(0, size / 2)]); open = []; found = new Set(); moves = 0; lock = false; clearInterval(iv); t0 = 0; $('#mt', el).textContent = 0; const b = best('mem' + size); $('#mb', el).textContent = b == null ? '—' : b; $('#mm', el).textContent = 0;
    $('#mg', el).innerHTML = cards.map((c2, k) => `<button data-k="${k}" style="transition:transform .3s,background .3s"></button>`).join(''); };
  $('#mg', el).onclick = e => { const b = e.target.closest('[data-k]'); if (!b || lock) return; const k = +b.dataset.k; if (found.has(k) || open.includes(k)) return; if (!t0) { t0 = Date.now(); iv = setInterval(() => $('#mt', el).textContent = Math.floor((Date.now() - t0) / 1000), 500); }
    b.style.transform = 'rotateY(180deg)'; b.style.background = 'var(--acc)'; setTimeout(() => { b.innerHTML = `<i class="ti ${cards[k]}" style="transform:rotateY(180deg);color:var(--accink);font-size:28px"></i>`; }, 120); open.push(k); E.sfx('tap');
    if (open.length === 2) { moves++; $('#mm', el).textContent = moves; const [a, c2] = open; open = []; if (cards[a] === cards[c2]) { found.add(a); found.add(c2); E.sfx('good'); setTimeout(() => [a, c2].forEach(x => { const y = $(`[data-k="${x}"]`, el); y.style.background = '#2fbf73'; }), 250); if (found.size === size) { clearInterval(iv); $('#mb', el).textContent = best('mem' + size, moves, true); E.sfx('win'); E.toast(`Done in ${moves} moves`); } }
      else { lock = true; setTimeout(() => { [a, c2].forEach(x => { const y = $(`[data-k="${x}"]`, el); y.style.transform = ''; y.style.background = ''; y.innerHTML = ''; }); lock = false; }, 750); } } };
  $('#mn', el).onclick = nw; $('#ms', el).onclick = e => { const x = e.target.closest('[data-s]'); if (!x) return; size = +x.dataset.s; store.set('memSize', size); $$('#ms button', el).forEach(y => y.setAttribute('aria-pressed', y === x)); nw(); };
  nw(); return () => clearInterval(iv);
}, 'pairs concentration');

G('simon', 'Simon', 'Repeat the growing light-and-sound sequence', 'ti-circles', 'Puzzle', el => {
  const CO = ['#2fbf73', '#e0483e', '#f2c14e', '#4f8cff']; let seq, pos, play = false;
  el.innerHTML = `<div class="gwrap">${hud(el, [['ss', 'Round', 0], ['sb', 'Best', best('simon') ?? 0]])}<div id="sp" style="display:grid;grid-template-columns:1fr 1fr;gap:12px;width:min(340px,86vw);aspect-ratio:1">${CO.map((c2, i) => `<button data-i="${i}" style="border:0;border-radius:${['100% 12px 12px 12px', '12px 100% 12px 12px', '12px 12px 12px 100%', '12px 12px 100% 12px'][i]};background:${c2};opacity:.45;cursor:pointer;transition:opacity .12s,transform .12s"></button>`).join('')}</div><button class="btn pri" id="sgo"><i class="ti ti-player-play"></i>Start</button><p class="mut small" id="sst">Watch, then repeat.</p></div>`;
  const flash = async i => { const b = $(`[data-i="${i}"]`, el); b.style.opacity = 1; b.style.transform = 'scale(.97)'; E.sfx('tone' + (i + 1)); await E.sleep(320); b.style.opacity = .45; b.style.transform = ''; await E.sleep(120); };
  const show = async () => { play = false; $('#sst', el).textContent = 'Watch…'; await E.sleep(500); for (const i of seq) await flash(i); pos = 0; play = true; $('#sst', el).textContent = 'Your turn'; };
  $('#sgo', el).onclick = () => { seq = [E.rand(4)]; $('#ss', el).textContent = 1; show(); };
  $('#sp', el).onclick = async e => { const b = e.target.closest('[data-i]'); if (!b || !play) return; const i = +b.dataset.i; flash(i); E.vibe(10); if (i !== seq[pos]) { play = false; $('#sb', el).textContent = best('simon', seq.length - 1); $('#sst', el).textContent = `Wrong — you reached round ${seq.length}. Tap Start.`; E.sfx('bad'); E.vibe(80); return; } pos++; if (pos === seq.length) { play = false; seq.push(E.rand(4)); $('#ss', el).textContent = seq.length; await E.sleep(400); show(); } };
}, 'memory sequence sound');

/* ================= BOARD ================= */
const modeBar = (id, vsLabel = 'vs CPU') => { const two = store.get(id + '2p', false); return `<div class="seg" id="bm"><button aria-pressed="${!two}" data-m="cpu">${vsLabel}</button><button aria-pressed="${two}" data-m="2p">2 players</button></div>`; };
const bindMode = (el, id, cb) => { $('#bm', el).onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; store.set(id + '2p', b.dataset.m === '2p'); $$('#bm button', el).forEach(x => x.setAttribute('aria-pressed', x === b)); cb(); }; };

G('ttt', 'Tic-tac-toe', 'Unbeatable CPU or a friend', 'ti-grid-3x3', 'Board', el => {
  const L = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]; let b, turn, over, sc = store.get('tttSc', [0, 0, 0]);
  el.innerHTML = `<div class="gwrap">${modeBar('ttt')}${hud(el, [['s0', 'X', sc[0]], ['s1', 'O', sc[1]], ['s2', 'Draws', sc[2]]])}<div class="cellgrid" id="tg" style="grid-template-columns:repeat(3,1fr);max-width:340px"></div><div class="disp" id="tm" style="font-size:22px;font-weight:700"></div><div class="row"><select class="inp" id="td" style="width:auto"><option value="hard">Unbeatable</option><option value="easy">Easy</option></select><button class="btn" id="tn"><i class="ti ti-refresh"></i>New round</button></div></div>`;
  const two = () => store.get('ttt2p', false);
  const win = g => { for (const [a, c2, d] of L) if (g[a] && g[a] === g[c2] && g[a] === g[d]) return [g[a], [a, c2, d]]; return g.every(Boolean) ? ['D', []] : null; };
  const mm = (g, p) => { const w = win(g); if (w) return w[0] === 'O' ? 1 : w[0] === 'X' ? -1 : 0; let bs = p === 'O' ? -2 : 2; for (let i = 0; i < 9; i++) if (!g[i]) { g[i] = p; const v = mm(g, p === 'O' ? 'X' : 'O'); g[i] = ''; bs = p === 'O' ? Math.max(bs, v) : Math.min(bs, v); } return bs; };
  const draw = (line = []) => { $('#tg', el).innerHTML = b.map((v, k) => `<button data-k="${k}" style="font-size:clamp(34px,12vw,56px);color:${v === 'X' ? 'var(--ink)' : '#e0483e'};${line.includes(k) ? 'background:var(--acc)' : ''}">${v}</button>`).join(''); };
  const fin = w => { over = true; const k = w[0] === 'X' ? 0 : w[0] === 'O' ? 1 : 2; sc[k]++; store.set('tttSc', sc); $('#s' + k, el).textContent = sc[k]; draw(w[1]); $('#tm', el).textContent = w[0] === 'D' ? 'Draw' : (two() ? w[0] + ' wins' : w[0] === 'X' ? 'You win' : 'CPU wins'); E.sfx(w[0] === 'O' && !two() ? 'bad' : 'win'); };
  const cpu = () => { const free = b.map((v, i) => v ? -1 : i).filter(i => i >= 0); let pick; if ($('#td', el).value === 'easy' && E.rand(2)) pick = free[E.rand(free.length)]; else { let bv = -2; for (const i of E.shuffle(free)) { b[i] = 'O'; const v = mm(b, 'X'); b[i] = ''; if (v > bv) { bv = v; pick = i; } } } b[pick] = 'O'; };
  const nw = () => { b = Array(9).fill(''); over = false; turn = 'X'; $('#tm', el).textContent = two() ? 'X to move' : 'Your move'; draw(); };
  $('#tg', el).onclick = e => { const c2 = e.target.closest('[data-k]'); if (!c2 || over || b[c2.dataset.k]) return; b[c2.dataset.k] = turn; E.sfx('tap'); let w = win(b); if (w) return fin(w); if (two()) { turn = turn === 'X' ? 'O' : 'X'; $('#tm', el).textContent = turn + ' to move'; draw(); return; } cpu(); draw(); w = win(b); if (w) fin(w); };
  $('#tn', el).onclick = nw; bindMode(el, 'ttt', nw); nw();
}, 'noughts crosses xo');

G('connect4', 'Connect Four', 'Drop discs — four in a row wins', 'ti-circle-dot', 'Board', el => {
  const R = 6, C = 7; let b, turn, over;
  el.innerHTML = `<div class="gwrap">${modeBar('c4')}<div id="cg" style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;background:#2f5fd0;padding:10px;border-radius:16px;width:100%;max-width:460px;touch-action:manipulation"></div><div class="disp" id="cm" style="font-size:22px;font-weight:700"></div><button class="btn" id="cn"><i class="ti ti-refresh"></i>New game</button></div>`;
  const two = () => store.get('c42p', false);
  const drop = (g, c2, p) => { for (let r = R - 1; r >= 0; r--) if (!g[r][c2]) { g[r][c2] = p; return r; } return -1; };
  const winAt = (g, p) => { for (let r = 0; r < R; r++) for (let c2 = 0; c2 < C; c2++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) { const cells = [0, 1, 2, 3].map(i => [r + dr * i, c2 + dc * i]); if (cells.every(([a, d]) => a >= 0 && a < R && d >= 0 && d < C && g[a][d] === p)) return cells; } return null; };
  const scoreB = g => { let s = 0; for (let r = 0; r < R; r++) for (let c2 = 0; c2 < C; c2++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) { const w = [0, 1, 2, 3].map(i => [r + dr * i, c2 + dc * i]); if (!w.every(([a, d]) => a >= 0 && a < R && d >= 0 && d < C)) continue; const v = w.map(([a, d]) => g[a][d]); const o = v.filter(x => x === 2).length, h = v.filter(x => x === 1).length; if (o && !h) s += [0, 1, 5, 50, 1e5][o]; if (h && !o) s -= [0, 1, 6, 60, 1e5][h]; } for (let r = 0; r < R; r++) s += g[r][3] === 2 ? 3 : 0; return s; };
  const neg = (g, d, a, bb, max) => { if (winAt(g, 2)) return 1e6 + d; if (winAt(g, 1)) return -1e6 - d; if (!d) return scoreB(g); const cols = [3, 2, 4, 1, 5, 0, 6].filter(c2 => !g[0][c2]); if (!cols.length) return 0; let best2 = max ? -Infinity : Infinity; for (const c2 of cols) { const r = drop(g, c2, max ? 2 : 1); const v = neg(g, d - 1, a, bb, !max); g[r][c2] = 0; if (max) { best2 = Math.max(best2, v); a = Math.max(a, v); } else { best2 = Math.min(best2, v); bb = Math.min(bb, v); } if (a >= bb) break; } return best2; };
  const draw = (line = []) => { $('#cg', el).innerHTML = b.flatMap((r, i) => r.map((v, j) => `<button data-c="${j}" style="aspect-ratio:1;border:0;border-radius:50%;background:${v === 1 ? '#f2c14e' : v === 2 ? '#e0483e' : 'var(--bg)'};${line.some(([a, d]) => a === i && d === j) ? 'box-shadow:0 0 0 4px #fff inset' : ''};cursor:pointer;padding:0"></button>`)).join(''); };
  const msg = () => $('#cm', el).textContent = two() ? (turn === 1 ? 'Yellow to move' : 'Red to move') : 'Your move (yellow)';
  const end = (cells, p) => { over = true; draw(cells || []); $('#cm', el).textContent = !cells ? 'Draw' : two() ? (p === 1 ? 'Yellow wins' : 'Red wins') : p === 1 ? 'You win' : 'CPU wins'; E.sfx(p === 2 && !two() ? 'bad' : 'win'); };
  const nw = () => { b = Array.from({ length: R }, () => Array(C).fill(0)); turn = 1; over = false; draw(); msg(); };
  $('#cg', el).onclick = async e => { const t = e.target.closest('[data-c]'); if (!t || over) return; const c2 = +t.dataset.c; if (drop(b, c2, turn) < 0) return; E.sfx('hit'); draw(); let w = winAt(b, turn); if (w) return end(w, turn); if (b[0].every(Boolean)) return end(null);
    if (two()) { turn = 3 - turn; msg(); return; } over = true; $('#cm', el).textContent = 'CPU thinking…'; await E.sleep(250); let bc = 3, bv = -Infinity; for (const cc of [3, 2, 4, 1, 5, 0, 6]) { if (b[0][cc]) continue; const r = drop(b, cc, 2); const v = neg(b, 4, -Infinity, Infinity, false); b[r][cc] = 0; if (v > bv) { bv = v; bc = cc; } } drop(b, bc, 2); over = false; draw(); E.sfx('hit'); w = winAt(b, 2); if (w) return end(w, 2); if (b[0].every(Boolean)) return end(null); msg(); };
  $('#cn', el).onclick = nw; bindMode(el, 'c4', nw); nw();
}, 'four in a row');

G('reversi', 'Reversi', 'Outflank and flip — most discs wins', 'ti-circle-half-2', 'Board', el => {
  let b, turn, over;
  const W8 = [100, -20, 10, 5, 5, 10, -20, 100, -20, -50, -2, -2, -2, -2, -50, -20, 10, -2, 1, 1, 1, 1, -2, 10, 5, -2, 1, 0, 0, 1, -2, 5, 5, -2, 1, 0, 0, 1, -2, 5, 10, -2, 1, 1, 1, 1, -2, 10, -20, -50, -2, -2, -2, -2, -50, -20, 100, -20, 10, 5, 5, 10, -20, 100];
  el.innerHTML = `<div class="gwrap">${modeBar('rev')}${hud(el, [['rb', 'Black', 2], ['rw', 'White', 2]])}<div id="rg" style="display:grid;grid-template-columns:repeat(8,1fr);gap:3px;background:#1f7a4d;padding:6px;border-radius:12px;width:100%;max-width:460px"></div><div class="disp" id="rm" style="font-size:20px;font-weight:700"></div><button class="btn" id="rn"><i class="ti ti-refresh"></i>New game</button></div>`;
  const two = () => store.get('rev2p', false);
  const flips = (g, k, p) => { if (g[k]) return []; const r = Math.floor(k / 8), c2 = k % 8, out = []; for (const [dr, dc] of [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]]) { const line = []; let i = r + dr, j = c2 + dc; while (i >= 0 && i < 8 && j >= 0 && j < 8 && g[i * 8 + j] === 3 - p) { line.push(i * 8 + j); i += dr; j += dc; } if (line.length && i >= 0 && i < 8 && j >= 0 && j < 8 && g[i * 8 + j] === p) out.push(...line); } return out; };
  const moves = (g, p) => g.map((_, k) => flips(g, k, p).length ? k : -1).filter(k => k >= 0);
  const play = (k, p) => { const f = flips(b, k, p); b[k] = p; f.forEach(x => b[x] = p); };
  const draw = () => { const mv = over ? [] : moves(b, turn); $('#rg', el).innerHTML = b.map((v, k) => `<button data-k="${k}" style="aspect-ratio:1;border:0;border-radius:6px;background:#2a9460;padding:0;display:grid;place-items:center;cursor:pointer">${v ? `<span style="width:82%;height:82%;border-radius:50%;background:${v === 1 ? '#111' : '#f4f4f4'};box-shadow:0 2px 3px rgba(0,0,0,.35)"></span>` : mv.includes(k) && (two() || turn === 1) ? '<span style="width:24%;height:24%;border-radius:50%;background:rgba(0,0,0,.25)"></span>' : ''}</button>`).join(''); $('#rb', el).textContent = b.filter(v => v === 1).length; $('#rw', el).textContent = b.filter(v => v === 2).length; };
  const next = async () => { if (!moves(b, turn).length) { turn = 3 - turn; if (!moves(b, turn).length) { over = true; draw(); const nb2 = b.filter(v => v === 1).length, nw2 = b.filter(v => v === 2).length; $('#rm', el).textContent = nb2 === nw2 ? 'Draw' : two() ? (nb2 > nw2 ? 'Black wins' : 'White wins') : nb2 > nw2 ? 'You win' : 'CPU wins'; E.sfx(nb2 > nw2 || two() ? 'win' : 'bad'); return; } E.toast((turn === 1 ? 'Black' : 'White') + ' moves again (no legal move for the other side)'); }
    draw(); $('#rm', el).textContent = two() ? (turn === 1 ? 'Black to move' : 'White to move') : turn === 1 ? 'Your move (black)' : 'CPU thinking…';
    if (!two() && turn === 2) { await E.sleep(450); const mv = moves(b, 2); let bk = mv[0], bv = -1e9; for (const k of mv) { const v = W8[k] + flips(b, k, 2).length * 2; if (v > bv) { bv = v; bk = k; } } play(bk, 2); E.sfx('tap'); turn = 1; next(); } };
  const nw = () => { b = Array(64).fill(0); b[27] = b[36] = 2; b[28] = b[35] = 1; turn = 1; over = false; next(); };
  $('#rg', el).onclick = e => { const t = e.target.closest('[data-k]'); if (!t || over || (!two() && turn !== 1)) return; const k = +t.dataset.k; if (!flips(b, k, turn).length) return; play(k, turn); E.sfx('tap'); turn = 3 - turn; next(); };
  $('#rn', el).onclick = nw; bindMode(el, 'rev', nw); nw();
}, 'othello');

/* ================= WORD ================= */
const ANS = 'about,above,actor,acute,admit,adopt,adult,after,again,agent,agree,ahead,alarm,album,alert,alike,alive,allow,alone,along,alter,among,anger,angle,angry,apart,apple,apply,arena,argue,arise,array,aside,asset,audio,audit,avoid,award,aware,badly,baker,bases,basic,beach,began,begin,being,below,bench,billy,birth,black,blame,blind,block,blood,board,boost,booth,bound,brain,brand,bread,break,breed,brief,bring,broad,broke,brown,build,built,buyer,cable,calm,carry,catch,cause,chain,chair,chart,chase,cheap,check,chest,chief,child,china,chose,civil,claim,class,clean,clear,click,clock,close,coach,coast,could,count,court,cover,craft,crash,cream,crime,cross,crowd,crown,curve,cycle,daily,dance,dated,dealt,death,debut,delay,depth,doing,doubt,dozen,draft,drama,drawn,dream,dress,drink,drive,drove,dying,eager,early,earth,eight,elite,empty,enemy,enjoy,enter,entry,equal,error,event,every,exact,exist,extra,faith,false,fault,fiber,field,fifth,fifty,fight,final,first,fixed,flash,fleet,floor,fluid,focus,force,forth,forty,forum,found,frame,frank,fraud,fresh,front,fruit,fully,funny,giant,given,glass,globe,going,grace,grade,grand,grant,grass,great,green,gross,group,grown,guard,guess,guest,guide,happy,harry,heart,heavy,hence,horse,hotel,house,human,ideal,image,index,inner,input,issue,joint,judge,known,label,large,laser,later,laugh,layer,learn,lease,least,leave,legal,level,light,limit,links,lives,local,logic,loose,lower,lucky,lunch,lying,magic,major,maker,march,match,maybe,mayor,meant,media,metal,might,minor,minus,mixed,model,money,month,moral,motor,mount,mouse,mouth,movie,music,needs,never,newly,night,noise,north,noted,novel,nurse,occur,ocean,offer,often,order,other,ought,paint,panel,paper,party,peace,phase,phone,photo,piece,pilot,pitch,place,plain,plane,plant,plate,point,pound,power,press,price,pride,prime,print,prior,prize,proof,proud,prove,queen,quick,quiet,quite,radio,raise,range,rapid,ratio,reach,ready,refer,right,rival,river,robot,rough,round,route,royal,rural,scale,scene,scope,score,sense,serve,seven,shall,shape,share,sharp,sheet,shelf,shell,shift,shirt,shock,shoot,short,shown,sight,since,sixth,sixty,sized,skill,sleep,slide,small,smart,smile,smoke,solid,solve,sorry,sound,south,space,spare,speak,speed,spend,spent,split,spoke,sport,staff,stage,stake,stand,start,state,steam,steel,stick,still,stock,stone,stood,store,storm,story,strip,stuck,study,stuff,style,sugar,suite,super,sweet,table,taken,taste,taxes,teach,teeth,thank,theft,their,theme,there,these,thick,thing,think,third,those,three,threw,throw,tight,times,tired,title,today,topic,total,touch,tough,tower,track,trade,train,treat,trend,trial,tried,tries,truck,truly,trust,truth,twice,under,undue,union,unity,until,upper,upset,urban,usage,usual,valid,value,video,virus,visit,vital,voice,waste,watch,water,wheel,where,which,while,white,whole,whose,woman,women,world,worry,worse,worst,worth,would,wound,write,wrong,wrote,yield,young,youth,cargo,ships,ports,karak,camel,dates,oasis,dunes,wadis,souks'.split(',').filter(w => w.length === 5);
let WL = null; const words = async () => WL || (WL = fetch('data/words5.txt').then(r => r.text()).then(t => { const s = new Set(); for (let i = 0; i < t.length; i += 5) s.add(t.slice(i, i + 5)); ANS.forEach(w => s.add(w)); return s; }).catch(() => new Set(ANS)));

G('wordle', 'Word guess', 'Guess the five-letter word in six tries', 'ti-abc', 'Word', el => {
  let ans, rows, cur, done, valid;
  el.innerHTML = `<div class="gwrap">${hud(el, [['wst', 'Streak', store.get('wStreak', 0)], ['wpl', 'Played', store.get('wPlayed', 0)], ['wwr', 'Win %', '—']])}<div id="wg" style="display:grid;grid-template-rows:repeat(6,1fr);gap:6px;width:min(320px,82vw)"></div><div class="kb" id="wk"></div><button class="btn" id="wn"><i class="ti ti-refresh"></i>New word</button></div>`;
  const KB = ['qwertyuiop', 'asdfghjkl', '⏎zxcvbnm⌫'];
  const stats = () => { const p = store.get('wPlayed', 0), w = store.get('wWon', 0); $('#wpl', el).textContent = p; $('#wst', el).textContent = store.get('wStreak', 0); $('#wwr', el).textContent = p ? Math.round(w / p * 100) + '%' : '—'; };
  const score = g => { const r = Array(5).fill('x'), a = ans.split(''); g.split('').forEach((c2, i) => { if (c2 === a[i]) { r[i] = 'g'; a[i] = null; } }); g.split('').forEach((c2, i) => { if (r[i] !== 'g') { const j = a.indexOf(c2); if (j >= 0) { r[i] = 'y'; a[j] = null; } } }); return r; };
  const draw = () => { $('#wg', el).innerHTML = Array.from({ length: 6 }, (_, i) => { const g = rows[i] || (i === rows.length ? cur : ''); const sc = rows[i] ? score(rows[i]) : []; return `<div style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px">${Array.from({ length: 5 }, (_, j) => `<div class="${sc[j] || ''}" style="aspect-ratio:1;display:grid;place-items:center;border:2px solid ${g[j] ? 'var(--mut)' : 'var(--line)'};border-radius:8px;font:700 clamp(22px,7vw,30px) 'Space Grotesk';text-transform:uppercase;${sc[j] ? `animation:pop .3s ${j * 80}ms backwards` : ''}">${g[j] || ''}</div>`).join('')}</div>`; }).join('');
    const st = {}; rows.forEach(r => score(r).forEach((s, i) => { const c2 = r[i]; if (s === 'g' || (s === 'y' && st[c2] !== 'g') || (!st[c2])) st[c2] = s === 'g' ? 'g' : st[c2] === 'g' ? 'g' : s === 'y' ? 'y' : st[c2] || 'x'; }));
    $('#wk', el).innerHTML = KB.map(r => `<div>${[...r].map(k => `<button class="${k.length === 1 && /[a-z]/.test(k) ? st[k] || '' : 'w'}" data-k="${k}">${k === '⏎' ? 'Enter' : k === '⌫' ? '<i class="ti ti-backspace"></i>' : k.toUpperCase()}</button>`).join('')}</div>`).join(''); };
  const key = k => { if (done) return; if (k === '⌫' || k === 'Backspace') cur = cur.slice(0, -1); else if (k === '⏎' || k === 'Enter') { if (cur.length < 5) return E.toast('Five letters'); if (!valid.has(cur)) { E.toast('Not in word list'); E.vibe(40); return; } rows.push(cur); cur = '';
      if (rows[rows.length - 1] === ans) { done = true; store.set('wPlayed', store.get('wPlayed', 0) + 1); store.set('wWon', store.get('wWon', 0) + 1); store.set('wStreak', store.get('wStreak', 0) + 1); setTimeout(() => { E.sfx('win'); E.toast(['Genius', 'Magnificent', 'Impressive', 'Splendid', 'Great', 'Phew'][rows.length - 1]); }, 500); }
      else if (rows.length === 6) { done = true; store.set('wPlayed', store.get('wPlayed', 0) + 1); store.set('wStreak', 0); setTimeout(() => { E.sfx('bad'); E.toast('The word was ' + ans.toUpperCase(), 4000); }, 500); } else E.sfx('tap'); stats(); }
    else if (/^[a-z]$/i.test(k) && cur.length < 5) cur += k.toLowerCase(); draw(); };
  const nw = async () => { valid = await words(); ans = ANS[E.rand(ANS.length)]; rows = []; cur = ''; done = false; draw(); stats(); };
  $('#wk', el).onclick = e => { const b = e.target.closest('[data-k]'); if (b) key(b.dataset.k); };
  const kd = e => { if (e.metaKey || e.ctrlKey) return; if (/^[a-z]$/i.test(e.key) || e.key === 'Enter' || e.key === 'Backspace') { e.preventDefault(); key(e.key); } };
  addEventListener('keydown', kd); $('#wn', el).onclick = nw; nw();
  return () => removeEventListener('keydown', kd);
}, 'wordle five letters');

G('hangman', 'Hangman', 'Guess the word letter by letter', 'ti-letter-h', 'Word', el => {
  let ans, got, miss;
  el.innerHTML = `<div class="gwrap"><svg id="hs" viewBox="0 0 200 180" style="width:200px;height:180px"></svg><div id="hw" class="disp" style="font-size:clamp(28px,9vw,40px);font-weight:700;letter-spacing:.3em"></div><div class="kb" id="hk"></div><button class="btn" id="hn"><i class="ti ti-refresh"></i>New word</button></div>`;
  const parts = ['<line x1="20" y1="170" x2="120" y2="170"/>', '<line x1="50" y1="170" x2="50" y2="15"/>', '<line x1="50" y1="15" x2="130" y2="15"/>', '<line x1="130" y1="15" x2="130" y2="38"/>', '<circle cx="130" cy="52" r="14"/>', '<line x1="130" y1="66" x2="130" y2="110"/>', '<line x1="130" y1="78" x2="110" y2="96"/><line x1="130" y1="78" x2="150" y2="96"/>', '<line x1="130" y1="110" x2="112" y2="140"/><line x1="130" y1="110" x2="148" y2="140"/>'];
  const draw = () => { $('#hs', el).innerHTML = `<g stroke="var(--ink)" stroke-width="4" fill="none" stroke-linecap="round">${parts.slice(0, Math.min(parts.length, miss.size + 3)).join('')}</g>`; $('#hw', el).textContent = [...ans].map(c2 => got.has(c2) ? c2.toUpperCase() : '_').join('');
    $('#hk', el).innerHTML = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].map(r => `<div>${[...r].map(k => `<button data-k="${k}" class="${got.has(k) ? 'g' : miss.has(k) ? 'x' : ''}" ${got.has(k) || miss.has(k) ? 'disabled' : ''}>${k.toUpperCase()}</button>`).join('')}</div>`).join(''); };
  const nw = () => { ans = ANS[E.rand(ANS.length)]; got = new Set(); miss = new Set(); draw(); };
  $('#hk', el).onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const k = b.dataset.k; if (ans.includes(k)) { got.add(k); E.sfx('good'); } else { miss.add(k); E.sfx('bad'); E.vibe(30); } draw(); if ([...ans].every(c2 => got.has(c2))) { E.sfx('win'); E.toast('Saved!'); $$('#hk button', el).forEach(x => x.disabled = true); } else if (miss.size >= 5) { E.toast('The word was ' + ans.toUpperCase(), 3500); got = new Set(ans); draw(); $$('#hk button', el).forEach(x => x.disabled = true); } };
  $('#hn', el).onclick = nw; nw();
}, 'letters guess');

G('typing', 'Typing speed', '30-second words-per-minute test', 'ti-keyboard', 'Word', el => {
  const S = ['the morning coffee always tastes better on a friday', 'please save your work before the battery runs out', 'a quick brown fox jumps over the lazy dog near the dunes', 'good music makes every long drive feel shorter', 'tea tastes better when the deadline is tomorrow', 'back up your save files before every firmware update', 'strong passwords and two factor keep accounts safe', 'practice a little every day and the skill will stick'];
  let text, t0, iv, done;
  el.innerHTML = `<div class="gwrap" style="max-width:680px">${hud(el, [['tw', 'WPM', 0], ['ta', 'Accuracy', '—'], ['tt', 'Time', 30], ['tb', 'Best', best('typing') ?? '—']])}<div class="card" id="tx" style="font-size:20px;line-height:1.7;width:100%;font-family:ui-monospace,Menlo,monospace"></div><textarea class="inp" id="ti" rows="2" placeholder="Start typing to begin…" autocapitalize="off" autocorrect="off" spellcheck="false"></textarea><button class="btn" id="tn"><i class="ti ti-refresh"></i>Restart</button></div>`;
  const nw = () => { text = E.shuffle(S.slice()).join(' '); t0 = 0; done = false; clearInterval(iv); $('#ti', el).value = ''; $('#ti', el).disabled = false; $('#tt', el).textContent = 30; $('#tw', el).textContent = 0; $('#ta', el).textContent = '—'; paint(''); };
  const paint = v => { $('#tx', el).innerHTML = [...text.slice(0, Math.max(120, v.length + 60))].map((c2, i) => `<span style="${i < v.length ? (v[i] === c2 ? 'color:var(--acctxt)' : 'color:var(--bad);background:rgba(224,72,62,.15)') : i === v.length ? 'border-bottom:2px solid var(--ink)' : 'color:var(--mut)'}">${esc(c2)}</span>`).join(''); };
  const stat = () => { const v = $('#ti', el).value, el2 = Math.max(1, (Date.now() - t0) / 1000), right = [...v].filter((c2, i) => c2 === text[i]).length; const wpm = Math.round(right / 5 / (el2 / 60)); $('#tw', el).textContent = wpm; $('#ta', el).textContent = v.length ? Math.round(right / v.length * 100) + '%' : '—'; return wpm; };
  $('#ti', el).oninput = e => { if (done) return; if (!t0) { t0 = Date.now(); iv = setInterval(() => { const l = 30 - Math.floor((Date.now() - t0) / 1000); $('#tt', el).textContent = Math.max(0, l); stat(); if (l <= 0) { clearInterval(iv); done = true; $('#ti', el).disabled = true; const w = stat(); $('#tb', el).textContent = best('typing', w); E.sfx('win'); E.toast(`${w} words per minute`); } }, 250); } paint(e.target.value); };
  $('#tn', el).onclick = nw; nw(); return () => clearInterval(iv);
}, 'wpm keyboard speed test');

/* ================= REFLEX ================= */
G('reaction', 'Reaction time', 'Tap the moment it turns green', 'ti-bolt', 'Reflex', el => {
  let st = 'idle', t0, to, tries = [];
  el.innerHTML = `<div class="gwrap"><div id="rz" tabindex="0" style="width:100%;min-height:min(56vh,420px);border-radius:20px;display:grid;place-items:center;text-align:center;font:700 26px 'Space Grotesk';cursor:pointer;user-select:none;padding:20px;background:var(--bg2);touch-action:manipulation">Tap to start</div>${hud(el, [['rl', 'Last', '—'], ['ra', 'Average of 5', '—'], ['rb', 'Best', best('reaction') == null ? '—' : best('reaction') + ' ms']])}</div>`;
  const z = $('#rz', el), set = (bg, t, fg) => { z.style.background = bg; z.style.color = fg || 'var(--ink)'; z.textContent = t; };
  const hit = () => { if (st === 'idle' || st === 'done') { st = 'wait'; set('#e0483e', 'Wait for green…', '#fff'); to = setTimeout(() => { st = 'go'; t0 = performance.now(); set('#2fbf73', 'TAP!', '#fff'); }, 1200 + E.rand(2800)); }
    else if (st === 'wait') { clearTimeout(to); st = 'done'; set('var(--bg2)', 'Too early — tap to retry'); E.sfx('bad'); }
    else if (st === 'go') { const ms = Math.round(performance.now() - t0); st = 'done'; tries = [ms, ...tries].slice(0, 5); $('#rl', el).textContent = ms + ' ms'; if (tries.length === 5) $('#ra', el).textContent = Math.round(tries.reduce((a, b) => a + b) / 5) + ' ms'; $('#rb', el).textContent = best('reaction', ms, true) + ' ms'; set('var(--bg2)', `${ms} ms — tap to go again`); E.sfx('good'); } };
  z.onpointerdown = hit; z.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); hit(); } };
  return () => clearTimeout(to);
}, 'reflex speed test');

G('whack', 'Whack-a-mole', '30 seconds, as many as you can', 'ti-hammer', 'Reflex', el => {
  let sc, up, iv, t, tm;
  el.innerHTML = `<div class="gwrap">${hud(el, [['ws', 'Score', 0], ['wt', 'Time', 30], ['wb', 'Best', best('whack') ?? 0]])}<div class="cellgrid" id="wg" style="grid-template-columns:repeat(3,1fr);max-width:380px;gap:12px"></div><button class="btn pri" id="wgo"><i class="ti ti-player-play"></i>Start</button></div>`;
  const draw = () => { $('#wg', el).innerHTML = Array.from({ length: 9 }, (_, k) => `<button data-k="${k}" style="border-radius:50%;background:${k === up ? '#8b5a2b' : 'var(--bg3)'};font-size:clamp(28px,9vw,44px);transition:background .1s">${k === up ? '<i class="ti ti-mood-happy" style="color:#f2c14e"></i>' : ''}</button>`).join(''); };
  const pop = () => { let n; do n = E.rand(9); while (n === up); up = n; draw(); clearTimeout(tm); tm = setTimeout(pop, Math.max(380, 900 - sc * 18)); };
  $('#wgo', el).onclick = () => { sc = 0; t = 30; $('#ws', el).textContent = 0; clearInterval(iv); iv = setInterval(() => { t--; $('#wt', el).textContent = t; if (t <= 0) { clearInterval(iv); clearTimeout(tm); up = -1; draw(); $('#wb', el).textContent = best('whack', sc); E.sfx('win'); E.toast(`Score ${sc}`); } }, 1000); pop(); };
  $('#wg', el).onpointerdown = e => { const b = e.target.closest('[data-k]'); if (!b || t <= 0) return; if (+b.dataset.k === up) { sc++; $('#ws', el).textContent = sc; E.sfx('hit'); E.vibe(15); pop(); } else E.sfx('tap'); };
  up = -1; draw(); return () => { clearInterval(iv); clearTimeout(tm); };
}, 'mole tap fast');

G('math', 'Math sprint', '60 seconds of quick arithmetic', 'ti-math', 'Reflex', el => {
  let sc, t, iv, ans;
  el.innerHTML = `<div class="gwrap">${hud(el, [['ms', 'Score', 0], ['mt', 'Time', 60], ['mb', 'Best', best('math') ?? 0]])}<div class="big" id="mq" style="margin:18px 0">Ready?</div><div class="grid2" id="mo" style="width:100%;max-width:420px"></div><button class="btn pri" id="mgo"><i class="ti ti-player-play"></i>Start</button></div>`;
  const q = () => { const lv = 1 + Math.floor(sc / 6), ops = ['+', '−', '×', '÷'].slice(0, Math.min(4, 1 + lv)); const op = ops[E.rand(ops.length)]; let a, b; if (op === '×') { a = 2 + E.rand(4 + lv * 2); b = 2 + E.rand(9); } else if (op === '÷') { b = 2 + E.rand(9); a = b * (2 + E.rand(9)); } else { a = E.rand(10 * lv) + 1; b = E.rand(10 * lv) + 1; if (op === '−' && b > a) [a, b] = [b, a]; } ans = op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : a / b; $('#mq', el).textContent = `${a} ${op} ${b}`;
    const o = new Set([ans]); while (o.size < 4) o.add(ans + (E.rand(2) ? 1 : -1) * (1 + E.rand(Math.max(3, Math.round(ans * .2))))); $('#mo', el).innerHTML = E.shuffle([...o]).map(v => `<button class="btn" data-v="${v}" style="min-height:64px;font:700 26px 'Space Grotesk'">${v}</button>`).join(''); };
  $('#mo', el).onclick = e => { const b = e.target.closest('[data-v]'); if (!b || t <= 0) return; if (+b.dataset.v === ans) { sc++; E.sfx('good'); } else { sc = Math.max(0, sc - 1); E.sfx('bad'); E.vibe(30); } $('#ms', el).textContent = sc; q(); };
  $('#mgo', el).onclick = () => { sc = 0; t = 60; $('#ms', el).textContent = 0; clearInterval(iv); q(); iv = setInterval(() => { t--; $('#mt', el).textContent = t; if (t <= 0) { clearInterval(iv); $('#mo', el).innerHTML = ''; $('#mq', el).textContent = `Score ${sc}`; $('#mb', el).textContent = best('math', sc); E.sfx('win'); } }, 1000); };
  return () => clearInterval(iv);
}, 'arithmetic brain');

G('aim', 'Aim trainer', 'Tap 25 targets as fast as you can', 'ti-target-arrow', 'Reflex', el => {
  let n, t0, tgt;
  return canvasGame(el, { id: 'aim', ar: .8, title: 'Aim trainer', intro: 'Tap each target. Lower time is better.', scoreLabel: 'Hits',
    init(a) { n = 0; tgt = null; t0 = 0; },
    press(x, y, a) { if (!tgt) return; if (Math.hypot(x - tgt.x, y - tgt.y) < tgt.r + 6) { n++; a.add(1); E.sfx('hit'); E.vibe(8); if (!t0) t0 = performance.now(); if (n >= 25) { const s = (performance.now() - t0) / 1000; a.running = false; const b = store.get('best.aimTime', null); if (b == null || s < b) store.set('best.aimTime', s); E.sfx('win'); E.toast(`25 targets in ${s.toFixed(2)}s · best ${Math.min(s, b ?? s).toFixed(2)}s`, 3500); setTimeout(() => a.end('Done'), 50); return; } tgt = null; } },
    update(dt, a) { if (!tgt) tgt = { x: 30 + Math.random() * (a.W - 60), y: 30 + Math.random() * (a.H - 60), r: Math.max(16, 30 - n * .5), born: a.t }; },
    draw(x, a) { const c = a.c; x.fillStyle = c.bg2; x.fillRect(0, 0, a.W, a.H); if (!tgt) return; const p = Math.min(1, (a.t - tgt.born) * 8); [[1, '#e0483e'], [.66, '#fff'], [.33, '#e0483e']].forEach(([k, cc]) => { x.fillStyle = cc; x.beginPath(); x.arc(tgt.x, tgt.y, tgt.r * k * p, 0, 7); x.fill(); }); x.fillStyle = c.mut; x.font = '600 13px Inter'; x.fillText(`${n}/25`, 10, 20); }
  });
}, 'tap targets precision');
})();
