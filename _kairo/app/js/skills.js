/* Kairo skills: 110 skills from the bundle, browsable and runnable */
(() => {
const { $, $$, esc, store } = E;
const CI = { Finance: 'ti-report-money', 'Retro gaming': 'ti-device-gamepad', Security: 'ti-shield-lock', PS5: 'ti-brand-playstation', Shipping: 'ti-ship', Python: 'ti-brand-python', Productivity: 'ti-checklist', Funny: 'ti-mood-happy', Discord: 'ti-brand-discord', Creative: 'ti-palette', Learning: 'ti-school', Dumb: 'ti-mood-silly', Crypto: 'ti-currency-bitcoin', Meta: 'ti-sparkles' };
E.skillIcon = c => CI[c] || 'ti-sparkles';
E.skills = [];
fetch('data/skills.json').then(r => r.json()).then(list => {
  E.skills = list;
  list.forEach(s => E.addIndex({ id: 'skill-' + s.id, t: s.t, d: s.d, i: E.skillIcon(s.c), k: s.c + ' ' + s.u.join(' ') + ' skill', kind: 'Skill', href: '#skill-' + s.id }));
  if (E.cur && ['home', 'skills', 'skill', 'chat'].includes(E.cur.name)) dispatchEvent(new HashChangeEvent('hashchange'));
}).catch(() => E.toast('Could not load skills'));

E.pickSkill = cb => {
  const sh = E.sheet('Use a skill', `<input class="inp" id="pq" placeholder="Search ${E.skills.length} skills" style="margin-bottom:8px"><div class="list" id="pl"></div>`);
  const draw = () => { const q = $('#pq', sh.el).value.toLowerCase(); $('#pl', sh.el).innerHTML = E.skills.filter(s => !q || (s.t + s.d + s.c + s.u.join(' ')).toLowerCase().includes(q)).slice(0, 60).map(s => `<button class="li" data-id="${esc(s.id)}"><i class="ti ${E.skillIcon(s.c)} ic"></i><span class="tx"><b>${esc(s.t)}</b><small>${esc(s.d)}</small></span><span class="kind">${esc(s.c)}</span></button>`).join(''); };
  $('#pq', sh.el).oninput = draw; draw(); setTimeout(() => $('#pq', sh.el).focus(), 50);
  $('#pl', sh.el).onclick = e => { const b = e.target.closest('[data-id]'); if (b) { sh.close(); cb(E.skills.find(s => s.id === b.dataset.id)); } };
};

E.views.skills = v => {
  E.top({ title: 'Skills' });
  const cats = [...new Set(E.skills.map(s => s.c))].sort((a, b) => E.skills.filter(s => s.c === b).length - E.skills.filter(s => s.c === a).length);
  let cat = store.get('skcat', 'All'); if (cat !== 'All' && !cats.includes(cat)) cat = 'All';
  v.innerHTML = `<h2 class="h2">Skills</h2><p class="sub">${E.skills.length} task skills. Pick one, give it your input, and the AI runs it step by step.</p>
  <div class="homesearch" style="margin-top:0"><i class="ti ti-search"></i><input id="sq" placeholder="Search skills — “regex”, “PS5”, “firewall”" aria-label="Search skills"></div>
  <div class="chips" id="sc">${['All', ...cats].map(c => `<button class="chip" aria-pressed="${c === cat}" data-c="${esc(c)}">${esc(c)} <span style="opacity:.6">${c === 'All' ? E.skills.length : E.skills.filter(s => s.c === c).length}</span></button>`).join('')}</div>
  <div class="tiles" id="st" style="margin-top:14px"></div>`;
  const draw = () => {
    const q = $('#sq').value.trim().toLowerCase();
    const l = E.skills.filter(s => (cat === 'All' || s.c === cat) && (!q || (s.t + ' ' + s.d + ' ' + s.c + ' ' + s.u.join(' ')).toLowerCase().includes(q)));
    $('#st').innerHTML = l.map(s => `<a class="tile" href="#skill-${esc(s.id)}"><span class="row" style="justify-content:space-between;width:100%"><i class="ti ${E.skillIcon(s.c)} ic"></i><span class="tag">${esc(s.c)}</span></span><span><b>${esc(s.t)}</b><small>${esc(s.d)}</small></span></a>`).join('') || '<p class="mut">No skill matches. Try Claude chat instead.</p>';
    E.reveal($('#st'));
  };
  $('#sq').oninput = E.debounce(draw, 80);
  $('#sc').onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; cat = b.dataset.c; store.set('skcat', cat); $$('#sc .chip').forEach(c => c.setAttribute('aria-pressed', c === b)); draw(); };
  draw();
};

E.views.skill = (v, id) => {
  const s = E.skills.find(x => x.id === id);
  if (!s) { E.top({ title: 'Skill', back: 'skills' }); v.innerHTML = E.skills.length ? '<p class="mut">Skill not found.</p>' : '<p class="mut">Loading…</p>'; return; }
  const href = '#skill-' + id;
  E.top({ title: s.t, back: 'skills', actions: [E.pinAction(href, s.t, E.skillIcon(s.c), 'Skill')] });
  E.recent(href, s.t, E.skillIcon(s.c), 'Skill');
  const runs = store.get('runs.' + id, []);
  let web = s.w, atts = [], ctl = null, stopMic = null, lastOut = runs[0] ? runs[0].out : '', lastIn = '';
  v.innerHTML = `<div class="split">
  <section class="stick stack">
    <div class="skhead"><div class="row"><span class="badge"><i class="ti ${E.skillIcon(s.c)}"></i>${esc(s.c)}</span>${s.w ? '<span class="badge acc"><i class="ti ti-world-search"></i>Uses live data</span>' : ''}</div>
    <h2 class="h2" style="margin:0">${esc(s.t)}</h2><p class="mut" style="margin:0">${esc(s.d)}</p></div>
    ${s.u.length ? `<div class="chips">${s.u.map(u => `<button class="chip" data-u="${esc(u)}">${esc(u)}</button>`).join('')}</div>` : ''}
    <details class="card" ${E.env.touch ? '' : 'open'}><summary style="cursor:pointer;font-weight:600">How it works</summary>
      <ol class="steps" style="margin-top:12px">${s.s.map(x => `<li><span>${esc(x)}</span></li>`).join('')}</ol>
      ${s.o ? `<p class="small" style="margin:12px 0 0"><b>Output:</b> <span class="mut">${esc(s.o)}</span></p>` : ''}
      <ul class="small mut" style="margin:10px 0 0;padding-left:18px">${s.r.map(r => `<li>${esc(r)}</li>`).join('')}</ul>
    </details>
  </section>
  <section class="stack">
    <div class="field"><label class="lb" for="si">Your input</label><textarea class="inp" id="si" rows="6" placeholder="Paste data, describe the situation, or attach a file (Excel, CSV, PDF, image, text)."></textarea></div>
    <div class="pills" id="sp" style="padding:0"></div>
    <div class="row">
      <button class="btn sm" id="sa"><i class="ti ti-paperclip"></i>Attach</button>
      <button class="btn sm mic" id="sm"><i class="ti ti-microphone"></i>Talk</button>
      <button class="btn sm" id="sw" aria-pressed="${web}"><i class="ti ti-world-search"></i><span>Web ${web ? 'on' : 'off'}</span></button>
      <span style="flex:1"></span>
      <button class="btn pri" id="sr"><i class="ti ti-player-play"></i>Run skill</button>
    </div>
    <div id="so"></div>
    ${runs.length ? `<details class="card"><summary style="cursor:pointer;font-weight:600">Earlier runs (${runs.length})</summary><div class="list" id="hist" style="margin-top:8px">${runs.map((r, i) => `<button class="li" data-h="${i}"><i class="ti ti-history ic"></i><span class="tx"><b>${esc(r.in.slice(0, 70) || '(attachment)')}</b><small>${esc(new Date(r.t).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }))}</small></span></button>`).join('')}</div></details>` : ''}
  </section></div>`;
  const si = $('#si'), so = $('#so'), sr = $('#sr'), swb = $('#sw'), sm = $('#sm');
  const pills = () => { $('#sp').innerHTML = atts.map((a, i) => `<span class="pill"><i class="ti ti-file"></i>${esc(a.name)}<button data-ra="${i}" aria-label="Remove"><i class="ti ti-x"></i></button></span>`).join(''); };
  $('#sp').onclick = e => { const r = e.target.closest('[data-ra]'); if (r) { atts.splice(+r.dataset.ra, 1); pills(); } };
  $$('[data-u]').forEach(b => b.onclick = () => { si.value = (si.value ? si.value + '\n' : '') + b.dataset.u; si.focus(); });
  $('#sa').onclick = async () => { for (const f of await E.pickFiles({})) { try { atts.push(await E.ai.readAttachment(f)); } catch (e) { E.toast('Could not read ' + f.name); } } pills(); };
  swb.onclick = () => { web = !web; swb.setAttribute('aria-pressed', web); swb.classList.toggle('acc', web); $('span', swb).textContent = 'Web ' + (web ? 'on' : 'off'); if (web && !E.ai.canSearch()) E.toast('Live web search runs in the installed app'); };
  swb.classList.toggle('acc', web);
  sm.onclick = async () => {
    if (stopMic) { await stopMic(); stopMic = null; sm.classList.remove('rec'); return; }
    let base = si.value ? si.value.replace(/\s*$/, ' ') : '';
    try { stopMic = await E.ai.listen({ onPartial: t => { si.value = base + t; }, onFinal: t => { base += t.trim() + ' '; si.value = base; }, onState: st => { sm.classList.toggle('rec', st === 'listening'); if (st !== 'listening') stopMic = null; } }); sm.classList.add('rec'); }
    catch (e) { E.toast(e.message, 3500); si.focus(); }
  };
  const showOut = (text, done) => {
    so.innerHTML = `<div class="out"><div class="md" id="om"></div>${done ? `<div class="row" style="margin-top:14px"><button class="btn sm" data-a="cp"><i class="ti ti-copy"></i>Copy</button><button class="btn sm" data-a="dl"><i class="ti ti-download"></i>Save</button><button class="btn sm" data-a="sp"><i class="ti ti-volume"></i>Read</button><button class="btn sm acc" data-a="ch"><i class="ti ti-message-circle-2"></i>Continue in chat</button></div>` : ''}</div>`;
    E.mdInto($('#om'), text);
  };
  so.onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
    if (a === 'cp') E.copy(lastOut);
    if (a === 'dl') E.save(new Blob([lastOut], { type: 'text/markdown' }), s.id + '-' + E.today() + '.md');
    if (a === 'sp') E.ai.speak(lastOut);
    if (a === 'ch') { const cid = E.uid(); const l = store.get('convs', []); l.unshift({ id: cid, title: s.t, skill: s.id, web, u: Date.now(), msgs: [{ role: 'user', content: lastIn || '(see attachments)' }, { role: 'assistant', content: lastOut }] }); store.set('convs', l.slice(0, 60)); location.hash = 'chat-' + cid; } };
  const hist = $('#hist'); if (hist) hist.onclick = e => { const b = e.target.closest('[data-h]'); if (!b) return; const r = runs[+b.dataset.h]; si.value = r.in; lastOut = r.out; lastIn = r.in; showOut(r.out, true); so.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  sr.onclick = async () => {
    if (ctl) { ctl.abort(); return; }
    if (stopMic) { await stopMic(); stopMic = null; sm.classList.remove('rec'); }
    const input = si.value.trim();
    if (!input && !atts.length) { si.focus(); E.toast('Add your input or attach a file first'); return; }
    ctl = new AbortController(); sr.innerHTML = '<i class="ti ti-player-stop"></i>Stop';
    so.innerHTML = `<div class="out"><div class="think"><span class="dots"><i></i><i></i><i></i></span>Running ${esc(s.t)}…</div></div>`;
    so.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    let raf = 0, latest = '';
    if (E.searchWin && web) { /* window appears on first search */ }
    try {
      const r = await E.ai.run({ system: E.skillSystem(s), messages: [{ role: 'user', content: input || 'Run the skill on the attached file(s).' }], atts, web, signal: ctl.signal, tier: 'default',
        onText: t => { latest = t; if (!raf) raf = requestAnimationFrame(() => { raf = 0; showOut(latest, false); }); },
        onSearch: web ? ev => { const w = E.searchWin(); if (ev.type === 'typing' || ev.type === 'query') w.typing(ev.id, ev.q); else if (ev.type === 'results') w.results(ev.items); else if (ev.type === 'note') w.note(ev.text); else if (ev.type === 'error') w.error(ev.text); } : null });
      let out = r.text; if (r.sources && r.sources.length) out += '\n\n**Sources**\n' + r.sources.slice(0, 10).map(x => `- [${(x.title || x.url).replace(/[\[\]]/g, '')}](${x.url})`).join('\n');
      lastOut = out; lastIn = input; showOut(out, true);
      const l = [{ in: input, out, t: Date.now() }, ...store.get('runs.' + id, [])].slice(0, 6); store.set('runs.' + id, l);
    } catch (e) {
      const keep = e.partial || latest;
      so.innerHTML = `<div class="out">${keep ? '<div class="md" id="om"></div>' : ''}<p class="err">${esc(e.code === 'cancelled' ? 'Stopped.' : e.message)}</p>${e.code === 'no_key' ? '<a class="btn sm" href="#settings"><i class="ti ti-key"></i>Open Settings</a>' : ''}</div>`;
      if (keep) E.mdInto($('#om'), keep);
    } finally { ctl = null; sr.innerHTML = '<i class="ti ti-player-play"></i>Run skill'; }
  };
  if (lastOut) { lastIn = runs[0].in; }
  return () => { if (ctl) ctl.abort(); if (stopMic) stopMic(); const w = document.querySelector('.sw'); w && w.remove(); };
};
})();
