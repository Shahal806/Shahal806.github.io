/* Kairo tools: random, time, money, freight, text & dev, image, device */
(() => {
const { $, $$, esc, store } = E;
const T = (id, t, d, i, g, run, k = '') => E.reg({ id, t, d, i, s: 'tools', g, k, run });
const num = (el, id) => parseFloat($('#' + id, el).value);
const inp = (id, label, val = '', type = 'number', extra = '') => `<div class="field"><label class="lb" for="${id}">${label}</label><input class="inp" id="${id}" type="${type}" value="${esc(val)}" ${type === 'number' ? 'inputmode="decimal" step="any"' : ''} ${extra}></div>`;
const sel = (id, label, opts, v) => `<div class="field"><label class="lb" for="${id}">${label}</label><select class="inp" id="${id}">${opts.map(o => { const [val, tx] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(val)}" ${String(val) === String(v) ? 'selected' : ''}>${esc(tx)}</option>`; }).join('')}</select></div>`;
const stat = (id, label) => `<div class="stat"><span>${label}</span><b id="${id}">—</b></div>`;
const live = (el, fn) => { el.addEventListener('input', fn); el.addEventListener('change', fn); fn(); };
const remember = (el, key) => { const v = store.get('f.' + key, {}); $$('input,select,textarea', el).forEach(i => { if (i.id && v[i.id] !== undefined && i.type !== 'file') { if (i.type === 'checkbox') i.checked = v[i.id]; else i.value = v[i.id]; } }); el.addEventListener('input', () => { const o = {}; $$('input,select,textarea', el).forEach(i => { if (i.id && i.type !== 'file') o[i.id] = i.type === 'checkbox' ? i.checked : i.value; }); store.set('f.' + key, o); }); };

/* ================= RANDOM ================= */
T('coin', 'Coin flip', 'Real 3D flip with a running tally', 'ti-coin', 'Random', el => {
  el.innerHTML = `<style>.cs{width:190px;height:190px;margin:20px auto;perspective:900px;cursor:pointer}.cn{width:100%;height:100%;position:relative;transform-style:preserve-3d}.cf{position:absolute;inset:0;border-radius:50%;backface-visibility:hidden;display:grid;place-items:center;font:700 26px "Space Grotesk";border:10px solid #c79a2e;background:radial-gradient(circle at 35% 30%,#ffe9a3,#e8b84a 60%,#b8861f);color:#5a3d05;box-shadow:inset 0 0 0 3px rgba(255,255,255,.35)}.cf.t{transform:rotateY(180deg)}@keyframes cup{50%{translate:0 -110px}}</style>
  <div class="cs" id="cs"><div class="cn" id="cn"><div class="cf">HEADS</div><div class="cf t">TAILS</div></div></div>
  <div class="big" id="cr" style="font-size:34px">Tap to flip</div>
  <div class="grid2" style="margin-top:18px">${stat('ch', 'Heads')}${stat('ct', 'Tails')}</div>
  <div class="row" style="justify-content:center;margin-top:14px"><button class="btn pri" id="cf"><i class="ti ti-refresh"></i>Flip</button><button class="btn" id="cz">Reset</button></div>`;
  let s = store.get('coin', { h: 0, t: 0 }), rot = 0, busy = 0;
  const show = () => { $('#ch', el).textContent = s.h; $('#ct', el).textContent = s.t; }; show();
  const go = () => { if (busy) return; busy = 1; E.sfx('tap'); $('#cr', el).textContent = '…'; const H = E.rand(2) === 0, n = Math.ceil((rot + 1800) / 360) * 360 + (H ? 0 : 180), c = $('#cn', el);
    c.style.transition = 'transform 1.6s cubic-bezier(.2,.7,.2,1)'; c.style.animation = 'cup 1.6s ease-in-out'; c.style.transform = `rotateY(${n}deg)`; rot = n;
    setTimeout(() => { c.style.animation = ''; H ? s.h++ : s.t++; store.set('coin', s); show(); $('#cr', el).textContent = H ? 'Heads' : 'Tails'; E.sfx('good'); E.vibe(20); busy = 0; }, 1650); };
  $('#cs', el).onclick = go; $('#cf', el).onclick = go; $('#cz', el).onclick = () => { s = { h: 0, t: 0 }; store.set('coin', s); show(); };
}, 'heads tails toss random');

T('dice', 'Dice roller', 'Roll 1–6 dice or any polyhedral die', 'ti-dice-5', 'Random', el => {
  const P = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
  el.innerHTML = `<style>.dz{display:flex;gap:14px;flex-wrap:wrap;justify-content:center;min-height:100px;margin:16px 0}.die{width:80px;height:80px;background:#fff;border-radius:18px;display:grid;grid-template:repeat(3,1fr)/repeat(3,1fr);padding:11px;box-shadow:0 4px 14px rgba(0,0,0,.18)}.die i{width:14px;height:14px;border-radius:50%;background:#0b0d0c;place-self:center}.poly{width:80px;height:80px;border-radius:18px;background:var(--acc);color:var(--accink);display:grid;place-items:center;font:700 30px "Space Grotesk"}@keyframes tb{0%{transform:rotate(0) scale(.6)}50%{transform:rotate(220deg) scale(1.1) translateY(-30px)}100%{transform:rotate(360deg)}}</style>
  <div class="row" style="justify-content:center">${sel('dn', 'Dice', [1, 2, 3, 4, 5, 6], 2)}${sel('ds', 'Sides', [4, 6, 8, 10, 12, 20, 100], 6)}</div>
  <div class="dz" id="dz"></div><div class="big" id="dt">—</div><p class="mut" style="text-align:center;margin:4px 0 14px">Total</p>
  <div class="row" style="justify-content:center"><button class="btn pri" id="dr"><i class="ti ti-dice"></i>Roll</button></div>`;
  remember(el, 'dice');
  $('#dr', el).onclick = () => { const n = +$('#dn', el).value, sides = +$('#ds', el).value, v = Array.from({ length: n }, () => E.rand(sides) + 1);
    $('#dz', el).innerHTML = v.map(x => sides === 6 ? `<div class="die">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(p => P[x].includes(p) ? `<i style="grid-area:${Math.ceil(p / 3)}/${(p - 1) % 3 + 1}"></i>` : '').join('')}</div>` : `<div class="poly">${x}</div>`).join('');
    $$('#dz > *', el).forEach((d, i) => d.style.animation = `tb .6s ${i * 60}ms cubic-bezier(.3,1.4,.5,1) backwards`);
    $('#dt', el).textContent = v.reduce((a, b) => a + b, 0); E.sfx('hit'); E.vibe(15); };
}, 'roll d20 d6 random');

T('wheel', 'Spin wheel', 'Pick a winner from your own list', 'ti-chart-pie', 'Random', el => {
  let opts = store.get('wheel', ['Pizza', 'Shawarma', 'Biryani', 'Burger', 'Sushi', 'Karak only']), rot = 0;
  el.innerHTML = `<div style="position:relative;width:min(320px,82vw);aspect-ratio:1;margin:8px auto"><div style="position:absolute;left:50%;top:-8px;translate:-50% 0;border:14px solid transparent;border-top:24px solid var(--ink);z-index:2"></div><canvas id="wc" width="640" height="640" style="width:100%;height:100%;transition:transform 4.4s cubic-bezier(.12,.8,.18,1)"></canvas></div>
  <div class="big" id="ww" style="font-size:32px;margin:8px 0">Spin it</div><div class="row" style="justify-content:center"><button class="btn pri" id="wsp"><i class="ti ti-rotate-clockwise"></i>Spin</button><button class="btn" id="wrm">Remove winner</button></div>
  <div class="field" style="margin-top:16px"><label class="lb" for="wo">Options, one per line</label><textarea class="inp" id="wo" rows="6"></textarea></div>`;
  const cv = $('#wc', el), x = cv.getContext('2d'), ta = $('#wo', el), col = ['#b8f5d0', '#0b0d0c', '#7ad6a5', '#2a2f2d', '#d9fbe7', '#4b524f'];
  ta.value = opts.join('\n');
  const draw = () => { const n = opts.length || 1, a = 2 * Math.PI / n; x.clearRect(0, 0, 640, 640);
    opts.forEach((o, i) => { const s0 = -Math.PI / 2 + i * a; x.beginPath(); x.moveTo(320, 320); x.arc(320, 320, 312, s0, s0 + a); x.fillStyle = col[i % col.length]; x.fill(); x.save(); x.translate(320, 320); x.rotate(s0 + a / 2); x.fillStyle = [0, 2, 4].includes(i % 6) ? '#0b0d0c' : '#ffffff'; x.font = '600 30px Inter, sans-serif'; x.textAlign = 'right'; x.fillText(o.slice(0, 16), 290, 10); x.restore(); });
    x.beginPath(); x.arc(320, 320, 34, 0, 7); x.fillStyle = '#fff'; x.fill(); x.lineWidth = 6; x.strokeStyle = '#0b0d0c'; x.stroke(); };
  draw(); let winner = -1;
  ta.oninput = () => { opts = ta.value.split('\n').map(v => v.trim()).filter(Boolean); store.set('wheel', opts); draw(); };
  $('#wsp', el).onclick = () => { if (opts.length < 2) { $('#ww', el).textContent = 'Add two or more'; return; } rot += 360 * 7 + E.rand(360); cv.style.transform = `rotate(${rot}deg)`; $('#ww', el).textContent = '…'; E.sfx('tap');
    const seg = 360 / opts.length; winner = Math.floor(((360 - rot % 360) % 360) / seg);
    setTimeout(() => { $('#ww', el).textContent = opts[winner]; E.sfx('win'); E.vibe(30); }, 4450); };
  $('#wrm', el).onclick = () => { if (winner < 0) return; opts.splice(winner, 1); winner = -1; ta.value = opts.join('\n'); store.set('wheel', opts); draw(); };
}, 'random picker decide choose names');

T('cards', 'Card draw', 'Draw from a shuffled 52-card deck', 'ti-cards', 'Random', el => {
  const S = [['♠', 0], ['♥', 1], ['♦', 1], ['♣', 0]], K = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']; let deck;
  const sh = () => { deck = E.shuffle(S.flatMap(s => K.map(k => [k, s]))); }; sh();
  el.innerHTML = `<style>.pc{width:150px;height:214px;margin:16px auto;border-radius:16px;background:#fff;color:#111;display:grid;place-items:center;font:700 54px "Space Grotesk";position:relative;box-shadow:0 8px 28px rgba(0,0,0,.25)}.pc.r{color:#c8283f}.pc small{position:absolute;top:10px;left:12px;font-size:22px}.pc.bk{background:repeating-linear-gradient(45deg,#0b0d0c 0 10px,#1d2321 10px 20px);border:6px solid #fff}@keyframes deal{from{transform:translateX(-140px) rotate(-20deg);opacity:0}}</style>
  <div id="cc"><div class="pc bk"></div></div><p class="mut" id="cl" style="text-align:center">52 cards left</p>
  <div class="row" style="justify-content:center"><button class="btn pri" id="cdr">Draw</button><button class="btn" id="csh">Reshuffle</button></div>`;
  $('#cdr', el).onclick = () => { if (!deck.length) { $('#cl', el).textContent = 'Deck empty — reshuffle'; return; } const [k, [s, r]] = deck.pop(); $('#cc', el).innerHTML = `<div class="pc ${r ? 'r' : ''}" style="animation:deal .45s cubic-bezier(.2,1.2,.4,1)"><small>${k}${s}</small>${k}${s}</div>`; $('#cl', el).textContent = deck.length + ' cards left'; E.sfx('tap'); };
  $('#csh', el).onclick = () => { sh(); $('#cc', el).innerHTML = '<div class="pc bk"></div>'; $('#cl', el).textContent = '52 cards left'; };
}, 'deck playing card');

T('rng', 'Random number', 'Any range, no repeats option', 'ti-hash', 'Random', el => {
  el.innerHTML = `<div class="big" id="rv" style="margin:20px 0">?</div><div class="grid2">${inp('ra', 'Min', 1)}${inp('rb', 'Max', 100)}${inp('rc', 'How many', 1)}</div>
  <label class="row" style="margin:12px 0"><input type="checkbox" id="ru"> No repeats</label><p class="err" id="re"></p><div class="row"><button class="btn pri" id="rg">Generate</button></div>`;
  remember(el, 'rng');
  $('#rg', el).onclick = () => { const a = Math.ceil(num(el, 'ra')), b = Math.floor(num(el, 'rb')), n = Math.max(1, Math.min(500, Math.floor(num(el, 'rc')) || 1)), u = $('#ru', el).checked;
    if (!(b >= a)) { $('#re', el).textContent = 'Max must be at least min.'; return; } if (u && n > b - a + 1) { $('#re', el).textContent = 'Range too small for that many unique numbers.'; return; } $('#re', el).textContent = '';
    const out = []; const seen = new Set(); while (out.length < n) { const v = a + E.rand(b - a + 1); if (u && seen.has(v)) continue; seen.add(v); out.push(v); }
    let k = 0; const r = $('#rv', el); const iv = setInterval(() => { r.textContent = a + E.rand(b - a + 1); if (++k > 12) { clearInterval(iv); r.textContent = out.join(', '); r.style.fontSize = out.length > 3 ? '28px' : ''; E.sfx('good'); } }, 40); };
}, 'rng lottery');

T('teams', 'Team splitter', 'Split names into fair random teams', 'ti-users-group', 'Random', el => {
  el.innerHTML = `<div class="field"><label class="lb" for="tn">Names, one per line</label><textarea class="inp" id="tn" rows="7">Ali\nSara\nRahul\nMaya\nOmar\nLina\nJohn\nFatma</textarea></div><div class="row" style="margin:12px 0">${inp('tc', 'Teams', 2)}<button class="btn pri" id="tg" style="align-self:end">Split</button></div><div class="grid2" id="to"></div>`;
  remember(el, 'teams');
  $('#tg', el).onclick = () => { const names = E.shuffle($('#tn', el).value.split('\n').map(s => s.trim()).filter(Boolean)); const k = Math.max(2, Math.min(20, Math.floor(num(el, 'tc')) || 2)); const t = Array.from({ length: k }, () => []); names.forEach((n, i) => t[i % k].push(n));
    $('#to', el).innerHTML = t.map((m, i) => `<div class="card"><b>Team ${i + 1}</b><div class="mut small">${m.length} players</div><ul style="margin:8px 0 0;padding-left:18px">${m.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join(''); E.reveal($('#to', el)); };
}, 'groups random split');

