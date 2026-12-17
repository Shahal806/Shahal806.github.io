/* Kairo core: store, UI kit, registry, search, router, home, settings */
(() => {
const E = window.E = { items: [], index: [], views: {}, cur: null };
const $ = E.$ = (s, r = document) => r.querySelector(s);
const $$ = E.$$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = E.esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
E.env = {
  inArtifact: !!(window.claude && typeof window.claude.use === 'function'),
  standalone: matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
  ios: /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
  touch: matchMedia('(pointer: coarse)').matches,
  reduced: matchMedia('(prefers-reduced-motion: reduce)').matches
};

/* ---------- storage ---------- */
const transient=k=>k==='apikey'||k.startsWith('prov_');
const storageFor=k=>transient(k)?sessionStorage:localStorage;
E.store = {
  get(k, d) { try { const v = storageFor(k).getItem('echo.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { storageFor(k).setItem('echo.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem('echo.' + k); sessionStorage.removeItem('echo.'+k); } catch (e) {} },
  keys() { try { return [...Object.keys(localStorage),...Object.keys(sessionStorage)].filter(k => k.startsWith('echo.')).map(k => k.slice(5)); } catch (e) { return []; } }
};

/* ---------- helpers ---------- */
E.uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
E.rand = n => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
E.shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = E.rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
E.n = (v, d = 2) => (isFinite(v) ? Number(v).toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d }) : '—');
E.bytes = b => b < 1024 ? b + ' B' : b < 1048576 ? (b / 1024).toFixed(1) + ' KB' : (b / 1048576).toFixed(2) + ' MB';
E.debounce = (f, ms = 150) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms); }; };
E.sleep = ms => new Promise(r => setTimeout(r, ms));
E.today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

let tt;
E.toast = (msg, ms = 2200) => { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), ms); };

E.sheet = (title, body, opts = {}) => {
  const s = document.createElement('div'); s.className = 'scrim';
  s.innerHTML = `<div class="sheet" role="dialog" aria-label="${esc(title)}"><div class="sheethead"><h3>${esc(title)}</h3><button class="ib" data-x aria-label="Close"><i class="ti ti-x"></i></button></div><div class="sb"></div></div>`;
  const sb = $('.sb', s); if (typeof body === 'string') sb.innerHTML = body; else if (body) sb.append(body);
  const close = () => { s.remove(); document.removeEventListener('keydown', k); opts.onClose && opts.onClose(); };
  const k = e => { if (e.key === 'Escape') close(); };
  s.addEventListener('click', e => { if (e.target === s || e.target.closest('[data-x]')) close(); });
  document.addEventListener('keydown', k);
  $('#layer').append(s);
  return { el: sb, close };
};

E.confirm = (title, text, okLabel = 'Confirm') => new Promise(res => {
  const sh = E.sheet(title, `<p class="mut" style="margin-top:0">${esc(text)}</p><div class="row" style="justify-content:flex-end"><button class="btn" data-no>Cancel</button><button class="btn pri" data-ok>${esc(okLabel)}</button></div>`, { onClose: () => res(false) });
  $('[data-no]', sh.el).onclick = () => { sh.close(); };
  $('[data-ok]', sh.el).onclick = () => { res(true); sh.close(); };
});

E.pickFiles = ({ accept = '*/*', multiple = true } = {}) => new Promise(res => {
  const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.multiple = multiple;
  i.style.display = 'none'; document.body.append(i);
  i.onchange = () => { res([...i.files]); i.remove(); };
  i.click();
});

E.dropzone = (el, { accept = '*/*', multiple = true, label = 'Choose files', hint = 'or drop them here' } = {}, onFiles) => {
  el.classList.add('drop'); el.tabIndex = 0; el.setAttribute('role', 'button');
  el.innerHTML = `<i class="ti ti-upload"></i><b>${esc(label)}</b><span class="mut small">${esc(hint)}</span>`;
  const go = async () => { const f = await E.pickFiles({ accept, multiple }); if (f.length) onFiles(f); };
  el.onclick = go; el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
  el.ondragover = e => { e.preventDefault(); el.classList.add('over'); };
  el.ondragleave = () => el.classList.remove('over');
  el.ondrop = e => { e.preventDefault(); el.classList.remove('over'); const f = [...e.dataTransfer.files]; if (f.length) onFiles(multiple ? f : f.slice(0, 1)); };
};

