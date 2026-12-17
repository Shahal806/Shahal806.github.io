/* Kairo chat: conversations, streaming, voice, attachments, skills, live search window */
(() => {
const { $, $$, esc, store } = E;
const convs = () => store.get('convs', []);
const saveConvs = l => { while (!store.set('convs', l) && l.length > 1) l = l.slice(0, -1); };
const getConv = id => convs().find(c => c.id === id);
const putConv = c => { c.u = Date.now(); saveConvs([c, ...convs().filter(x => x.id !== c.id)].slice(0, 60)); };
let pending = null;

E.chatStart = (q = '', web = false, o = {}) => {
  const c = { id: E.uid(), title: q ? q.slice(0, 60) : 'New chat', msgs: [], web: !!web, skill: o.skill || null, u: Date.now() };
  putConv(c); pending = { q, web, voice: !!o.voice, atts: o.atts || [] };
  location.hash = 'chat-' + c.id;
};

/* ---------- live search window ---------- */
let sw = null;
const searchWin = () => {
  if (sw && document.body.contains(sw.el)) return sw;
  const el = document.createElement('div'); el.className = 'sw'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Live web search');
  el.innerHTML = `<div class="swhead"><span class="radar on"></span><b>Searching the web</b><button class="ib" data-min aria-label="Minimise"><i class="ti ti-minus"></i></button><button class="ib" data-x aria-label="Close"><i class="ti ti-x"></i></button></div><div class="swbody" aria-live="polite"></div>`;
  document.body.append(el);
  const body = $('.swbody', el), head = $('.swhead b', el), radar = $('.radar', el);
  const qs = {}; let n = 0, live = null;
  el.onclick = e => { if (e.target.closest('[data-x]')) { el.remove(); sw = null; return; } if (e.target.closest('[data-min]') || e.target.closest('.swhead')) el.classList.toggle('min'); };
  sw = {
    el,
    typing(id, q) { if (!qs[id]) { qs[id] = document.createElement('div'); qs[id].className = 'swq'; body.append(qs[id]); } qs[id].innerHTML = `<i class="ti ti-search"></i><span>Searching <b>${esc(q)}</b><span class="dots"><i></i><i></i><i></i></span></span>`; live = id; body.scrollTop = body.scrollHeight; },
    query(id, q) { this.typing(id, q); },
    results(items) {
      if (live && qs[live]) { const d = $('.dots', qs[live]); d && d.remove(); }
      items.slice(0, 6).forEach((it, i) => { n++; const a = document.createElement('a'); a.className = 'swr'; a.style.animationDelay = (i * 60) + 'ms'; if (/^https:\/\//.test(it.url)) { a.href = it.url; a.target = '_blank'; a.rel = 'noopener'; } let host = ''; try { host = new URL(it.url).hostname.replace(/^www\./, ''); } catch (e) {} a.innerHTML = `${it.age ? `<em>${esc(it.age)}</em>` : ''}<b>${esc(it.title || host)}</b><small>${esc(host)}</small>`; body.append(a); });
      body.scrollTop = body.scrollHeight; head.textContent = `Reading ${n} sources`;
    },
    note(t) { const p = document.createElement('div'); p.className = 'swq'; p.innerHTML = `<i class="ti ti-info-circle"></i><span>${esc(t)}</span>`; body.append(p); radar.classList.remove('on'); head.textContent = 'Web search'; },
    error(t) { const p = document.createElement('div'); p.className = 'swq'; p.innerHTML = `<i class="ti ti-alert-triangle"></i><span>Search failed: ${esc(t)}</span>`; body.append(p); },
    done(count) { radar.classList.remove('on'); head.textContent = count ? `Search complete · ${count} sources — tap to view` : 'Search complete'; setTimeout(() => el.classList.add('min'), 2200); }
  };
  return sw;
};
E.searchWin = searchWin;
const onSearch = ev => {
  const w = searchWin();
  if (ev.type === 'typing') w.typing(ev.id, ev.q);
  else if (ev.type === 'query') w.query(ev.id, ev.q);
  else if (ev.type === 'results') w.results(ev.items);
  else if (ev.type === 'note') w.note(ev.text);
  else if (ev.type === 'error') w.error(ev.text);
};

/* ---------- skill system prompt ---------- */
E.skillSystem = sk => `You are running the skill "${sk.t}" (${sk.c}). Follow it exactly.

${sk.b}

Today is ${new Date().toDateString()}. ${store.get('name', '') ? 'The user is ' + store.get('name', '') + '. ' : ''}User time zone: ${Intl.DateTimeFormat().resolvedOptions().timeZone}. Produce the skill's Output format. Use Markdown tables where the output is tabular. If the user gave no input yet, ask for exactly what the skill needs in one short message.${sk.w ? (E.ai.canSearch() ? ' Use web search to verify any figure or rule that changes over time.' : ' Live web search is unavailable here: clearly mark any figure or rule that changes over time as "verify before use".') : ''}`;

/* ---------- views ---------- */
E.views.chat = (v, id) => {
  if (!id) { const l = convs(); const c = l.find(x => !x.msgs.length) || null; if (c) { location.replace('#chat-' + c.id); return; } E.chatStart(); return; }
  let c = getConv(id);
  if (!c) { location.replace('#chat'); return; }
  document.body.classList.add('immersive'); v.className = 'full';
  const sk = () => c.skill && (E.skills || []).find(s => s.id === c.skill);
  let autoSpeak = store.get('autoSpeak', false);
  const setTop = () => E.top({ title: sk() ? sk().t : (c.msgs.length ? c.title : E.ai.name()), back: 'home', actions: [
    { icon: 'ti-history', label: 'Chats', run: () => history() },
    { icon: autoSpeak ? 'ti-volume' : 'ti-volume-off', label: 'Read replies aloud', on: autoSpeak, run: b => { autoSpeak = !autoSpeak; store.set('autoSpeak', autoSpeak); b.classList.toggle('on', autoSpeak); b.innerHTML = `<i class="ti ${autoSpeak ? 'ti-volume' : 'ti-volume-off'}"></i>`; if (!autoSpeak) E.ai.stopSpeak(); E.toast(autoSpeak ? 'Replies will be read aloud' : 'Read-aloud off'); } },
    { icon: 'ti-edit', label: 'New chat', run: () => E.chatStart() }
  ] });
  setTop();
  v.innerHTML = `<div class="chat"><div class="msgs" id="msgs"></div>
  <div class="composer"><div class="cbox"><div class="pills" id="pills"></div>
  <textarea id="ta" rows="1" placeholder="Message ${E.ai.name()}" aria-label="Message ${E.ai.name()}"></textarea>
  <div class="cbar">
    <button class="ib" id="att" aria-label="Attach files" title="Attach files"><i class="ti ti-paperclip"></i></button>
    <button class="ib" id="skb" aria-label="Use a skill" title="Use a skill"><i class="ti ti-sparkles"></i></button>
    <button class="ib" id="web" aria-label="Live web search" title="Live web search"><i class="ti ti-world-search"></i></button>
    <span class="sp"></span>
    <button class="ib mic" id="mic" aria-label="Voice input" title="Voice input"><i class="ti ti-microphone"></i></button>
    <button class="send" id="send" aria-label="Send"><i class="ti ti-arrow-up"></i></button>
  </div></div></div></div>`;
  const msgs = $('#msgs'), ta = $('#ta'), send = $('#send'), webB = $('#web'), mic = $('#mic');
  let atts = [], busy = null, stopMic = null;
  const fit = () => { ta.style.height = 'auto'; ta.style.height = Math.min(200, ta.scrollHeight) + 'px'; };
  ta.oninput = fit;
  const webOn = () => { webB.classList.toggle('live', !!c.web); webB.title = c.web ? 'Live web search on' : 'Live web search off'; };
  webB.onclick = () => { c.web = !c.web; putConv(c); webOn(); E.toast(c.web ? (E.ai.canSearch() ? 'Live web search on' : 'Web search runs in the installed app; inside Claude it uses Claude’s knowledge') : 'Web search off'); };
  webOn();
  const pills = () => {
    const s = sk();
    $('#pills').innerHTML = (s ? `<span class="pill"><i class="ti ti-sparkles"></i>${esc(s.t)}<button data-rs aria-label="Remove skill"><i class="ti ti-x"></i></button></span>` : '') +
      atts.map((a, i) => `<span class="pill"><i class="ti ${a.kind === 'image' ? 'ti-photo' : a.kind === 'pdf' ? 'ti-file-type-pdf' : 'ti-file-text'}"></i>${esc(a.name)}<button data-ra="${i}" aria-label="Remove"><i class="ti ti-x"></i></button></span>`).join('');
  };
  $('#pills').onclick = e => { const r = e.target.closest('[data-ra]'); if (r) { atts.splice(+r.dataset.ra, 1); pills(); } if (e.target.closest('[data-rs]')) { c.skill = null; putConv(c); pills(); setTop(); } };
  const addFiles = async files => { for (const f of files) { try { atts.push(await E.ai.readAttachment(f)); } catch (e) { E.toast('Could not read ' + f.name); } } pills(); };
  $('#att').onclick = async () => addFiles(await E.pickFiles({ accept: 'image/*,.pdf,.txt,.csv,.tsv,.json,.md,.xml,.html,.log,.xlsx,.xls,.ods,.py,.js,.ts,.sh,.yaml,.yml,.conf,.ini' }));
  msgs.ondragover = e => e.preventDefault(); msgs.ondrop = e => { e.preventDefault(); addFiles([...e.dataTransfer.files]); };
  ta.onpaste = e => { const f = [...(e.clipboardData.files || [])]; if (f.length) { e.preventDefault(); addFiles(f); } };
  $('#skb').onclick = () => E.pickSkill(s => { c.skill = s.id; putConv(c); pills(); setTop(); ta.focus(); });

  const bubble = (m, i) => {
    const d = document.createElement('div');
    if (m.role === 'user') { d.className = 'msg u'; d.textContent = m.content; if (m.atts && m.atts.length) { const a = document.createElement('div'); a.className = 'att'; a.innerHTML = m.atts.map(n => `<span><i class="ti ti-paperclip"></i>${esc(n)}</span>`).join(''); d.append(a); } return d; }
    d.className = 'msg a'; const body = document.createElement('div'); body.className = 'md'; E.mdInto(body, m.content); d.append(body);
    if (m.sources && m.sources.length) { const s = document.createElement('div'); s.className = 'att'; s.innerHTML = m.sources.slice(0, 12).map(x => { let h = ''; try { h = new URL(x.url).hostname.replace(/^www\./, ''); } catch (e) {} return /^https:\/\//.test(x.url) ? `<a href="${esc(x.url)}" target="_blank" rel="noopener" style="text-decoration:none"><span><i class="ti ti-link"></i>${esc(h)}</span></a>` : ''; }).join(''); d.append(s); }
    const acts = document.createElement('div'); acts.className = 'acts';
    acts.innerHTML = `<button class="ib" data-cp aria-label="Copy"><i class="ti ti-copy"></i></button><button class="ib" data-sp aria-label="Read aloud"><i class="ti ti-volume"></i></button><button class="ib" data-dl aria-label="Save as file"><i class="ti ti-download"></i></button>${i === c.msgs.length - 1 ? '<button class="ib" data-rg aria-label="Regenerate"><i class="ti ti-refresh"></i></button>' : ''}`;
    acts.onclick = e => { const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.cp !== undefined) E.copy(m.content);
      if (b.dataset.sp !== undefined) E.ai.speak(m.content, st => b.classList.toggle('on', st === 'speaking'));
      if (b.dataset.dl !== undefined) E.save(new Blob([m.content], { type: 'text/markdown' }), (c.title || 'reply').replace(/[^\w\- ]+/g, '').slice(0, 40).trim().replace(/\s+/g, '-') + '.md');
      if (b.dataset.rg !== undefined) { c.msgs.pop(); putConv(c); render(); ask(); } };
    d.append(acts); return d;
  };
  const empty = () => {
    const s = sk();
    const ex = s ? (s.u.length ? s.u : [s.d]) : ['Summarise this PDF and list the action points', 'Draft a polite 3-line reply declining an invite', 'Explain this error and give the fix', 'Plan my week around three deadlines'];
    return `<div class="empty"><div><div class="hello" style="font-size:30px">${s ? esc(s.t) : 'What can I do?'}</div><p class="mut" style="margin:6px 0 0">${s ? esc(s.d) : 'Ask, attach a file, talk, or turn on live web search.'}</p>
    <div class="ex">${ex.slice(0, 4).map(x => `<button class="li" data-ex="${esc(x)}"><i class="ti ti-arrow-up-right ic"></i><span class="tx"><b>${esc(x)}</b></span></button>`).join('')}</div></div></div>`;
  };
  const render = () => {
    msgs.innerHTML = '';
    if (!c.msgs.length) { msgs.innerHTML = empty(); msgs.onclick = e => { const b = e.target.closest('[data-ex]'); if (b) { ta.value = b.dataset.ex; fit(); ta.focus(); } }; return; }
    msgs.onclick = null;
    c.msgs.forEach((m, i) => msgs.append(bubble(m, i)));
    msgs.scrollTop = msgs.scrollHeight;
  };
  const setBusy = on => { send.innerHTML = `<i class="ti ${on ? 'ti-player-stop' : 'ti-arrow-up'}"></i>`; send.setAttribute('aria-label', on ? 'Stop' : 'Send'); };

  const ask = async (sendAtts = []) => {
    const ctl = new AbortController(); busy = ctl; setBusy(true);
    const d = document.createElement('div'); d.className = 'msg a';
    d.innerHTML = `<div class="think"><span class="dots"><i></i><i></i><i></i></span><span id="tstat">${c.web && E.ai.canSearch() ? 'Thinking and searching' : 'Thinking'}</span></div><div class="tools"></div><div class="md"></div>`;
    msgs.append(d); msgs.scrollTop = msgs.scrollHeight;
    const body = $('.md', d), think = $('.think', d), tools = $('.tools', d);
    let raf = 0, latest = '';
    const paint = () => { raf = 0; E.mdInto(body, latest); const nearEnd = msgs.scrollHeight - msgs.scrollTop - msgs.clientHeight < 160; if (nearEnd) msgs.scrollTop = msgs.scrollHeight; };
    if (sw) { sw.el.remove(); sw = null; }
    const s = sk();
    const history = c.msgs.slice(-30).map(m => ({ role: m.role, content: m.content }));
    try {
      const r = await E.ai.run({
        system: s ? E.skillSystem(s) : undefined,
        messages: history, atts: sendAtts, web: c.web, signal: ctl.signal,
        onText: t => { latest = t; think.style.display = 'none'; if (!raf) raf = requestAnimationFrame(paint); },
        onSearch: c.web ? onSearch : null,
        onTool: name => { const p = document.createElement('div'); p.className = 'toolrun'; p.innerHTML = `<i class="ti ti-plug-connected"></i>${esc({ gmail_search: 'Searching Gmail', gmail_read: 'Reading an email thread', calendar_events: 'Checking your calendar', drive_search: 'Searching Drive', drive_read: 'Reading a Drive file', link_check: 'Checking the link' }[name] || name)}…`; tools.append(p); }
      });
      if (sw) sw.done(r.sources.length);
      c.msgs.push({ role: 'assistant', content: r.text + (r.truncated ? '\n\n*(Reply cut short — ask me to continue.)*' : ''), sources: r.sources });
      if (c.msgs.length === 2 && !s) c.title = c.msgs[0].content.slice(0, 60);
      putConv(c); render(); setTop();
      if (autoSpeak) E.ai.speak(r.text);
    } catch (e) {
      if (sw) sw.done(0);
      const keep = e.partial || latest;
      if (keep) { c.msgs.push({ role: 'assistant', content: keep + `\n\n*(${e.code === 'cancelled' ? 'Stopped' : 'Interrupted: ' + e.message})*` }); putConv(c); render(); }
      else { d.remove(); if (e.code !== 'cancelled') { const x = document.createElement('div'); x.className = 'msg a'; x.innerHTML = `<p class="err">${esc(e.message)}</p>${e.code === 'no_key' ? '<a class="btn sm" href="#settings"><i class="ti ti-key"></i>Open Settings</a>' : ''}`; msgs.append(x); } }
    } finally { busy = null; setBusy(false); }
  };
  const submit = async () => {
    if (busy) { busy.abort(); return; }
    if (stopMic) { await stopMic(); stopMic = null; mic.classList.remove('rec'); }
    const q = ta.value.trim(); if (!q && !atts.length) return;
    const sendAtts = atts; atts = []; pills();
    c.msgs.push({ role: 'user', content: q || 'Please look at the attached file(s).', atts: sendAtts.map(a => a.name) });
    if (c.msgs.length === 1 && !sk()) c.title = (q || sendAtts[0].name).slice(0, 60);
    putConv(c); ta.value = ''; fit(); render(); setTop();
    ask(sendAtts);
  };
  send.onclick = submit;
  ta.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !E.env.touch) { e.preventDefault(); submit(); } };

  let base = '';
  const startMic = async () => {
    if (stopMic) { await stopMic(); stopMic = null; mic.classList.remove('rec'); return; }
    base = ta.value ? ta.value.replace(/\s*$/, ' ') : '';
    try {
      stopMic = await E.ai.listen({
        onPartial: t => { ta.value = base + t; fit(); },
        onFinal: t => { base = base + t.trim() + ' '; ta.value = base; fit(); },
        onState: st => { mic.classList.toggle('rec', st === 'listening'); if (st !== 'listening') stopMic = null; }
      });
      mic.classList.add('rec'); autoSpeak = autoSpeak || false;
    } catch (e) { E.toast(e.message, 3500); ta.focus(); }
  };
  mic.onclick = startMic;

  const history = () => {
    const l = convs().filter(x => x.msgs.length);
    const sh = E.sheet('Chats', `<button class="btn pri" id="nc" style="width:100%;margin-bottom:10px"><i class="ti ti-edit"></i>New chat</button><input class="inp" id="cq" placeholder="Search chats" style="margin-bottom:8px"><div class="convs" id="cl"></div>`);
    const draw = () => { const q = $('#cq', sh.el).value.toLowerCase(); $('#cl', sh.el).innerHTML = l.filter(x => !q || (x.title + ' ' + x.msgs.map(m => m.content).join(' ')).toLowerCase().includes(q)).map(x => `<div class="li"><a href="#chat-${esc(x.id)}" style="flex:1;text-decoration:none;min-width:0" class="tx"><b>${esc(x.title)}</b><small>${esc(new Date(x.u).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }))} · ${x.msgs.length} messages</small></a><button class="ib" data-del="${esc(x.id)}" aria-label="Delete chat"><i class="ti ti-trash"></i></button></div>`).join('') || '<p class="mut">No chats yet.</p>'; };
    $('#cq', sh.el).oninput = draw; draw();
    $('#nc', sh.el).onclick = () => { sh.close(); E.chatStart(); };
    $('#cl', sh.el).onclick = e => { const d = e.target.closest('[data-del]'); if (d) { saveConvs(convs().filter(x => x.id !== d.dataset.del)); l.splice(l.findIndex(x => x.id === d.dataset.del), 1); draw(); if (d.dataset.del === c.id) { sh.close(); E.chatStart(); } } else if (e.target.closest('a')) sh.close(); };
  };

  pills(); render();
  if (pending) {
    const p = pending; pending = null;
    if (p.atts && p.atts.length) { atts = p.atts; pills(); }
    if (p.q) { ta.value = p.q; submit(); }
    else if (p.voice) { E.toast('Tap the microphone and speak'); mic.animate([{transform:'scale(1)'},{transform:'scale(1.25)'},{transform:'scale(1)'}],{duration:600,iterations:3}); }
    else ta.focus();
  } else if (!E.env.touch) ta.focus();
  return () => { if (busy) busy.abort(); if (stopMic) stopMic(); if (sw) { sw.el.remove(); sw = null; } E.ai.stopSpeak(); };
};
})();