/* ================= TIME ================= */
T('timer', 'Countdown timer', 'Presets, Pomodoro and custom times', 'ti-hourglass', 'Time', el => {
  const C = 2 * Math.PI * 90; let total = 300, left = 300, iv = null, end = 0, wl = null;
  el.innerHTML = `<div style="width:240px;height:240px;margin:10px auto;position:relative"><svg viewBox="0 0 200 200" style="width:100%;height:100%;transform:rotate(-90deg)"><circle cx="100" cy="100" r="90" fill="none" stroke="var(--bg3)" stroke-width="10"/><circle id="ta2" cx="100" cy="100" r="90" fill="none" stroke="#2fbf73" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C}" style="transition:stroke-dashoffset .3s linear"/></svg><div class="big" id="tr" style="position:absolute;inset:0;display:grid;place-items:center;font-size:46px">5:00</div></div>
  <div class="chips" style="justify-content:center;margin-bottom:10px">${[[1, '1 min'], [3, '3 min'], [5, '5 min'], [10, '10 min'], [25, 'Pomodoro 25'], [45, '45 min'], [60, '1 hour']].map(([m, t]) => `<button class="chip" data-m="${m}">${t}</button>`).join('')}</div>
  <div class="row" style="justify-content:center">${inp('tm', 'Minutes', '', 'number', 'style="max-width:120px"')}${inp('tsec', 'Seconds', '', 'number', 'style="max-width:120px"')}<button class="btn" id="tset" style="align-self:end">Set</button></div>
  <div class="row" style="justify-content:center;margin-top:14px"><button class="btn pri" id="tgo"><i class="ti ti-player-play"></i>Start</button><button class="btn" id="tz">Reset</button></div>`;
  const show = () => { const s = Math.max(0, Math.ceil(left)); $('#tr', el).textContent = (s >= 3600 ? Math.floor(s / 3600) + ':' + String(Math.floor(s % 3600 / 60)).padStart(2, '0') : Math.floor(s / 60)) + ':' + String(s % 60).padStart(2, '0'); $('#ta2', el).style.strokeDashoffset = C * (1 - left / total); };
  const stop = () => { clearInterval(iv); iv = null; $('#tgo', el).innerHTML = '<i class="ti ti-player-play"></i>Start'; if (wl) { wl.release().catch(() => {}); wl = null; } };
  const set = s => { stop(); total = left = Math.max(1, s); show(); };
  show();
  el.querySelector('.chips').onclick = e => { const b = e.target.closest('[data-m]'); if (b) set(+b.dataset.m * 60); };
  $('#tset', el).onclick = () => set((num(el, 'tm') || 0) * 60 + (num(el, 'tsec') || 0));
  $('#tgo', el).onclick = async () => { if (iv) { stop(); return; } if (left <= 0) left = total; end = Date.now() + left * 1000; $('#tgo', el).innerHTML = '<i class="ti ti-player-pause"></i>Pause'; try { wl = await navigator.wakeLock.request('screen'); } catch (e) {}
    iv = setInterval(() => { left = (end - Date.now()) / 1000; show(); if (left <= 0) { stop(); left = 0; show(); $('#tr', el).textContent = 'Done'; E.vibe([200, 100, 200, 100, 400]); let k = 0; const b = setInterval(() => { E.sfx('win'); if (++k > 4) clearInterval(b); }, 500); } }, 200); };
  $('#tz', el).onclick = () => { stop(); left = total; show(); };
  return stop;
}, 'pomodoro countdown alarm');

T('watch', 'Stopwatch', 'Lap times to the hundredth', 'ti-stopwatch', 'Time', el => {
  let t0 = 0, acc = 0, raf = 0, laps = [];
  el.innerHTML = `<div class="big" id="sw0" style="margin:30px 0 20px;font-size:clamp(48px,14vw,84px)">0:00.00</div><div class="row" style="justify-content:center"><button class="btn pri" id="sg">Start</button><button class="btn" id="sl">Lap</button><button class="btn" id="sz">Reset</button></div><div class="list num" id="sll" style="margin-top:18px"></div>`;
  const fmt = ms => { const m = Math.floor(ms / 60000), x = (ms % 60000) / 1000; return m + ':' + x.toFixed(2).padStart(5, '0'); }, now = () => acc + (t0 ? performance.now() - t0 : 0);
  const tick = () => { $('#sw0', el).textContent = fmt(now()); raf = requestAnimationFrame(tick); };
  $('#sg', el).onclick = e => { if (t0) { acc = now(); t0 = 0; cancelAnimationFrame(raf); e.target.textContent = 'Start'; } else { t0 = performance.now(); tick(); e.target.textContent = 'Stop'; } };
  $('#sl', el).onclick = () => { if (!t0) return; const n = now(), prev = laps[0] ? laps[0].n : 0; laps.unshift({ n, d: n - prev }); $('#sll', el).innerHTML = laps.map((l, i) => `<div class="li"><span class="tx"><b>Lap ${laps.length - i}</b></span><span>${fmt(l.d)}</span><span class="mut" style="margin-left:12px">${fmt(l.n)}</span></div>`).join(''); };
  $('#sz', el).onclick = () => { cancelAnimationFrame(raf); t0 = 0; acc = 0; laps = []; $('#sll', el).innerHTML = ''; $('#sw0', el).textContent = '0:00.00'; $('#sg', el).textContent = 'Start'; };
  return () => cancelAnimationFrame(raf);
}, 'timer lap');

T('clock', 'World clock', 'Your time and the world at a glance', 'ti-world', 'Time', el => {
  const def = [...new Set([Intl.DateTimeFormat().resolvedOptions().timeZone, 'Asia/Dubai', 'Asia/Kolkata', 'Europe/London', 'America/New_York', 'Asia/Shanghai', 'Asia/Singapore', 'Europe/Berlin'])];
  let zones = store.get('zones', def);
  const all = (Intl.supportedValuesOf ? Intl.supportedValuesOf('timeZone') : def);
  el.innerHTML = `<div class="list" id="wl"></div><div class="row" style="margin-top:14px"><select class="inp" id="wz" style="flex:1">${all.map(z => `<option>${esc(z)}</option>`).join('')}</select><button class="btn" id="wa">Add</button></div>`;
  const draw = () => { const n = new Date(); $('#wl', el).innerHTML = zones.map((z, i) => { const t = n.toLocaleTimeString([], { timeZone: z, hour: '2-digit', minute: '2-digit' }); const d = n.toLocaleDateString([], { timeZone: z, weekday: 'short', day: 'numeric', month: 'short' }); const h = +n.toLocaleString('en-US', { timeZone: z, hour: 'numeric', hour12: false }); return `<div class="li"><i class="ti ${h >= 6 && h < 18 ? 'ti-sun' : 'ti-moon'} ic"></i><span class="tx"><b>${esc(z.split('/').pop().replace(/_/g, ' '))}</b><small>${esc(d)}</small></span><span class="disp num" style="font-size:24px;font-weight:700">${t}</span><button class="ib" data-rm="${i}" aria-label="Remove"><i class="ti ti-x"></i></button></div>`; }).join(''); };
  draw(); const iv = setInterval(draw, 10000);
  $('#wl', el).onclick = e => { const b = e.target.closest('[data-rm]'); if (b) { zones.splice(+b.dataset.rm, 1); store.set('zones', zones); draw(); } };
  $('#wa', el).onclick = () => { const z = $('#wz', el).value; if (!zones.includes(z)) { zones.push(z); store.set('zones', zones); draw(); } };
  return () => clearInterval(iv);
}, 'time zone');