let dl;
E.save = async (blob, filename) => {
  if (!(blob instanceof Blob)) blob = new Blob([blob], { type: 'text/plain' });
  if (E.env.inArtifact) {
    try { dl = dl === undefined ? await window.claude.use('downloads') : dl; } catch (e) { dl = null; }
    if (dl) { try { await dl.save({ filename, data: blob }); E.toast('Saved ' + filename); return true; } catch (e) { if (e && e.code === 'cancelled') return false; } }
  }
  if (E.env.ios && navigator.canShare) {
    try { const f = new File([blob], filename, { type: blob.type || 'application/octet-stream' }); if (navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return true; } } catch (e) { if (e.name === 'AbortError') return false; }
  }
  const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 30000); E.toast('Downloading ' + filename); return true;
};

E.copy = async text => { try { await navigator.clipboard.writeText(text); E.toast('Copied'); return true; } catch (e) {
  const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.append(t); t.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch (x) {} t.remove(); E.toast(ok ? 'Copied' : 'Copy blocked here — select the text instead'); return ok; } };

const scripts = {};
E.loadScript = src => scripts[src] || (scripts[src] = new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => { delete scripts[src]; rej(new Error('Could not load ' + src)); }; document.head.append(s); }));

if (window.marked) marked.setOptions({ gfm: true, breaks: true });
E.md = text => { const html = window.marked ? marked.parse(String(text || '')) : esc(text).replace(/\n/g, '<br>'); return window.DOMPurify ? DOMPurify.sanitize(html, { ADD_ATTR: ['target'] }) : esc(text); };
E.mdInto = (el, text) => {
  el.innerHTML = E.md(text);
  $$('a', el).forEach(a => { if (!/^https:\/\//.test(a.getAttribute('href') || '')) a.removeAttribute('href'); else { a.target = '_blank'; a.rel = 'noopener'; } });
  $$('pre', el).forEach(p => { const b = document.createElement('button'); b.className = 'cpy'; b.textContent = 'Copy'; b.onclick = () => E.copy(p.innerText.replace(/Copy$/, '').trim()); p.append(b); });
};

let ac;
E.sfx = (type = 'tap') => {
  if (!E.store.get('sound', true)) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    const P = { tap: [520, .05, 'sine'], good: [880, .12, 'triangle'], bad: [180, .2, 'sawtooth'], win: [660, .35, 'triangle'], hit: [330, .06, 'square'], tone1: [330, .3, 'sine'], tone2: [440, .3, 'sine'], tone3: [554, .3, 'sine'], tone4: [659, .3, 'sine'] }[type] || [440, .1, 'sine'];
    o.type = P[2]; o.frequency.value = P[0]; g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + P[1]);
    if (type === 'win') o.frequency.linearRampToValueAtTime(1320, t + P[1]);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + P[1] + .02);
  } catch (e) {}
};
E.vibe = (ms = 12) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

/* ---------- registry ---------- */
E.SECTIONS = [
  { id: 'home', t: 'Desk', i: 'ti-home-2', tab: true },
  { id: 'chat', t: 'AI chat', i: 'ti-message-circle-2', tab: true },
  { id: 'skills', t: 'Skills', i: 'ti-sparkles', tab: true },
  { id: 'tools', t: 'Tools', i: 'ti-tool', tab: true },
  { id: 'games', t: 'Games', i: 'ti-device-gamepad-2', tab: true }
];
E.reg = item => { item.kind = item.s === 'games' ? 'Game' : item.g === 'PDF' ? 'PDF' : 'Tool'; E.items.push(item); E.index.push({ id: 't-' + item.id, t: item.t, d: item.d, i: item.i, k: (item.k || '') + ' ' + (item.g || ''), kind: item.kind, href: '#t-' + item.id }); };
E.addIndex = e => E.index.push(e);
E.item = id => E.items.find(x => x.id === id);