T('dates', 'Date calculator', 'Days between dates, working days, add days', 'ti-calendar-stats', 'Time', el => {
  const t = E.today();
  el.innerHTML = `<div class="grid2">${inp('da', 'From', t, 'date')}${inp('db', 'To', t, 'date')}</div>
  <label class="row" style="margin:10px 0"><input type="checkbox" id="dfs" checked> Weekend is Friday–Saturday (Oman, GCC)</label>
  <div class="grid2">${stat('dd', 'Calendar days')}${stat('dw', 'Working days')}${stat('dwk', 'Weeks + days')}${stat('dm', 'Approx. months')}</div>
  <div class="sec"><h3>Add or subtract days</h3></div><div class="grid2">${inp('dx', 'Start', t, 'date')}${inp('dn', 'Days (+/-)', 30)}</div><div class="stat" style="margin-top:12px"><span>Result</span><b id="dr">—</b></div>`;
  const P = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  live(el, () => { const a = P($('#da', el).value), b = P($('#db', el).value); if (isNaN(a) || isNaN(b)) return; const days = Math.round((b - a) / 864e5); const fs = $('#dfs', el).checked; let w = 0; const s = days >= 0 ? 1 : -1; for (let i = 0; i !== days; i += s) { const d = new Date(a); d.setDate(d.getDate() + i + (s > 0 ? 0 : -1)); const wd = d.getDay(); if (fs ? !(wd === 5 || wd === 6) : !(wd === 0 || wd === 6)) w++; }
    $('#dd', el).textContent = days; $('#dw', el).textContent = w * s; $('#dwk', el).textContent = `${Math.trunc(days / 7)}w ${days % 7}d`; $('#dm', el).textContent = (days / 30.4375).toFixed(1);
    const x = P($('#dx', el).value); if (!isNaN(x)) { x.setDate(x.getDate() + (parseInt($('#dn', el).value) || 0)); $('#dr', el).textContent = x.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); } });
}, 'days between due date working days');

/* ================= MONEY ================= */
T('vat', 'VAT calculator', 'Add or extract VAT — Oman 5% by default', 'ti-receipt-tax', 'Money', el => {
  el.innerHTML = `<div class="big" id="vg" style="margin:14px 0 4px">0.000</div><p class="mut" style="text-align:center;margin:0 0 16px" id="vl">Gross</p>
  <div class="grid2">${inp('va', 'Amount', 1000)}${inp('vr', 'VAT rate %', 5)}${sel('vm', 'Amount is', [['net', 'Net — add VAT'], ['gross', 'Gross — extract VAT']], 'net')}${sel('vd', 'Decimals', [[3, '3 (OMR, baisa)'], [2, '2']], 3)}</div>
  <div class="grid2" style="margin-top:12px">${stat('vn', 'Net')}${stat('vv', 'VAT')}</div><button class="btn sm" id="vc" style="margin-top:12px"><i class="ti ti-copy"></i>Copy breakdown</button>`;
  remember(el, 'vat');
  live(el, () => { const a = num(el, 'va'), r = num(el, 'vr') / 100, g = $('#vm', el).value === 'gross', d = +$('#vd', el).value; const net = g ? a / (1 + r) : a, vat = net * r; $('#vn', el).textContent = E.n(net, d); $('#vv', el).textContent = E.n(vat, d); $('#vg', el).textContent = E.n(net + vat, d); });
  $('#vc', el).onclick = () => E.copy(`Net ${$('#vn', el).textContent} + VAT ${$('#vr', el).value}% ${$('#vv', el).textContent} = Gross ${$('#vg', el).textContent}`);
}, 'tax gst oman');

T('fx', 'Currency converter', 'Fixed GCC pegs built in, custom rate for the rest', 'ti-arrows-exchange', 'Money', el => {
  const PEG = { OMR: 0.3845, USD: 1, AED: 3.6725, SAR: 3.75, QAR: 3.64, BHD: 0.376 };
  el.innerHTML = `<div class="big" id="fo" style="margin:14px 0 4px">0</div><p class="mut" id="fl" style="text-align:center;margin:0 0 16px"></p>
  <div class="grid2">${inp('fa', 'Amount', 100)}${sel('ff', 'From', [...Object.keys(PEG), 'Other'], 'USD')}${sel('ft', 'To', [...Object.keys(PEG), 'Other'], 'OMR')}${inp('fr', 'Custom rate (1 From = ? To)', '', 'number')}</div>
  <p class="mut small">USD pegs: OMR 0.3845, AED 3.6725, SAR 3.75, QAR 3.64, BHD 0.376. For floating currencies (INR, EUR, GBP…) enter today’s rate — ask Claude with web search for the live rate.</p>
  <button class="btn sm" id="fs"><i class="ti ti-arrows-left-right"></i>Swap</button>`;
  remember(el, 'fx');
  const calc = () => { const a = num(el, 'fa'), f = $('#ff', el).value, t = $('#ft', el).value; let r = num(el, 'fr');
    if (PEG[f] && PEG[t] && !(r > 0 && (f === 'Other' || t === 'Other'))) { r = PEG[t] / PEG[f]; $('#fr', el).placeholder = r.toFixed(6); }
    if (!(r > 0)) { $('#fo', el).textContent = '—'; $('#fl', el).textContent = 'Enter a rate'; return; }
    $('#fo', el).textContent = E.n(a * r, t === 'OMR' || t === 'BHD' ? 3 : 2); $('#fl', el).textContent = `${E.n(a, 2)} ${f} at ${r.toFixed(6)} → ${t}`; };
  live(el, calc);
  $('#fs', el).onclick = () => { const f = $('#ff', el).value; $('#ff', el).value = $('#ft', el).value; $('#ft', el).value = f; const r = num(el, 'fr'); if (r > 0) $('#fr', el).value = (1 / r).toFixed(6); calc(); };
}, 'exchange rate omr usd aed sar forex');

T('loan', 'Loan / EMI', 'Monthly payment, interest and schedule', 'ti-building-bank', 'Money', el => {
  el.innerHTML = `<div class="big" id="le" style="margin:14px 0 4px">0</div><p class="mut" style="text-align:center;margin:0 0 16px">Monthly payment</p>
  <div class="grid2">${inp('lp', 'Principal', 10000)}${inp('lr', 'Annual rate %', 6)}${inp('ln', 'Months', 36)}</div>
  <div class="grid2" style="margin-top:12px">${stat('lt', 'Total paid')}${stat('li', 'Total interest')}</div>
  <details style="margin-top:14px"><summary style="cursor:pointer;font-weight:600">Amortisation schedule</summary><div class="md" id="ls" style="margin-top:10px"></div></details>`;
  remember(el, 'loan');
  live(el, () => { const P = num(el, 'lp'), r = num(el, 'lr') / 1200, n = Math.round(num(el, 'ln')); const e = n > 0 ? (r ? P * r * (1 + r) ** n / ((1 + r) ** n - 1) : P / n) : NaN;
    $('#le', el).textContent = E.n(e); $('#lt', el).textContent = E.n(e * n); $('#li', el).textContent = E.n(e * n - P);
    if (n > 0 && n <= 600 && isFinite(e)) { let b = P, rows = []; for (let i = 1; i <= n; i++) { const int = b * r, pr = e - int; b -= pr; rows.push(`<tr><td>${i}</td><td>${E.n(pr)}</td><td>${E.n(int)}</td><td>${E.n(Math.max(0, b))}</td></tr>`); } $('#ls', el).innerHTML = `<table><thead><tr><th>#</th><th>Principal</th><th>Interest</th><th>Balance</th></tr></thead><tbody>${rows.join('')}</tbody></table>`; } });
}, 'emi mortgage interest finance');

T('margin', 'Margin vs markup', 'Profit, margin %, markup % and target price', 'ti-percentage', 'Money', el => {
  el.innerHTML = `<div class="grid2">${inp('mc', 'Cost', 800)}${inp('mp', 'Selling price', 1000)}</div><div class="grid2" style="margin-top:12px">${stat('mg', 'Profit')}${stat('mm', 'Margin (on price)')}${stat('mk', 'Markup (on cost)')}</div>
  <div class="sec"><h3>Price for a target</h3></div><div class="grid2">${inp('mt', 'Target margin %', 25)}${stat('mtp', 'Price needed')}${inp('mu', 'Target markup %', 25)}${stat('mup', 'Price needed')}</div>`;
  remember(el, 'margin');
  live(el, () => { const C = num(el, 'mc'), P = num(el, 'mp'), t = num(el, 'mt') / 100, u = num(el, 'mu') / 100; $('#mg', el).textContent = E.n(P - C); $('#mm', el).textContent = P ? ((P - C) / P * 100).toFixed(2) + '%' : '—'; $('#mk', el).textContent = C ? ((P - C) / C * 100).toFixed(2) + '%' : '—'; $('#mtp', el).textContent = t < 1 ? E.n(C / (1 - t)) : '—'; $('#mup', el).textContent = E.n(C * (1 + u)); });
}, 'profit gp pricing');

T('pct', 'Percentage', 'X% of Y, change between, what percent', 'ti-math-symbols', 'Money', el => {
  el.innerHTML = `<div class="card stack"><b>What is X% of Y?</b><div class="grid2">${inp('pa', 'X %', 15)}${inp('pb', 'Y', 200)}</div>${stat('pr1', 'Result')}</div>
  <div class="card stack" style="margin-top:12px"><b>Change from A to B</b><div class="grid2">${inp('pc', 'A (old)', 120)}${inp('pd', 'B (new)', 150)}</div>${stat('pr2', 'Change')}</div>
  <div class="card stack" style="margin-top:12px"><b>X is what % of Y?</b><div class="grid2">${inp('pe', 'X', 30)}${inp('pf', 'Y', 120)}</div>${stat('pr3', 'Percent')}</div>`;
  live(el, () => { $('#pr1', el).textContent = E.n(num(el, 'pa') / 100 * num(el, 'pb')); const a = num(el, 'pc'), b = num(el, 'pd'); $('#pr2', el).textContent = a ? ((b - a) / Math.abs(a) * 100).toFixed(2) + '% (' + (b - a >= 0 ? '+' : '') + E.n(b - a) + ')' : '—'; $('#pr3', el).textContent = num(el, 'pf') ? (num(el, 'pe') / num(el, 'pf') * 100).toFixed(2) + '%' : '—'; });
}, 'percent increase decrease');

T('words', 'Amount in words', 'Cheque-style words for OMR, USD, AED, INR', 'ti-writing', 'Money', el => {
  el.innerHTML = `<div class="grid2">${inp('wa', 'Amount', '1250.750')}${sel('wc', 'Currency', [['OMR', 'Omani Rial (baisa)'], ['USD', 'US Dollar (cents)'], ['AED', 'UAE Dirham (fils)'], ['SAR', 'Saudi Riyal (halalas)'], ['INR', 'Indian Rupee (paise)']], 'OMR')}</div><div class="card" style="margin-top:12px"><div id="wo" style="font-size:18px;font-weight:500"></div></div><button class="btn sm" id="wcp" style="margin-top:10px"><i class="ti ti-copy"></i>Copy</button>`;
  remember(el, 'words');
  const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'], tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const h = n => n < 20 ? ones[n] : n < 100 ? tens[Math.floor(n / 10)] + (n % 10 ? '-' + ones[n % 10] : '') : ones[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' and ' + h(n % 100) : '');
  const w = n => { if (n === 0) return 'Zero'; const u = [[1e12, 'Trillion'], [1e9, 'Billion'], [1e6, 'Million'], [1e3, 'Thousand']]; let s = ''; for (const [v, nm] of u) if (n >= v) { s += w(Math.floor(n / v)) + ' ' + nm + ' '; n %= v; } return (s + (n ? h(n) : '')).trim(); };
  const CUR = { OMR: ['Omani Rials', 'Baisa', 1000], USD: ['US Dollars', 'Cents', 100], AED: ['UAE Dirhams', 'Fils', 100], SAR: ['Saudi Riyals', 'Halalas', 100], INR: ['Indian Rupees', 'Paise', 100] };
  live(el, () => { const v = Math.abs(num(el, 'wa')); const [maj, min, div] = CUR[$('#wc', el).value]; if (!isFinite(v)) { $('#wo', el).textContent = '—'; return; } const whole = Math.floor(v + 1e-9), frac = Math.round((v - whole) * div); $('#wo', el).textContent = `${maj} ${w(whole)}${frac ? ' and ' + min + ' ' + w(frac) : ''} Only`; });
  $('#wcp', el).onclick = () => E.copy($('#wo', el).textContent);
}, 'cheque number to words baisa');