E.search = (q, limit = 40) => {
  q = q.trim().toLowerCase(); if (!q) return [];
  const toks = q.split(/\s+/);
  const out = [];
  for (const e of E.index) {
    const t = e.t.toLowerCase(), hay = (t + ' ' + (e.d || '') + ' ' + (e.k || '') + ' ' + e.kind).toLowerCase();
    if (!toks.every(w => hay.includes(w))) continue;
    let s = 0; if (t === q) s += 100; if (t.startsWith(q)) s += 50; if (t.includes(q)) s += 25; toks.forEach(w => { if (t.includes(w)) s += 8; });
    out.push([s, e]);
  }
  return out.sort((a, b) => b[0] - a[0]).slice(0, limit).map(x => x[1]);
};

E.recent = (href, t, i, kind) => { let r = E.store.get('recents', []).filter(x => x.href !== href); r.unshift({ href, t, i, kind }); E.store.set('recents', r.slice(0, 10)); };
E.pins = () => E.store.get('pins', []);
E.togglePin = (href, t, i, kind) => { let p = E.pins(); const on = p.some(x => x.href === href); p = on ? p.filter(x => x.href !== href) : [{ href, t, i, kind }, ...p]; E.store.set('pins', p.slice(0, 24)); E.toast(on ? 'Unpinned' : 'Pinned to Home'); return !on; };
E.isPinned = href => E.pins().some(x => x.href === href);

/* ---------- top bar ---------- */
E.top = ({ title = 'Kairo', back = null, actions = [] } = {}) => {
  $('#title').textContent = title; document.title = title === 'Kairo' ? 'Kairo' : title + ' · Kairo';
  const b = $('#backbtn'); b.hidden = !back; b.onclick = () => { if (history.length > 1 && E._nav > 0) history.back(); else location.hash = back; };
  const ta = $('#topacts'); ta.innerHTML = '';
  actions.forEach(a => { const x = document.createElement('button'); x.className = 'ib' + (a.on ? ' on' : ''); x.setAttribute('aria-label', a.label); x.title = a.label; x.innerHTML = `<i class="ti ${a.icon}"></i>`; x.onclick = () => a.run(x); ta.append(x); });
};
E.pinAction = (href, t, i, kind) => ({ icon: E.isPinned(href) ? 'ti-pinned' : 'ti-pin', label: 'Pin to Home', on: E.isPinned(href), run: b => { const on = E.togglePin(href, t, i, kind); b.classList.toggle('on', on); b.innerHTML = `<i class="ti ${on ? 'ti-pinned' : 'ti-pin'}"></i>`; } });

E.reveal = root => { if (E.env.reduced) return; $$(':scope > *', root).slice(0, 40).forEach((c, i) => { c.classList.add('rv'); c.style.animationDelay = (i * 22) + 'ms'; }); };

/* ---------- router ---------- */
E._nav = 0;
const route = () => {
  if (E.cur && E.cur.cleanup) { try { E.cur.cleanup(); } catch (e) {} }
  E.cur = null;
  $('#layer').innerHTML = '';
  const h = decodeURIComponent(location.hash.slice(1)) || 'home';
  const v = $('#view'); v.innerHTML = ''; v.className = ''; document.body.classList.remove('immersive');
  let name = h, arg = '';
  for (const p of ['skill-', 't-', 'chat-']) if (h.startsWith(p)) { name = p.slice(0, -1); arg = h.slice(p.length); }
  const fn = E.views[name] || E.views.home;
  const navId = name === 'skill' ? 'skills' : name === 't' ? ((E.item(arg) || {}).s === 'games' ? 'games' : (E.item(arg) || {}).g === 'PDF' ? 'pdf' : 'tools') : name;
  $$('[data-nav]').forEach(a => a.toggleAttribute('aria-current', false));
  $$(`[data-nav="${navId}"]`).forEach(a => a.setAttribute('aria-current', 'page'));
  E.cur = { name, arg, cleanup: null };
  const r = fn(v, arg);
  if (typeof r === 'function') E.cur.cleanup = r;
  window.scrollTo(0, 0);
};
E.go = h => { if (location.hash === '#' + h) route(); else location.hash = h; };
addEventListener('hashchange', () => { E._nav++; route(); });