T('split', 'Bill splitter', 'Split a bill with tip and uneven shares', 'ti-receipt', 'Money', el => {
  el.innerHTML = `<div class="grid2">${inp('ba', 'Bill total', 42.5)}${inp('bt', 'Tip %', 10)}${inp('bp', 'People', 4)}</div><div class="grid2" style="margin-top:12px">${stat('bti', 'Tip')}${stat('btt', 'Total with tip')}${stat('bpp', 'Each pays')}</div>`;
  live(el, () => { const a = num(el, 'ba'), t = num(el, 'bt') / 100, p = Math.max(1, Math.floor(num(el, 'bp'))); $('#bti', el).textContent = E.n(a * t); $('#btt', el).textContent = E.n(a * (1 + t)); $('#bpp', el).textContent = E.n(a * (1 + t) / p); });
}, 'restaurant tip share');

T('compound', 'Compound growth', 'Savings or investment growth with monthly top-ups', 'ti-trending-up', 'Money', el => {
  el.innerHTML = `<div class="big" id="cg" style="margin:14px 0">0</div><div class="grid2">${inp('cp', 'Starting amount', 1000)}${inp('cm', 'Monthly add', 100)}${inp('cr', 'Annual return %', 7)}${inp('cy', 'Years', 10)}</div><div class="grid2" style="margin-top:12px">${stat('cin', 'You put in')}${stat('cgr', 'Growth')}</div><div style="height:180px;margin-top:14px;position:relative"><svg id="cch" style="position:absolute;inset:0;width:100%;height:100%"></svg></div><p class="mut small">Illustration only — real returns vary.</p>`;
  remember(el, 'compound');
  const draw = () => { const P = num(el, 'cp') || 0, m = num(el, 'cm') || 0, r = num(el, 'cr') / 1200, y = Math.min(60, Math.max(1, Math.round(num(el, 'cy') || 1))); let b = P, inn = P; const pts = [[0, P, P]];
    for (let i = 1; i <= y * 12; i++) { b = b * (1 + r) + m; inn += m; if (i % 12 === 0) pts.push([i / 12, b, inn]); }
    $('#cg', el).textContent = E.n(b); $('#cin', el).textContent = E.n(inn); $('#cgr', el).textContent = E.n(b - inn);
    const s = $('#cch', el), W = s.clientWidth || 300, H = s.clientHeight || 180, mx = Math.max(...pts.map(p => p[1])) || 1;
    const path = k => pts.map((p, i) => `${i ? 'L' : 'M'}${(p[0] / y * (W - 8) + 4).toFixed(1)},${(H - 6 - p[k] / mx * (H - 16)).toFixed(1)}`).join('');
    s.innerHTML = `<path d="${path(1)} L${W - 4},${H - 6} L4,${H - 6}Z" fill="var(--acc)" opacity=".55"/><path d="${path(1)}" fill="none" stroke="var(--acctxt)" stroke-width="2.5"/><path d="${path(2)}" fill="none" stroke="var(--mut)" stroke-width="2" stroke-dasharray="5 4"/>`; };
  live(el, draw); const ro = new ResizeObserver(draw); ro.observe($('#cch', el)); return () => ro.disconnect();
}, 'investment savings interest sip');

/* ================= FREIGHT ================= */
T('cbm', 'CBM and chargeable weight', 'Cartons → CBM, air and sea chargeable weight', 'ti-box', 'Freight', el => {
  el.innerHTML = `<div class="grid2">${sel('cu', 'Units', [['cm', 'Centimetres'], ['in', 'Inches'], ['m', 'Metres']], 'cm')}${inp('cl', 'Length', 60)}${inp('cw', 'Width', 40)}${inp('chh', 'Height', 40)}${inp('cq', 'Cartons', 50)}${inp('ck', 'Gross weight per carton (kg)', 18)}${inp('cdv', 'Air divisor', 6000)}</div>
  <div class="grid2" style="margin-top:12px">${stat('cv', 'Total CBM')}${stat('cgw', 'Total gross kg')}${stat('cav', 'Air volumetric kg')}${stat('cach', 'Air chargeable kg')}${stat('cwm', 'Sea W/M (revenue tons)')}${stat('cft', 'Cubic feet')}</div>
  <p class="mut small">Air: volumetric = L×W×H(cm) ÷ divisor (6000 IATA; couriers often 5000). Sea LCL: W/M = greater of CBM and tonnes.</p>`;
  remember(el, 'cbm');
  live(el, () => { const f = { cm: .01, in: .0254, m: 1 }[$('#cu', el).value]; const L = num(el, 'cl') * f, W = num(el, 'cw') * f, Hh = num(el, 'chh') * f, q = Math.max(0, num(el, 'cq') || 0), kg = num(el, 'ck') || 0, dv = num(el, 'cdv') || 6000;
    const cbm = L * W * Hh * q, gw = kg * q, vol = cbm * 1e6 / dv; $('#cv', el).textContent = cbm.toFixed(3); $('#cgw', el).textContent = E.n(gw, 1); $('#cav', el).textContent = E.n(vol, 1); $('#cach', el).textContent = E.n(Math.max(vol, gw), 1); $('#cwm', el).textContent = Math.max(cbm, gw / 1000).toFixed(3); $('#cft', el).textContent = (cbm * 35.3147).toFixed(2); });
}, 'volume freight air sea lcl volumetric');

T('cfit', 'Container fit', 'How many cartons fit in 20ft, 40ft, 40HC', 'ti-container', 'Freight', el => {
  const C = { '20GP': [5.898, 2.352, 2.393, 28200], '40GP': [12.032, 2.352, 2.393, 26700], '40HC': [12.032, 2.352, 2.698, 26500] };
  el.innerHTML = `<div class="grid2">${inp('fl', 'Carton L (cm)', 60)}${inp('fw', 'Carton W (cm)', 40)}${inp('fh', 'Carton H (cm)', 40)}${inp('fk', 'Carton weight (kg)', 18)}</div><label class="row" style="margin:10px 0"><input type="checkbox" id="fr" checked> Allow rotating cartons</label><div class="list" id="fo"></div><p class="mut small">Internal dimensions and payloads are typical values — check your line’s spec sheet. Real loading loses space to pallets and gaps; plan 85–90% utilisation.</p>`;
  remember(el, 'cfit');
  live(el, () => { const d = [num(el, 'fl'), num(el, 'fw'), num(el, 'fh')].map(x => x / 100), kg = num(el, 'fk') || 0, rot = $('#fr', el).checked;
    const perms = rot ? [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]] : [[0, 1, 2]];
    $('#fo', el).innerHTML = Object.entries(C).map(([n, [L, W, H, pay]]) => { let best = 0; for (const p of perms) best = Math.max(best, Math.floor(L / d[p[0]]) * Math.floor(W / d[p[1]]) * Math.floor(H / d[p[2]])); const byW = kg ? Math.floor(pay / kg) : Infinity; const fit = Math.min(best, byW); const util = fit * d[0] * d[1] * d[2] / (L * W * H) * 100;
      return `<div class="li"><i class="ti ti-container ic"></i><span class="tx"><b>${n} · ${(L * W * H).toFixed(1)} CBM</b><small>${best} by space · ${byW === Infinity ? '—' : byW} by weight (${(pay / 1000).toFixed(1)} t payload) · ${util.toFixed(0)}% cube used</small></span><span class="disp num" style="font-size:24px;font-weight:700">${isFinite(fit) ? fit : '—'}</span></div>`; }).join(''); });
}, 'container loading 20ft 40ft hc cartons');

T('units', 'Unit converter', 'Length, weight, volume, area, speed, temperature', 'ti-ruler-measure', 'Measures', el => {
  const U = { Length: { m: 1, km: 1000, cm: .01, mm: .001, mi: 1609.344, yd: .9144, ft: .3048, in: .0254, nmi: 1852 }, Weight: { kg: 1, g: .001, t: 1000, lb: .45359237, oz: .028349523, 'short ton': 907.18474, 'long ton': 1016.0469 }, Volume: { 'm³': 1, L: .001, mL: 1e-6, 'ft³': .028316847, 'gal (US)': .003785412, 'bbl (oil)': .158987295 }, Area: { 'm²': 1, 'km²': 1e6, 'ft²': .09290304, acre: 4046.8564, ha: 1e4 }, Speed: { 'km/h': 1 / 3.6, 'm/s': 1, mph: .44704, knot: .514444 }, Temperature: { '°C': 'c', '°F': 'f', K: 'k' } };
  el.innerHTML = `<div class="chips" id="uc">${Object.keys(U).map((k, i) => `<button class="chip" aria-pressed="${i === 0}" data-k="${k}">${k}</button>`).join('')}</div><div class="grid2" style="margin-top:14px">${inp('uv', 'Value', 1)}<div class="field"><label class="lb" for="uf">From</label><select class="inp" id="uf"></select></div></div><div class="list" id="uo" style="margin-top:12px"></div>`;
  let k = 'Length';
  const fill = () => { $('#uf', el).innerHTML = Object.keys(U[k]).map(u => `<option>${u}</option>`).join(''); calc(); };
  const toC = (v, u) => u === '°C' ? v : u === '°F' ? (v - 32) * 5 / 9 : v - 273.15, fromC = (v, u) => u === '°C' ? v : u === '°F' ? v * 9 / 5 + 32 : v + 273.15;
  const calc = () => { const v = num(el, 'uv'), f = $('#uf', el).value; if (!f) return; $('#uo', el).innerHTML = Object.keys(U[k]).filter(u => u !== f).map(u => { const r = k === 'Temperature' ? fromC(toC(v, f), u) : v * U[k][f] / U[k][u]; return `<div class="li"><span class="tx"><b>${u}</b></span><span class="disp num" style="font-size:20px;font-weight:700">${isFinite(r) ? (Math.abs(r) >= 1e6 || (Math.abs(r) < 1e-4 && r) ? r.toExponential(4) : +r.toFixed(6)) : '—'}</span></div>`; }).join(''); };
  $('#uc', el).onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; k = b.dataset.k; $$('#uc .chip', el).forEach(c => c.setAttribute('aria-pressed', c === b)); fill(); };
  $('#uv', el).oninput = calc; $('#uf', el).onchange = calc; fill();
}, 'convert metric imperial kg lb');