/* ---------- palette ---------- */
const pal = { sel: 0, rows: [] };
E.openPalette = (q = '') => {
  const p = $('#pal'); p.hidden = false; const i = $('#palq'); i.value = q; renderPal(); setTimeout(() => i.focus(), 20);
};
const closePal = () => { $('#pal').hidden = true; };
const quickActions = q => [
  { t: q ? `Ask ${E.ai.name()}: “${q}”` : 'New chat with ' + E.ai.name(), i: 'ti-message-circle-2', kind: 'AI', run: () => E.chatStart && E.chatStart(q, false) },
  { t: q ? `Search the web: “${q}”` : 'Live web search', i: 'ti-world-search', kind: 'AI', run: () => E.chatStart && E.chatStart(q, true) }
];
const renderPal = () => {
  const q = $('#palq').value.trim(); const res = $('#palres');
  let rows = [];
  if (!q) {
    const rec = E.store.get('recents', []).slice(0, 6).map(r => ({ ...r, grp: 'Recent' }));
    rows = [...quickActions('').map(r => ({ ...r, grp: 'Actions' })), ...rec,
      ...['Coin flip', 'QR code generator', 'Snake', '2048'].map(t => E.index.find(e => e.t === t)).filter(Boolean).map(r => ({ ...r, grp: 'Suggested' }))];
  } else {
    rows = [...E.search(q, 30).map(r => ({ ...r, grp: 'Results' })), ...quickActions(q).map(r => ({ ...r, grp: 'AI' }))];
  }
  pal.rows = rows; pal.sel = q && rows[0]?.run ? -1 : 0;
  let g = '';
  res.innerHTML = rows.map((r, n) => { const head = r.grp !== g ? `<div class="palgrp">${esc(g = r.grp)}</div>` : ''; return head + `<button class="li${n === pal.sel ? ' sel' : ''}" data-n="${n}"><i class="ti ${esc(r.i || 'ti-point')} ic"></i><span class="tx"><b>${esc(r.t)}</b>${r.d ? `<small>${esc(r.d)}</small>` : ''}</span><span class="kind">${esc(r.kind || '')}</span></button>`; }).join('') || '<p class="mut" style="padding:12px">Nothing yet.</p>';
};
const runRow = r => { closePal(); if (!r) return; if (r.run) r.run(); else if (r.href) location.hash = r.href.slice(1); };
const palKeys = e => {
  if (e.key === 'Escape') { closePal(); return; }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); pal.sel = Math.max(0, Math.min(pal.rows.length - 1, pal.sel + (e.key === 'ArrowDown' ? 1 : -1))); $$('#palres .li').forEach((b, n) => b.classList.toggle('sel', n === pal.sel)); const s = $('#palres .li.sel'); s && s.scrollIntoView({ block: 'nearest' }); }
  if (e.key === 'Enter') { e.preventDefault(); runRow(pal.rows[pal.sel]); }
};