/* ================= TEXT & DEV ================= */
const twoPane = (el, { left = 'Input', right = 'Output', modes, run, sample = '' }) => {
  el.innerHTML = `${modes ? `<div class="seg" id="md" style="margin-bottom:12px">${modes.map((m, i) => `<button aria-pressed="${i === 0}" data-m="${m}">${m}</button>`).join('')}</div>` : ''}
  <div class="field"><label class="lb" for="ti">${left}</label><textarea class="inp" id="ti" rows="8" spellcheck="false" style="font-family:ui-monospace,Menlo,monospace;font-size:14px">${esc(sample)}</textarea></div>
  <p class="err" id="te"></p><div class="row" style="justify-content:space-between;margin:6px 0"><b class="small">${right}</b><button class="btn sm" id="tc"><i class="ti ti-copy"></i>Copy</button></div><div class="pre" id="to"></div>`;
  let mode = modes ? modes[0] : null;
  const go = async () => { $('#te', el).textContent = ''; try { $('#to', el).textContent = await run($('#ti', el).value, mode); } catch (e) { $('#te', el).textContent = e.message; $('#to', el).textContent = ''; } };
  if (modes) $('#md', el).onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; mode = b.dataset.m; $$('#md button', el).forEach(x => x.setAttribute('aria-pressed', x === b)); go(); };
  $('#ti', el).oninput = E.debounce(go, 120); $('#tc', el).onclick = () => E.copy($('#to', el).textContent); go();
};
T('json', 'JSON formatter', 'Validate, pretty-print or minify JSON', 'ti-braces', 'Text & Dev', el => twoPane(el, { modes: ['Pretty', 'Minify', 'Sort keys'], sample: '{"trip":"Weekend away","people":[{"name":"Sara","seat":"12A"}],"date":"2026-12-20"}', run: (t, m) => { if (!t.trim()) return ''; let o; try { o = JSON.parse(t); } catch (e) { throw new Error('Invalid JSON: ' + e.message); } const so = v => Array.isArray(v) ? v.map(so) : v && typeof v === 'object' ? Object.keys(v).sort().reduce((a, k) => (a[k] = so(v[k]), a), {}) : v; return m === 'Minify' ? JSON.stringify(o) : JSON.stringify(m === 'Sort keys' ? so(o) : o, null, 2); } }), 'validate beautify');
T('b64', 'Base64', 'Encode or decode text (UTF-8 safe)', 'ti-binary', 'Text & Dev', el => twoPane(el, { modes: ['Encode', 'Decode'], sample: 'Hello, world', run: (t, m) => m === 'Encode' ? btoa(String.fromCharCode(...new TextEncoder().encode(t))) : new TextDecoder().decode(Uint8Array.from(atob(t.trim()), c => c.charCodeAt(0))) }), 'encode decode');
T('url', 'URL encode', 'Encode or decode URL components', 'ti-link', 'Text & Dev', el => twoPane(el, { modes: ['Encode', 'Decode'], sample: 'name=Alex & city=Paris', run: (t, m) => m === 'Encode' ? encodeURIComponent(t) : decodeURIComponent(t) }), 'percent encoding');
T('hash', 'Hash generator', 'SHA-1, SHA-256, SHA-512 of text or a file', 'ti-fingerprint', 'Text & Dev', el => {
  el.innerHTML = `<div class="field"><label class="lb" for="ht">Text</label><textarea class="inp" id="ht" rows="4">hello</textarea></div><div class="row" style="margin:10px 0"><button class="btn sm" id="hf"><i class="ti ti-file"></i>Hash a file instead</button><span class="mut small" id="hn"></span></div><div class="list" id="ho"></div>`;
  const hx = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  const go = async buf => { const out = []; for (const a of ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512']) out.push([a, hx(await crypto.subtle.digest(a, buf))]); $('#ho', el).innerHTML = out.map(([a, h]) => `<div class="li" style="align-items:flex-start"><span class="tx"><b>${a}</b><small style="white-space:normal;overflow-wrap:anywhere;font-family:ui-monospace,monospace">${h}</small></span><button class="ib" data-h="${h}" aria-label="Copy"><i class="ti ti-copy"></i></button></div>`).join(''); };
  $('#ht', el).oninput = () => { $('#hn', el).textContent = ''; go(new TextEncoder().encode($('#ht', el).value)); };
  $('#hf', el).onclick = async () => { const [f] = await E.pickFiles({ multiple: false }); if (!f) return; $('#hn', el).textContent = f.name + ' · ' + E.bytes(f.size); go(await f.arrayBuffer()); };
  $('#ho', el).onclick = e => { const b = e.target.closest('[data-h]'); if (b) E.copy(b.dataset.h); };
  go(new TextEncoder().encode('hello'));
}, 'sha256 checksum integrity');
T('uuid', 'UUID generator', 'Random v4 UUIDs in bulk', 'ti-id', 'Text & Dev', el => {
  el.innerHTML = `<div class="row">${inp('un', 'How many', 5)}<button class="btn pri" id="ug" style="align-self:end">Generate</button><button class="btn" id="uc" style="align-self:end"><i class="ti ti-copy"></i>Copy all</button></div><div class="pre" id="uo" style="margin-top:12px"></div>`;
  const g = () => { $('#uo', el).textContent = Array.from({ length: Math.min(500, Math.max(1, Math.floor(num(el, 'un')) || 1)) }, () => crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = E.rand(16); return (c === 'x' ? r : (r & 3 | 8)).toString(16); })).join('\n'); };
  $('#ug', el).onclick = g; $('#uc', el).onclick = () => E.copy($('#uo', el).textContent); g();
}, 'guid id');
T('regex', 'Regex tester', 'Live matches, groups and replace', 'ti-regex', 'Text & Dev', el => {
  el.innerHTML = `<div class="grid2">${inp('rp', 'Pattern', '([A-Z]{4})(\\d{7})', 'text', 'spellcheck="false"')}${inp('rf', 'Flags', 'g', 'text')}</div><div class="field" style="margin-top:10px"><label class="lb" for="rt">Test text</label><textarea class="inp" id="rt" rows="5">Orders ABCD1234567, WXYZ7654321 and test abc.</textarea></div>${inp('rr', 'Replace with (optional)', '$1-$2', 'text')}<p class="err" id="rerr"></p><div class="pre" id="rm"></div><div class="pre" id="rro" style="margin-top:10px"></div>`;
  remember(el, 'regex');
  live(el, () => { $('#rerr', el).textContent = ''; let re; try { re = new RegExp($('#rp', el).value, $('#rf', el).value); } catch (e) { $('#rerr', el).textContent = e.message; return; } const t = $('#rt', el).value; const ms = $('#rf', el).value.includes('g') ? [...t.matchAll(re)] : [t.match(re)].filter(Boolean);
    $('#rm', el).textContent = ms.length ? ms.map((m, i) => `#${i + 1} “${m[0]}” at ${m.index}` + (m.length > 1 ? '\n   groups: ' + m.slice(1).map((g, j) => `$${j + 1}=${g}`).join(', ') : '')).join('\n') : 'No matches';
    $('#rro', el).textContent = $('#rr', el).value ? t.replace(re, $('#rr', el).value) : ''; });
}, 'regular expression pattern');
T('diff', 'Text diff', 'Compare two texts line by line', 'ti-git-compare', 'Text & Dev', el => {
  el.innerHTML = `<div class="grid2"><div class="field"><label class="lb" for="d1">Original</label><textarea class="inp" id="d1" rows="7">Trip: Weekend away\nDate: 2026-12-20\nPeople: 4\nCity: Paris</textarea></div><div class="field"><label class="lb" for="d2">Changed</label><textarea class="inp" id="d2" rows="7">Trip: Weekend away\nDate: 2026-12-22\nPeople: 4\nCity: Rome\nNotes: moved</textarea></div></div><div class="pre" id="dout" style="margin-top:12px;white-space:pre"></div>`;
  live(el, () => { const a = $('#d1', el).value.split('\n'), b = $('#d2', el).value.split('\n'); const n = a.length, m = b.length, L = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const out = []; let i = 0, j = 0; while (i < n && j < m) { if (a[i] === b[j]) { out.push(['  ', a[i]]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) out.push(['- ', a[i++]]); else out.push(['+ ', b[j++]]); } while (i < n) out.push(['- ', a[i++]]); while (j < m) out.push(['+ ', b[j++]]);
    $('#dout', el).innerHTML = out.map(([s, l]) => `<div style="${s === '- ' ? 'background:rgba(220,60,60,.15);color:var(--bad)' : s === '+ ' ? 'background:rgba(47,191,115,.15);color:var(--acctxt)' : ''}">${esc(s + l)}</div>`).join(''); });
}, 'compare difference');
T('count', 'Word counter', 'Words, characters, sentences, reading time', 'ti-letter-case', 'Text & Dev', el => {
  el.innerHTML = `<textarea class="inp" id="wt" rows="8" placeholder="Paste or type text"></textarea><div class="grid2" style="margin-top:12px">${stat('wc1', 'Words')}${stat('wc2', 'Characters')}${stat('wc3', 'No spaces')}${stat('wc4', 'Sentences')}${stat('wc5', 'Paragraphs')}${stat('wc6', 'Reading time')}</div>`;
  live(el, () => { const t = $('#wt', el).value, w = (t.match(/\S+/g) || []).length; $('#wc1', el).textContent = w; $('#wc2', el).textContent = t.length; $('#wc3', el).textContent = t.replace(/\s/g, '').length; $('#wc4', el).textContent = (t.match(/[^.!?]+[.!?]+/g) || []).length; $('#wc5', el).textContent = t.split(/\n\s*\n/).filter(x => x.trim()).length; $('#wc6', el).textContent = Math.max(1, Math.round(w / 230)) + ' min'; });
}, 'characters count length');
T('case', 'Case converter', 'UPPER, lower, Title, camelCase, snake_case and more', 'ti-text-size', 'Text & Dev', el => twoPane(el, { modes: ['UPPER', 'lower', 'Title', 'Sentence', 'camel', 'snake', 'kebab'], sample: 'my weekend plans draft', run: (t, m) => { const w = t.trim().split(/[\s_\-]+/).filter(Boolean); switch (m) { case 'UPPER': return t.toUpperCase(); case 'lower': return t.toLowerCase(); case 'Title': return t.toLowerCase().replace(/\b\w/g, c => c.toUpperCase()); case 'Sentence': return t.toLowerCase().replace(/(^\s*\w|[.!?]\s+\w)/g, c => c.toUpperCase()); case 'camel': return w.map((x, i) => i ? x[0].toUpperCase() + x.slice(1).toLowerCase() : x.toLowerCase()).join(''); case 'snake': return w.map(x => x.toLowerCase()).join('_'); default: return w.map(x => x.toLowerCase()).join('-'); } } }), 'uppercase lowercase');
T('jwt', 'JWT decoder', 'Read a token’s header and payload (no verification)', 'ti-key', 'Text & Dev', el => twoPane(el, { sample: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjMiLCJuYW1lIjoiQWxleCIsImlhdCI6MTc2NTQ1MDAwMH0.sig', run: t => { const p = t.trim().split('.'); if (p.length < 2) throw new Error('A JWT has three dot-separated parts.'); const d = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0)))); const pl = d(p[1]); ['iat', 'exp', 'nbf'].forEach(k => { if (pl[k]) pl[k + '_readable'] = new Date(pl[k] * 1000).toISOString(); }); return 'HEADER\n' + JSON.stringify(d(p[0]), null, 2) + '\n\nPAYLOAD\n' + JSON.stringify(pl, null, 2) + (pl.exp ? `\n\n${pl.exp * 1000 < Date.now() ? 'EXPIRED' : 'Not expired'}` : ''); } }), 'token auth bearer');
T('csv', 'CSV ⇄ JSON', 'Convert between CSV and JSON', 'ti-table-export', 'Text & Dev', el => twoPane(el, { modes: ['CSV → JSON', 'JSON → CSV'], sample: 'item,shop,price\nA-001,Corner Cafe,4.50\nA-002,"Books, Etc",12.00', run: (t, m) => {
  if (m === 'CSV → JSON') { const rows = []; let r = [], f = '', q = false; for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '"' && t[i + 1] === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c; } else if (c === '"') q = true; else if (c === ',') { r.push(f); f = ''; } else if (c === '\n') { r.push(f.replace(/\r$/, '')); rows.push(r); r = []; f = ''; } else f += c; } if (f || r.length) { r.push(f); rows.push(r); } const [h, ...b] = rows; return JSON.stringify(b.filter(x => x.length > 1 || x[0]).map(x => Object.fromEntries(h.map((k, i) => [k, x[i] ?? '']))), null, 2); }
  const a = JSON.parse(t); if (!Array.isArray(a)) throw new Error('Expected an array of objects'); const ks = [...new Set(a.flatMap(Object.keys))]; const q2 = v => { v = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }; return [ks.join(','), ...a.map(o => ks.map(k => q2(o[k])).join(','))].join('\n'); } }), 'spreadsheet convert');
T('mdprev', 'Markdown preview', 'Write Markdown, see it rendered', 'ti-markdown', 'Text & Dev', el => {
  el.innerHTML = `<div class="split"><textarea class="inp" id="mi" rows="14" style="font-family:ui-monospace,monospace;font-size:14px"># Weekly plan\n\n| Day | Plan |\n|---|---|\n| Sat | Games night |\n| Sun | Hike |\n\n- **Gym** three times\n- Read one chapter a day</textarea><div class="out md" id="mo"></div></div>`;
  live(el, () => E.mdInto($('#mo', el), $('#mi', el).value));
}, 'md render');
T('pass', 'Password generator', 'Strong passwords and passphrases', 'ti-lock-password', 'Text & Dev', el => {
  const W = 'anchor,barrel,cargo,delta,ember,falcon,glacier,harbor,island,jasmine,kettle,lantern,marble,nectar,orbit,pepper,quartz,river,saffron,tundra,umber,velvet,willow,xenon,yonder,zephyr,copper,dune,frost,mango,oasis,pearl,raven,sable,tiger,cobalt,harvest,meadow,summit,thunder'.split(',');
  el.innerHTML = `<div class="pre" id="po" style="font-size:20px;text-align:center;min-height:60px;display:grid;place-items:center"></div><div class="seg" id="pm" style="margin:12px 0"><button aria-pressed="true" data-m="p">Password</button><button aria-pressed="false" data-m="w">Passphrase</button></div>
  <div class="field"><label class="lb" for="pl">Length <b id="plv">20</b></label><input type="range" id="pl" min="8" max="64" value="20"></div>
  <div class="row" id="pk">${[['pu', 'A–Z'], ['plo', 'a–z'], ['pd', '0–9'], ['ps', 'Symbols']].map(([k, t]) => `<label class="row" style="gap:6px"><input type="checkbox" id="${k}" checked>${t}</label>`).join('')}</div>
  <div class="row" style="margin-top:12px"><button class="btn pri" id="pg"><i class="ti ti-refresh"></i>Generate</button><button class="btn" id="pc"><i class="ti ti-copy"></i>Copy</button><span class="mut small" id="pe"></span></div>`;
  let mode = 'p';
  const g = () => { const L = +$('#pl', el).value; $('#plv', el).textContent = L; let out, bits;
    if (mode === 'w') { const n = Math.max(3, Math.round(L / 5)); out = Array.from({ length: n }, () => W[E.rand(W.length)]).join('-') + '-' + (10 + E.rand(90)); bits = n * Math.log2(W.length) + 6.5; $('#plv', el).textContent = n + ' words'; }
    else { const S = { pu: 'ABCDEFGHJKLMNPQRSTUVWXYZ', plo: 'abcdefghijkmnopqrstuvwxyz', pd: '23456789', ps: '!@#$%^&*-_=+?' }; let pool = ''; for (const k in S) if ($('#' + k, el).checked) pool += S[k]; if (!pool) { $('#po', el).textContent = 'Pick at least one set'; return; } out = Array.from({ length: L }, () => pool[E.rand(pool.length)]).join(''); bits = L * Math.log2(pool.length); }
    $('#po', el).textContent = out; $('#pe', el).textContent = `≈${Math.round(bits)} bits · ${bits > 100 ? 'excellent' : bits > 70 ? 'strong' : bits > 50 ? 'fair' : 'weak'}`; };
  $('#pm', el).onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; mode = b.dataset.m; $$('#pm button', el).forEach(x => x.setAttribute('aria-pressed', x === b)); $('#pk', el).style.display = mode === 'w' ? 'none' : ''; g(); };
  $('#pg', el).onclick = g; $('#pl', el).oninput = g; $$('#pk input', el).forEach(c => c.onchange = g); $('#pc', el).onclick = () => E.copy($('#po', el).textContent); g();
}, 'secure random passphrase');
T('qr', 'QR code generator', 'Text, link, Wi-Fi or contact → QR image', 'ti-qrcode', 'Text & Dev', el => {
  el.innerHTML = `<div class="seg" id="qm" style="margin-bottom:12px"><button aria-pressed="true" data-m="t">Text / link</button><button aria-pressed="false" data-m="w">Wi-Fi</button><button aria-pressed="false" data-m="c">Contact</button></div><div id="qf"></div><div style="display:grid;place-items:center;margin:16px 0"><canvas id="qc" width="600" height="600" style="width:min(280px,70vw);height:auto;border-radius:12px;background:#fff"></canvas></div><div class="row" style="justify-content:center"><button class="btn pri" id="qd"><i class="ti ti-download"></i>Save PNG</button></div>`;
  let mode = 't';
  const forms = { t: inp('q1', 'Text or URL', 'https://claude.ai', 'text'), w: inp('q1', 'Network name', 'Home-WiFi', 'text') + inp('q2', 'Password', '', 'text') + sel('q3', 'Security', ['WPA', 'WEP', 'nopass'], 'WPA'), c: inp('q1', 'Name', '', 'text') + inp('q2', 'Phone', '+968', 'tel') + inp('q3', 'Email', '', 'email') + inp('q4', 'Company', '', 'text') };
  const data = () => { const v = id => ($('#' + id, el) || {}).value || ''; const e = s => s.replace(/([\\;,:"])/g, '\\$1'); return mode === 't' ? v('q1') : mode === 'w' ? `WIFI:T:${v('q3')};S:${e(v('q1'))};P:${e(v('q2'))};;` : `BEGIN:VCARD\nVERSION:3.0\nFN:${v('q1')}\nTEL:${v('q2')}\nEMAIL:${v('q3')}\nORG:${v('q4')}\nEND:VCARD`; };
  const draw = async () => { await E.loadScript('vendor/qrcode.js'); const d = data(); const c = $('#qc', el), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 600, 600); if (!d) return; const q = qrcode(0, 'M'); q.addData(unescape(encodeURIComponent(d))); q.make(); const n = q.getModuleCount(), s = Math.floor(540 / n), o = (600 - s * n) / 2; x.fillStyle = '#000'; for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect(o + k * s, o + r * s, s, s); };
  const setF = () => { $('#qf', el).innerHTML = `<div class="stack">${forms[mode]}</div>`; draw(); };
  $('#qm', el).onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; mode = b.dataset.m; $$('#qm button', el).forEach(x => x.setAttribute('aria-pressed', x === b)); setF(); };
  $('#qf', el).oninput = E.debounce(draw, 150); $('#qd', el).onclick = () => $('#qc', el).toBlob(b => E.save(b, 'qr-code.png'));
  setF();
}, 'barcode wifi vcard');
T('color', 'Color converter', 'HEX, RGB, HSL with contrast check', 'ti-color-picker', 'Text & Dev', el => {
  el.innerHTML = `<div class="row"><input type="color" id="cp" value="#b8f5d0" style="width:64px;height:64px;border:0;background:none;padding:0">${inp('ch', 'HEX', '#b8f5d0', 'text')}</div><div class="list" id="co" style="margin-top:12px"></div>`;
  const conv = hex => { const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim()); if (!m) return null; const n = parseInt(m[1], 16), r = n >> 16, g = n >> 8 & 255, b = n & 255; const R = r / 255, G = g / 255, B = b / 255, mx = Math.max(R, G, B), mn = Math.min(R, G, B), l = (mx + mn) / 2, d = mx - mn; let h = 0, s = 0; if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === R ? ((G - B) / d) % 6 : mx === G ? (B - R) / d + 2 : (R - G) / d + 4; h = Math.round(h * 60 + 360) % 360; } const lum = c => { c /= 255; return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }; const L = .2126 * lum(r) + .7152 * lum(g) + .0722 * lum(b); return { hex: '#' + m[1].toLowerCase(), rgb: `rgb(${r}, ${g}, ${b})`, hsl: `hsl(${h}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`, w: (1.05 / (L + .05)).toFixed(2), k: ((L + .05) / .05).toFixed(2) }; };
  const show = hex => { const c = conv(hex); if (!c) return; $('#co', el).innerHTML = [['HEX', c.hex], ['RGB', c.rgb], ['HSL', c.hsl], ['Contrast on white', c.w + ':1 ' + (c.w >= 4.5 ? 'passes' : 'fails') + ' AA'], ['Contrast on black', c.k + ':1 ' + (c.k >= 4.5 ? 'passes' : 'fails') + ' AA']].map(([a, b]) => `<button class="li" data-c="${esc(b)}"><span style="width:28px;height:28px;border-radius:8px;background:${c.hex};flex:none;border:1px solid var(--line)"></span><span class="tx"><b>${a}</b><small>${esc(b)}</small></span><i class="ti ti-copy"></i></button>`).join(''); };
  $('#cp', el).oninput = e => { $('#ch', el).value = e.target.value; show(e.target.value); };
  $('#ch', el).oninput = e => { const c = conv(e.target.value); if (c) { $('#cp', el).value = c.hex; show(c.hex); } };
  $('#co', el).onclick = e => { const b = e.target.closest('[data-c]'); if (b) E.copy(b.dataset.c.split(' ')[0]); }; show('#b8f5d0');
}, 'hex rgb hsl contrast');
T('epoch', 'Timestamp converter', 'Unix time ⇄ readable date', 'ti-clock-code', 'Text & Dev', el => {
  el.innerHTML = `<div class="stat" style="margin-bottom:12px"><span>Now (Unix seconds)</span><b id="en">—</b></div><div class="grid2">${inp('ei', 'Unix timestamp (s or ms)', Math.floor(Date.now() / 1000))}${inp('ed', 'Date and time', new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16), 'datetime-local')}</div><div class="list" id="eo" style="margin-top:12px"></div>`;
  const iv = setInterval(() => $('#en', el).textContent = Math.floor(Date.now() / 1000), 1000); $('#en', el).textContent = Math.floor(Date.now() / 1000);
  const show = d => { $('#eo', el).innerHTML = isNaN(d) ? '' : [['Local', d.toLocaleString()], ['UTC', d.toUTCString()], ['ISO 8601', d.toISOString()], ['Unix seconds', Math.floor(d / 1000)], ['Unix ms', +d]].map(([a, b]) => `<div class="li"><span class="tx"><b>${a}</b><small>${esc(b)}</small></span></div>`).join(''); };
  $('#ei', el).oninput = e => { let v = +e.target.value; if (v < 1e11) v *= 1000; show(new Date(v)); };
  $('#ed', el).oninput = e => { const d = new Date(e.target.value); $('#ei', el).value = Math.floor(d / 1000); show(d); };
  show(new Date()); return () => clearInterval(iv);
}, 'epoch unix time');

/* ================= IMAGE ================= */
T('img', 'Image resize and convert', 'Resize, compress, convert to JPG/PNG/WebP, strip metadata', 'ti-photo-cog', 'Image', el => {
  el.innerHTML = `<div id="iz"></div><div id="iw" class="stack hide" style="margin-top:14px"><div class="grid2">${sel('ifm', 'Format', [['image/jpeg', 'JPG'], ['image/png', 'PNG'], ['image/webp', 'WebP']], 'image/jpeg')}${inp('imx', 'Max width/height (px)', 1920)}</div><div class="field"><label class="lb" for="iq">Quality <b id="iqv">82</b>%</label><input type="range" id="iq" min="30" max="100" value="82"></div><p class="mut small">Re-encoding removes EXIF metadata such as GPS location.</p><button class="btn pri" id="igo"><i class="ti ti-wand"></i>Convert all</button><div class="files" id="ires"></div></div>`;
  let files = [];
  E.dropzone($('#iz', el), { accept: 'image/*', label: 'Choose images' }, f => { files = f; $('#iw', el).classList.remove('hide'); $('#ires', el).innerHTML = f.map(x => `<div class="file"><i class="ti ti-photo"></i><span class="tx"><b>${esc(x.name)}</b><small>${E.bytes(x.size)}</small></span></div>`).join(''); });
  $('#iq', el).oninput = e => $('#iqv', el).textContent = e.target.value;
  $('#igo', el).onclick = async () => { const fmt = $('#ifm', el).value, mx = num(el, 'imx') || 99999, q = num(el, 'iq') / 100, ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }[fmt]; const out = [];
    for (const f of files) { const bmp = await createImageBitmap(f).catch(() => null); if (!bmp) continue; const s = Math.min(1, mx / Math.max(bmp.width, bmp.height)); const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s); const x = c.getContext('2d'); if (fmt === 'image/jpeg') { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); } x.drawImage(bmp, 0, 0, c.width, c.height); const b = await new Promise(r => c.toBlob(r, fmt, q)); out.push({ b, name: f.name.replace(/\.[^.]+$/, '') + '.' + ext, w: c.width, h: c.height, was: f.size }); }
    $('#ires', el).innerHTML = out.map((o, i) => `<div class="file"><i class="ti ti-photo-check"></i><span class="tx"><b>${esc(o.name)}</b><small>${o.w}×${o.h} · ${E.bytes(o.was)} → ${E.bytes(o.b.size)} (${Math.round((1 - o.b.size / o.was) * 100)}% smaller)</small></span><button class="btn sm" data-i="${i}"><i class="ti ti-download"></i></button></div>`).join('') + (out.length > 1 ? '<button class="btn sm acc" id="izip"><i class="ti ti-file-zip"></i>Download all as ZIP</button>' : '');
    $('#ires', el).onclick = async e => { const b = e.target.closest('[data-i]'); if (b) { const o = out[+b.dataset.i]; E.save(o.b, o.name); } if (e.target.closest('#izip')) { await E.loadScript('vendor/jszip.min.js'); const z = new JSZip(); out.forEach(o => z.file(o.name, o.b)); E.save(await z.generateAsync({ type: 'blob' }), 'images.zip'); } }; };
}, 'compress jpg png webp heic exif');

/* ================= DEVICE ================= */
const needSensors = (el, what) => { if (E.env.inArtifact) { el.insertAdjacentHTML('afterbegin', `<div class="card small" style="margin-bottom:12px"><i class="ti ti-info-circle"></i> ${what} needs device sensors, which pages inside Claude can’t reach. It works in the installed Kairo app on your phone.</div>`); } };

T('flash', 'Flashlight', 'Full-screen light — white, warm, red, strobe, SOS', 'ti-bulb', 'Device', el => {
  el.innerHTML = `<p class="mut" style="margin-top:0">Lights the whole screen at full white. For maximum brightness, turn your screen brightness up in Control Centre.</p>
  <div class="grid2">${[['#ffffff', 'Pure white'], ['#fff4dc', 'Warm'], ['#ff2a1a', 'Red (night vision)'], ['#b8f5d0', 'Mint']].map(([c, t]) => `<button class="tile" data-c="${c}" style="min-height:96px"><span style="width:34px;height:34px;border-radius:50%;background:${c};border:1px solid var(--line)"></span><b>${t}</b></button>`).join('')}</div>
  <div class="row" style="margin-top:12px"><button class="btn" data-mode="strobe"><i class="ti ti-bolt"></i>Strobe</button><button class="btn" data-mode="sos"><i class="ti ti-sos"></i>SOS</button></div>`;
  let ov = null, wl = null, timer = null;
  const off = () => { clearInterval(timer); clearTimeout(timer); timer = null; if (ov) { ov.remove(); ov = null; } if (wl) { wl.release().catch(() => {}); wl = null; } if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
  const on = async (color, mode) => { off(); ov = document.createElement('div'); ov.style.cssText = `position:fixed;inset:0;z-index:200;background:${color};display:flex;align-items:flex-end;justify-content:center;padding-bottom:calc(30px + env(safe-area-inset-bottom));cursor:pointer`; ov.innerHTML = `<button class="btn" style="background:rgba(0,0,0,.08);color:rgba(0,0,0,.45);border:0">Tap anywhere to turn off</button>`; ov.onclick = off; document.body.append(ov);
    try { wl = await navigator.wakeLock.request('screen'); } catch (e) {}
    try { await document.documentElement.requestFullscreen(); } catch (e) {}
    if (mode === 'strobe') { let s = 0; timer = setInterval(() => { if (ov) ov.style.background = (s = !s) ? color : '#000'; }, 90); }
    if (mode === 'sos') { const seq = [1, 0, 1, 0, 1, 0, 0, 3, 0, 3, 0, 3, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0]; let i = 0; const step = () => { if (!ov) return; const v = seq[i % seq.length]; ov.style.background = v ? color : '#000'; timer = setTimeout(step, v === 3 ? 600 : 200); i++; }; step(); } };
  el.onclick = e => { const c = e.target.closest('[data-c]'); if (c) on(c.dataset.c); const m = e.target.closest('[data-mode]'); if (m) on('#ffffff', m.dataset.mode); };
  return off;
}, 'torch light screen bright sos');

T('compass', 'Compass', 'Live heading with true bearings', 'ti-compass', 'Device', el => {
  el.innerHTML = `<div style="position:relative;width:min(320px,84vw);aspect-ratio:1;margin:10px auto">
  <svg id="rose" viewBox="-160 -160 320 320" style="width:100%;height:100%;transition:transform .15s linear">
    <circle r="152" fill="var(--bg2)" stroke="var(--line)" stroke-width="2"/>
    ${Array.from({ length: 72 }, (_, i) => { const a = i * 5, big = a % 30 === 0, r1 = big ? 128 : 138; return `<line x1="0" y1="-${r1}" x2="0" y2="-146" stroke="var(--ink)" stroke-width="${big ? 3 : 1.2}" transform="rotate(${a})" opacity="${big ? 1 : .5}"/>`; }).join('')}
    ${['N', 'E', 'S', 'W'].map((d, i) => `<text x="0" y="-100" text-anchor="middle" dominant-baseline="middle" font-family="Space Grotesk" font-weight="700" font-size="28" fill="${d === 'N' ? '#e0483e' : 'var(--ink)'}" transform="rotate(${i * 90})">${d}</text>`).join('')}
    ${[30, 60, 120, 150, 210, 240, 300, 330].map(a => `<text x="0" y="-112" text-anchor="middle" font-size="12" fill="var(--mut)" transform="rotate(${a})">${a}</text>`).join('')}
    <g id="qb" style="display:none"><line x1="0" y1="0" x2="0" y2="-90" stroke="#2fbf73" stroke-width="4" stroke-linecap="round"/><circle cy="-92" r="7" fill="#2fbf73"/></g>
  </svg>
  <svg viewBox="-160 -160 320 320" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none"><path d="M0,-150 L10,-128 L-10,-128Z" fill="#e0483e"/><circle r="5" fill="var(--ink)"/></svg></div>
  <div class="big" id="hd">—</div><p class="mut" id="hc" style="text-align:center;margin:4px 0 14px">Tap Start to read the compass</p>
  <div class="row" style="justify-content:center"><button class="btn pri" id="cst"><i class="ti ti-compass"></i>Start</button><label class="row" style="gap:6px"><input type="checkbox" id="cq"> Qibla direction</label></div>`;
  needSensors(el, 'The compass');
  let h = null, qibla = null;
  const card = d => ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'][Math.round(d / 22.5) % 16];
  const onOri = e => { let hh = e.webkitCompassHeading; if (hh == null && e.absolute && e.alpha != null) hh = 360 - e.alpha; if (hh == null) return; h = (hh + 360) % 360; $('#rose', el).style.transform = `rotate(${-h}deg)`; $('#hd', el).textContent = Math.round(h) + '°'; $('#hc', el).textContent = card(h) + (qibla != null && $('#cq', el).checked ? ` · Qibla ${Math.round(qibla)}°` : ''); };
  $('#cst', el).onclick = async () => {
    try { if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) { const p = await DeviceOrientationEvent.requestPermission(); if (p !== 'granted') { E.toast('Motion access was declined'); return; } } } catch (e) { E.toast('Motion sensors are not available here'); return; }
    addEventListener('deviceorientationabsolute', onOri); addEventListener('deviceorientation', onOri);
    $('#hc', el).textContent = 'Hold the phone flat'; setTimeout(() => { if (h == null) $('#hc', el).textContent = 'No compass sensor found on this device'; }, 3000);
  };
  $('#cq', el).onchange = e => { if (!e.target.checked) { $('#qb', el).style.display = 'none'; return; } if (!navigator.geolocation) { E.toast('Location not available'); return; }
    navigator.geolocation.getCurrentPosition(p => { const r = x => x * Math.PI / 180, la = r(p.coords.latitude), lo = r(p.coords.longitude), kl = r(21.4225), ko = r(39.8262); qibla = (Math.atan2(Math.sin(ko - lo), Math.cos(la) * Math.tan(kl) - Math.sin(la) * Math.cos(ko - lo)) * 180 / Math.PI + 360) % 360; const g = $('#qb', el); g.style.display = ''; g.setAttribute('transform', `rotate(${qibla})`); }, () => { E.toast('Location access was declined'); e.target.checked = false; }, { enableHighAccuracy: true, timeout: 10000 }); };
  return () => { removeEventListener('deviceorientationabsolute', onOri); removeEventListener('deviceorientation', onOri); };
}, 'direction north heading bearing qibla');