/* ---------- home ---------- */
const greet = () => { const h = new Date().getHours(); return h < 5 ? 'Late night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
E.views.home = v => {
  E.top({ title: 'Desk' });

  const counts = { skills: (E.skills || []).length, pdf: E.items.filter(x => x.g === 'PDF').length, tools: E.items.filter(x => x.s === 'tools' && x.g !== 'PDF').length, games: E.items.filter(x => x.s === 'games').length };

  const pins = E.pins(), rec = E.store.get('recents', []);
  const li = r => `<a class="li" href="${esc(r.href)}"><i class="ti ${esc(r.i)} ic"></i><span class="tx"><b>${esc(r.t)}</b><small>${esc(r.kind || '')}</small></span></a>`;
  v.innerHTML = `
  <form class="homesearch" id="hs"><i class="ti ti-search"></i><input id="hq" placeholder="Find tools, skills and games" autocomplete="off" aria-label="Find tools, skills and games"><button class="ib" type="button" id="hmic" aria-label="Talk to Claude"><i class="ti ti-microphone"></i></button></form>
  <div id="hres" class="list"></div>
  ${pins.length ? `<div class="sec"><h3>Pinned</h3></div><div class="list">${pins.map(li).join('')}</div>` : ''}
  <div class="spread"><section id="secs"><h2>Workbench</h2>
  ${['notes','timer','units','diff','qr','hash'].map(id=>E.item(id)).filter(Boolean).map(r=>`<a class="entry" href="#t-${r.id}"><i class="ti ${r.i}"></i><span><strong>${esc(r.t)}</strong><small>${esc(r.d)}</small></span><i class="ti ti-arrow-up-right"></i></a>`).join('')}
  </section>
  <section class="jot"><label for="jot">Scratchpad</label><small id="saved" role="status"></small><textarea id="jot" rows="8" spellcheck="true" placeholder="Write here…"></textarea><button id="fileNote" class="btn sm">Save a copy to Notes</button></section></div>
  ${rec.length ? `<div class="sec"><h3>Recent</h3><button id="clr">Clear</button></div><div class="list" id="rec">${rec.slice(0, 6).map(li).join('')}</div>` : ''}
`;
  const hq = $('#hq'), hres = $('#hres');
  const show = () => {
    const q = hq.value.trim(); if (!q) { hres.innerHTML = ''; return; }
    const r = E.search(q, 8);
    hres.innerHTML = r.map(e => `<a class="li" href="${esc(e.href)}"><i class="ti ${esc(e.i)} ic"></i><span class="tx"><b>${esc(e.t)}</b><small>${esc(e.d || '')}</small></span><span class="kind">${esc(e.kind)}</span></a>`).join('') +
      `<button class="li" data-ask><i class="ti ti-message-circle-2 ic"></i><span class="tx"><b>Ask ${esc(E.ai.name())}</b><small>${esc(q)}</small></span><span class="kind">AI</span></button><button class="li" data-web><i class="ti ti-world-search ic"></i><span class="tx"><b>Search the web live</b><small>${esc(q)}</small></span></button>`;
  };

  hres.onclick = e => { if (e.target.closest('[data-ask]')) E.chatStart(hq.value.trim(), false); if (e.target.closest('[data-web]')) E.chatStart(hq.value.trim(), true); };
  let selected=0;
  function highlight(){
    Array.from(hres.querySelectorAll('a')).forEach((row,i)=>row.classList.toggle('sel',i===selected));
  }
  hq.oninput=()=>{selected=0;show();highlight()};
  hq.onkeydown=e=>{
    if(e.key==='Escape'){ hq.value='';show();return }
    const n=hres.querySelectorAll('a').length;
    if(!n || !['ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();selected=(selected+(e.key==='ArrowUp'?-1:1)+n)%n;highlight();
    hres.querySelector('.sel')?.scrollIntoView({block:'nearest'});
  };
  $('#hs').onsubmit=e=>{e.preventDefault();hres.querySelector('a.sel')?.click()};
  $('#hmic').onclick = () => E.chatStart('', false, { voice: true });
  const clr = $('#clr'); if (clr) clr.onclick = () => { E.store.set('recents', []); E.views.home(v); };
  const note = $('#jot');
  $('#fileNote').onclick=()=>{
    if(!note.value.trim())return;
    const notes=E.store.get('notes',[]);
    notes.unshift({id:E.uid(),t:note.value,u:Date.now()});
    if(E.store.set('notes',notes)) location.hash='t-notes'; else E.toast('Storage full');
  };
  note.value = E.store.get('jot','');
  note.oninput = () => $('#saved').textContent = E.store.set('jot',note.value) ? 'Saved locally' : 'Storage full — copy your text';
};
/* ---------- section lists (tools, pdf, games) ---------- */
const sectionView = (sec, title, sub, groupLock) => (v, arg) => {
  E.top({ title });
  const all = E.items.filter(x => groupLock ? x.g === groupLock : x.s === sec && (sec !== 'tools' || x.g !== 'PDF'));
  const groups = [...new Set(all.map(x => x.g))];
  let g = E.store.get('grp.' + title, 'All'); if (!groups.includes(g)) g = 'All';
  v.innerHTML = `<h2 class="h2">${esc(title)}</h2><p class="sub">${esc(sub)}</p>
  <div class="homesearch" style="margin-top:0"><i class="ti ti-search"></i><input id="sq" placeholder="Search ${esc(title.toLowerCase())}" aria-label="Search ${esc(title)}"></div>
  ${groups.length > 1 ? `<div class="chips" id="gc">${['All', ...groups].map(x => `<button class="chip" aria-pressed="${x === g}" data-g="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : ''}
  <div class="tiles" id="tl" style="margin-top:14px"></div>`;
  const draw = () => {
    const q = $('#sq').value.trim().toLowerCase();
    const list = all.filter(x => (g === 'All' || x.g === g) && (!q || (x.t + ' ' + x.d + ' ' + (x.k || '')).toLowerCase().includes(q)));
    $('#tl').innerHTML = list.map(x => `<a class="tile" href="#t-${esc(x.id)}"><i class="ti ${esc(x.i)} ic"></i><span><b>${esc(x.t)}</b><small>${esc(x.d)}</small></span></a>`).join('') || '<p class="mut">Nothing matches.</p>';
    E.reveal($('#tl'));
  };
  $('#sq').oninput = E.debounce(draw, 80);
  const gc = $('#gc'); if (gc) gc.onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; g = b.dataset.g; E.store.set('grp.' + title, g); $$('.chip', gc).forEach(c => c.setAttribute('aria-pressed', c === b)); draw(); };
  draw();
};
E.views.tools = sectionView('tools', 'Tools', 'Calculators, converters and utilities. Everything runs on this device.');
E.views.pdf = sectionView('tools', 'PDF', 'Edit PDFs on this device. Files never leave your phone.', 'PDF');
E.views.games = sectionView('games', 'Games', 'Touch-first games. Scores are saved on this device.');

E.views.t = (v, id) => {
  const it = E.item(id);
  if (!it) { E.top({ title: 'Not found', back: 'home' }); v.innerHTML = '<p class="mut">That item does not exist.</p>'; return; }
  const parent = it.s === 'games' ? 'games' : it.g === 'PDF' ? 'pdf' : 'tools';
  const href = '#t-' + id;
  E.top({ title: it.t, back: parent, actions: [E.pinAction(href, it.t, it.i, it.kind)] });
  E.recent(href, it.t, it.i, it.kind);
  if (it.s === 'games') document.body.classList.add('immersive');
  const box = document.createElement('div'); box.className = 'rv'; v.append(box);
  try { return it.run(box) || null; } catch (e) { console.error(e); box.innerHTML = `<p class="err">${esc(e.message)}</p>`; }
};

/* ---------- settings ---------- */
E.views.settings = v => {
  E.top({ title: 'Settings', back: 'home' });
  const th = E.store.get('theme', 'system');
  v.innerHTML = `<h2 class="h2">Settings</h2>
  <div class="stack">
    <div class="card stack" id="aiset"></div>
    <div class="card stack">
      <b>Appearance</b>
      <div class="row" style="justify-content:space-between"><span>Theme</span><div class="seg" id="thm">${['system', 'light', 'dark'].map(t => `<button aria-pressed="${t === th}" data-t="${t}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div></div>
      <div class="row" style="justify-content:space-between"><span>Sound effects</span><label class="switch"><input type="checkbox" id="snd" ${E.store.get('sound', true) ? 'checked' : ''}><span></span></label></div>
      <div class="field"><label class="lb" for="nm">Your name</label><input class="inp" id="nm" value="${esc(E.store.get('name', ''))}"></div>
    </div>
    <div class="card stack" id="instset"></div>
    <div class="card stack">
      <b>Your data</b>
      <p class="mut small" style="margin:0">Chats, skill runs, scores and settings are stored in this browser only.</p>
      <div class="row"><button class="btn sm" id="exp"><i class="ti ti-download"></i>Export notes + scratchpad</button><button class="btn sm" id="imp"><i class="ti ti-upload"></i>Import notes</button><button class="btn sm" id="wipe"><i class="ti ti-trash"></i>Erase everything</button></div>
    </div>
    <p class="mut small">Kairo · ${E.env.inArtifact ? 'running inside Claude' : E.env.standalone ? 'installed app' : 'browser'} · ${(E.skills || []).length} skills · ${E.items.length} tools and games</p>
  </div>`;
  $('#aiset').insertAdjacentHTML('beforebegin','<p class=mut>Provider keys and model connections last for this session. Clear old saved credentials with Erase everything after backing up your data.</p>');
  E.ai && E.ai.settings($('#aiset'));
  const is = $('#instset');
  is.hidden = true;

  $('#thm').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; E.store.set('theme', b.dataset.t); applyTheme(); $$('#thm button').forEach(x => x.setAttribute('aria-pressed', x === b)); };
  $('#snd').onchange = e => E.store.set('sound', e.target.checked);
  $('#nm').onchange = e => E.store.set('name', e.target.value.trim());
  $('#exp').onclick=()=>{
    const data={format:'kairo-notes-1',notes:E.store.get('notes',[]),jot:E.store.get('jot','')};
    E.save(new Blob([JSON.stringify(data)],{type:'application/json'}),'kairo-notes.json');
  };
  $('#imp').onclick=async()=>{
    const [f]=await E.pickFiles({accept:'.json',multiple:false}); if(!f)return;
    try {
      const d=JSON.parse(await f.text());
      if(!Array.isArray(d.notes)||!d.notes.every(n=>typeof n?.t==='string')||typeof (d.jot??'')!=='string')throw Error();
      const copies=d.notes.map(n=>({id:E.uid(),t:n.t,u:Date.now()}));
      if(d.jot)copies.unshift({id:E.uid(),t:d.jot,u:Date.now()});
      if(!copies.length||!await E.confirm('Import notes?',`Add ${copies.length} copies without replacing existing notes?`,'Import'))return;
      E.toast(E.store.set('notes',copies.concat(E.store.get('notes',[])))?'Notes imported':'Storage full. Nothing imported.');
    }catch{E.toast('Invalid notes file')}
  };
  $('#wipe').onclick = async () => { if (await E.confirm('Erase everything?', 'Deletes all chats, skill runs, scores, pins and settings in this browser. This cannot be undone.', 'Erase')) { E.store.keys().forEach(k => E.store.del(k)); E.toast('Erased'); location.hash = 'home'; } };
};

const applyTheme = () => { const t = E.store.get('theme', 'system'); if (t === 'system') { if (!E.env.inArtifact) delete document.documentElement.dataset.theme; } else document.documentElement.dataset.theme = t; };

/* ---------- start ---------- */
E.start = () => {
  applyTheme();
  const nav = $('#navlist'), tabs = $('#tabs');
  nav.innerHTML = E.SECTIONS.map(s => `<a class="navi" href="#${s.id}" data-nav="${s.id}"><i class="ti ${s.i}"></i><span>${s.t}</span></a>`).join('');
  tabs.innerHTML = E.SECTIONS.filter(s => s.tab).map(s => `<a href="#${s.id}" data-nav="${s.id}"><i class="ti ${s.i}"></i><span>${s.t}</span></a>`).join('');
  $('.navi.set').dataset.nav = 'settings';
  $('#searchbtn').onclick = () => E.openPalette();
  $('#palq').oninput = renderPal; $('#palq').onkeydown = palKeys;
  $('#palres').onclick = e => { const b = e.target.closest('[data-n]'); if (b) runRow(pal.rows[+b.dataset.n]); };
  $('#pal').onclick = e => { if (e.target.id === 'pal') closePal(); };
  addEventListener('keydown', e => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); E.openPalette(); }
    else if (e.key === '/' && !typing && $('#pal').hidden) { e.preventDefault(); E.openPalette(); }
  });
  if ('serviceWorker' in navigator && !E.env.inArtifact && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  route();
};
})();