T('map', 'Map', 'Live map with your location, search-free pins and distance', 'ti-map-2', 'Device', el => {
  el.innerHTML = `<div id="mp" style="height:min(62vh,560px);border-radius:16px;overflow:hidden;background:var(--bg2)"></div>
  <div class="row" style="margin-top:12px"><button class="btn pri" id="mloc"><i class="ti ti-current-location"></i>My location</button><button class="btn" id="mpin"><i class="ti ti-map-pin"></i>Drop pin</button><button class="btn" id="mclr">Clear pins</button><a class="btn" id="mext" target="_blank" rel="noopener"><i class="ti ti-external-link"></i>Open in Maps</a></div>
  <p class="mut small" id="mi">Tap the map to drop pins; the distance between consecutive pins is measured.</p>`;
  needSensors(el, 'The map (live tiles and GPS)');
  let map, me, pins = [], line;
  const ensureCss = () => { if (!document.querySelector('link[href$="leaflet.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'vendor/leaflet/leaflet.css'; document.head.append(l); } };
  ensureCss();
  E.loadScript('vendor/leaflet/leaflet.js').then(() => {
    L.Icon.Default.imagePath = 'vendor/leaflet/images/';
    const c = store.get('mapc', [23.588, 58.3829, 12]);
    map = L.map($('#mp', el), { zoomControl: true, attributionControl: true }).setView([c[0], c[1]], c[2]);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
    map.on('moveend', () => { const m = map.getCenter(); store.set('mapc', [m.lat, m.lng, map.getZoom()]); $('#mext', el).href = `https://maps.apple.com/?ll=${m.lat.toFixed(5)},${m.lng.toFixed(5)}&z=${map.getZoom()}`; });
    map.on('click', e => addPin(e.latlng));
    map.fire('moveend');
  }).catch(() => { $('#mp', el).innerHTML = '<p class="mut" style="padding:16px">Map library failed to load.</p>'; });
  const addPin = ll => { const m = L.marker(ll).addTo(map); pins.push(m); if (line) line.remove(); if (pins.length > 1) { line = L.polyline(pins.map(p => p.getLatLng()), { color: '#2fbf73', weight: 4 }).addTo(map); let d = 0; for (let i = 1; i < pins.length; i++) d += pins[i - 1].getLatLng().distanceTo(pins[i].getLatLng()); $('#mi', el).textContent = `${pins.length} pins · ${(d / 1000).toFixed(2)} km straight-line total`; } m.bindPopup(`${ll.lat.toFixed(5)}, ${ll.lng.toFixed(5)}`); };
  $('#mloc', el).onclick = () => { if (!navigator.geolocation) return E.toast('Location not available'); $('#mi', el).textContent = 'Finding you…'; navigator.geolocation.getCurrentPosition(p => { const ll = [p.coords.latitude, p.coords.longitude]; map.setView(ll, 16); if (me) me.remove(); me = L.circleMarker(ll, { radius: 9, color: '#fff', weight: 3, fillColor: '#2f7bff', fillOpacity: 1 }).addTo(map); L.circle(ll, { radius: p.coords.accuracy, color: '#2f7bff', weight: 1, fillOpacity: .08 }).addTo(map); $('#mi', el).textContent = `You are here · ±${Math.round(p.coords.accuracy)} m`; }, () => { $('#mi', el).textContent = 'Location access was declined or unavailable.'; }, { enableHighAccuracy: true, timeout: 12000 }); };
  $('#mpin', el).onclick = () => map && addPin(map.getCenter());
  $('#mclr', el).onclick = () => { pins.forEach(p => p.remove()); pins = []; if (line) line.remove(); line = null; $('#mi', el).textContent = 'Pins cleared.'; };
  return () => { if (map) map.remove(); };
}, 'gps location navigation distance');

T('level', 'Spirit level', 'Bubble level for shelves and frames', 'ti-ruler-2', 'Device', el => {
  el.innerHTML = `<div style="position:relative;width:min(300px,80vw);aspect-ratio:1;margin:10px auto;border-radius:50%;background:var(--bg2);border:2px solid var(--line)"><div style="position:absolute;inset:38%;border-radius:50%;border:2px dashed var(--mut)"></div><div id="bub" style="position:absolute;left:50%;top:50%;width:56px;height:56px;margin:-28px;border-radius:50%;background:var(--acc);box-shadow:0 2px 10px rgba(0,0,0,.25);transition:transform .08s linear"></div></div><div class="grid2">${stat('lx', 'Tilt left/right')}${stat('ly', 'Tilt front/back')}</div><div class="row" style="justify-content:center;margin-top:12px"><button class="btn pri" id="lst">Start</button></div>`;
  needSensors(el, 'The level');
  const on = e => { const x = Math.max(-45, Math.min(45, e.gamma || 0)), y = Math.max(-45, Math.min(45, e.beta || 0)); $('#bub', el).style.transform = `translate(${x * 2.6}px,${y * 2.6}px)`; $('#bub', el).style.background = Math.abs(x) < 1 && Math.abs(y) < 1 ? '#2fbf73' : 'var(--acc)'; $('#lx', el).textContent = x.toFixed(1) + '°'; $('#ly', el).textContent = y.toFixed(1) + '°'; };
  $('#lst', el).onclick = async () => { try { if (DeviceOrientationEvent.requestPermission) { if (await DeviceOrientationEvent.requestPermission() !== 'granted') return E.toast('Motion access was declined'); } } catch (e) { return E.toast('Motion sensors are not available here'); } addEventListener('deviceorientation', on); };
  return () => removeEventListener('deviceorientation', on);
}, 'bubble tilt angle');

T('speed', 'Speedometer', 'GPS speed, max speed and trip distance', 'ti-gauge', 'Device', el => {
  el.innerHTML = `<div class="big" id="spv" style="font-size:clamp(64px,22vw,120px);margin:20px 0 0">0</div><p class="mut" style="text-align:center;margin:0 0 16px"><span id="spu">km/h</span></p><div class="grid2">${stat('spm', 'Max')}${stat('spd', 'Distance')}${stat('spa', 'Accuracy')}${stat('spt', 'Time')}</div><div class="row" style="justify-content:center;margin-top:14px"><button class="btn pri" id="sps">Start</button><button class="btn" id="spk">Switch to knots</button></div>`;
  needSensors(el, 'The speedometer');
  let wid = null, max = 0, dist = 0, last = null, t0 = 0, kn = false, iv;
  const hv = (a, b) => { const R = 6371e3, r = x => x * Math.PI / 180, dLa = r(b.latitude - a.latitude), dLo = r(b.longitude - a.longitude); const s = Math.sin(dLa / 2) ** 2 + Math.cos(r(a.latitude)) * Math.cos(r(b.latitude)) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(s)); };
  const f = v => kn ? v * 1.943844 : v * 3.6;
  $('#sps', el).onclick = e => { if (wid != null) { navigator.geolocation.clearWatch(wid); wid = null; clearInterval(iv); e.target.textContent = 'Start'; return; } if (!navigator.geolocation) return E.toast('Location not available'); t0 = Date.now(); e.target.textContent = 'Stop';
    iv = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); $('#spt', el).textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }, 1000);
    wid = navigator.geolocation.watchPosition(p => { const c = p.coords; let sp = c.speed; if (last) { const d = hv(last.coords, c); if (c.accuracy < 50) dist += d; if (sp == null) sp = d / ((p.timestamp - last.timestamp) / 1000 || 1); } last = p; sp = Math.max(0, sp || 0); max = Math.max(max, sp); $('#spv', el).textContent = Math.round(f(sp)); $('#spm', el).textContent = Math.round(f(max)); $('#spd', el).textContent = kn ? (dist / 1852).toFixed(2) + ' nm' : (dist / 1000).toFixed(2) + ' km'; $('#spa', el).textContent = '±' + Math.round(c.accuracy) + ' m'; }, () => E.toast('Location access was declined'), { enableHighAccuracy: true, maximumAge: 0 }); };
  $('#spk', el).onclick = e => { kn = !kn; $('#spu', el).textContent = kn ? 'knots' : 'km/h'; e.target.textContent = kn ? 'Switch to km/h' : 'Switch to knots'; };
  return () => { if (wid != null) navigator.geolocation.clearWatch(wid); clearInterval(iv); };
}, 'gps velocity knots');

T('notes', 'Notes', 'Quick notes that save as you type', 'ti-notes', 'Device', el => {
  let notes = store.get('notes', [{ id: E.uid(), t: '', u: Date.now() }]), cur = notes[0].id;
  el.innerHTML = `<div class="split"><div class="stack"><button class="btn pri" id="nn"><i class="ti ti-plus"></i>New note</button><div class="list" id="nl"></div></div><div class="stack"><textarea class="inp" id="nt" rows="16" placeholder="Start typing…"></textarea><div class="row"><span class="mut small" id="ns" style="flex:1"></span><button class="btn sm" id="nsv"><i class="ti ti-download"></i>Save as file</button><button class="btn sm" id="nai"><i class="ti ti-sparkles"></i>Tidy with AI</button><button class="btn sm" id="nd"><i class="ti ti-trash"></i></button></div></div></div>`;
  $('#nl',el).insertAdjacentHTML('beforebegin','<input class="inp" type="search" aria-label="Search notes" placeholder="Search notes" id="findnote"><button class="btn sm" id="recover">Recover last deletion</button>');
  const find=$('#findnote',el);
  find.oninput=()=>list();
  $('#recover',el).onclick=()=>{
    const n=store.get('deletedNote',null);if(!n)return E.toast('No deleted note');
    const copy={id:E.uid(),t:n.t,u:Date.now()};
    if(!store.set('notes',[copy,...notes]))return E.toast('Storage full');
    notes.unshift(copy);store.del('deletedNote');find.value='';open(copy.id);
  };
  const list = () => { $('#nl', el).innerHTML = notes.filter(n=>n.t.toLowerCase().includes(find.value.toLowerCase())).map(n => `<button class="li${n.id === cur ? ' sel' : ''}" data-id="${n.id}"><i class="ti ti-note ic"></i><span class="tx"><b>${esc((n.t.split('\n')[0] || 'Empty note').slice(0, 50))}</b><small>${new Date(n.u).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</small></span></button>`).join(''); };
  const open = id => { cur = id; const n = notes.find(x => x.id === id); $('#nt', el).value = n.t; list(); };
  $('#nt',el).oninput=()=>{
    const n=notes.find(x=>x.id===cur);
    n.t=$('#nt',el).value;n.u=Date.now();
    $('#ns',el).textContent=store.set('notes',notes)?'Saved':'Storage full — export text';
    list();
  };
  $('#nl', el).onclick = e => { const b = e.target.closest('[data-id]'); if (b) open(b.dataset.id); };
  $('#nn', el).onclick = () => { const n = { id: E.uid(), t: '', u: Date.now() }; notes.unshift(n); store.set('notes', notes); open(n.id); $('#nt', el).focus(); };
  $('#nd', el).onclick = async () => { if (!(await E.confirm('Delete note?', 'Only the last deleted note can be recovered.', 'Delete'))) return; if(!store.set('deletedNote',notes.find(n=>n.id===cur)))return E.toast('No space for recovery');notes = notes.filter(n => n.id !== cur); if (!notes.length) notes = [{ id: E.uid(), t: '', u: Date.now() }]; store.set('notes', notes); open(notes[0].id); };
  $('#nsv', el).onclick = () => E.save(new Blob([$('#nt', el).value], { type: 'text/plain' }), 'note-' + E.today() + '.txt');
  $('#nai', el).onclick = async () => { const t = $('#nt', el).value.trim(); if (!t) return; const b = $('#nai', el); b.disabled = true; b.innerHTML = '<span class="dots"><i></i><i></i><i></i></span>'; try { const r = await E.ai.ask('Tidy these rough notes into a clean, structured note. Keep every fact, name, number and date. Use short headings and bullets. Output only the note.\n\n' + t, { tier: 'quick' }); $('#nt', el).value = r.text; save(); } catch (e) { E.toast(e.message, 3500); } finally { b.disabled = false; b.innerHTML = '<i class="ti ti-sparkles"></i>Tidy with Claude'; } };
  open(cur);
}, 'notepad memo write');
})();
