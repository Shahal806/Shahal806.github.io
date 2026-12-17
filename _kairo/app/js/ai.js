/* Kairo AI layer — one interface over two engines:
   - inside Claude (artifact): claude.use('sample'), connectors via 'mcp', 'dictation', 'tts'
   - standalone (installed app / any web host): the user's own key for Claude (live web search)
     or any OpenAI-compatible provider: ChatGPT, Gemini, Grok, Mistral, DeepSeek, Groq, OpenRouter, Ollama, LM Studio, custom */
(() => {
const { $, esc, store } = E;
const MODELS = [
  { id: 'claude-sonnet-5-5', t: 'Sonnet 5.5 — balanced' },
  { id: 'claude-opus-5-5', t: 'Opus 5.5 — most capable' },
  { id: 'claude-haiku-5-5', t: 'Haiku 5.5 — fastest' }
];
const TIERS = [{ id: 'default', t: 'Balanced' }, { id: 'complex', t: 'Most capable' }, { id: 'quick', t: 'Fastest' }];
const CONNECTORS = [
  { id: 'gmail', server: 'Gmail', t: 'Gmail (read only)', i: 'ti-mail' },
  { id: 'cal', server: 'Google Calendar', t: 'Google Calendar (read only)', i: 'ti-calendar' },
  { id: 'drive', server: 'Google Drive', t: 'Google Drive (read only)', i: 'ti-brand-google-drive' },
  { id: 'mwb', server: 'Malwarebytes', t: 'Malwarebytes link check', i: 'ti-shield-check' }
];
/* providers: k = needs key, url = OpenAI-compatible base, hint = example model id (the Load button lists the real ones) */
const PROVIDERS = [
  { id: 'anthropic', t: 'Claude (Anthropic)', k: true, kh: 'sk-ant-…', site: 'console.anthropic.com' },
  { id: 'openai', t: 'ChatGPT (OpenAI)', k: true, url: 'https://api.openai.com/v1', kh: 'sk-…', hint: 'gpt-4o-mini', site: 'platform.openai.com' },
  { id: 'gemini', t: 'Gemini (Google)', k: true, url: 'https://generativelanguage.googleapis.com/v1beta/openai', kh: 'AIza…', hint: 'gemini-2.5-flash', site: 'aistudio.google.com' },
  { id: 'xai', t: 'Grok (xAI)', k: true, url: 'https://api.x.ai/v1', kh: 'xai-…', site: 'console.x.ai' },
  { id: 'mistral', t: 'Mistral', k: true, url: 'https://api.mistral.ai/v1', hint: 'mistral-large-latest', site: 'console.mistral.ai' },
  { id: 'deepseek', t: 'DeepSeek', k: true, url: 'https://api.deepseek.com/v1', hint: 'deepseek-chat', site: 'platform.deepseek.com' },
  { id: 'groq', t: 'Groq (fast, free tier)', k: true, url: 'https://api.groq.com/openai/v1', kh: 'gsk_…', hint: 'llama-3.3-70b-versatile', site: 'console.groq.com' },
  { id: 'openrouter', t: 'OpenRouter (hundreds of models)', k: true, url: 'https://openrouter.ai/api/v1', kh: 'sk-or-…', hint: 'openrouter/auto', site: 'openrouter.ai' },
  { id: 'ollama', t: 'Ollama (local, free)', k: false, url: 'http://localhost:11434/v1', hint: 'llama3.2', site: 'ollama.com' },
  { id: 'lmstudio', t: 'LM Studio (local, free)', k: false, url: 'http://localhost:1234/v1', site: 'lmstudio.ai' },
  { id: 'custom', t: 'Custom (OpenAI-compatible)', k: false, url: '' }
];

const A = E.ai = {};
let sampleP, mcpP, dictP, ttsP;
const use = name => window.claude.use(name).catch(() => null);
A.sample = () => sampleP || (sampleP = E.env.inArtifact ? use('sample') : Promise.resolve(null));
A.mcp = () => mcpP || (mcpP = E.env.inArtifact ? use('mcp') : Promise.resolve(null));
const dict = () => dictP || (dictP = E.env.inArtifact ? use('dictation') : Promise.resolve(null));
const tts = () => ttsP || (ttsP = E.env.inArtifact ? use('tts') : Promise.resolve(null));

A.provider = () => PROVIDERS.find(p => p.id === store.get('provider', 'anthropic')) || PROVIDERS[0];
const pcfg = id => store.get('prov_' + id, {});
const pbase = p => (pcfg(p.id).url || p.url || '').replace(/\/+$/, '');
A.mode = () => {
  if (E.env.inArtifact) return 'artifact';
  const p = A.provider();
  if (p.id === 'anthropic') return store.get('apikey', '') ? 'api' : 'none';
  const c = pcfg(p.id);
  return (pbase(p) && c.model && (!p.k || c.key)) ? 'oai' : 'none';
};
A.name = () => { const m = A.mode(); return m === 'oai' ? A.provider().t.replace(/ \(.*\)$/, '') : m === 'none' ? 'AI' : 'Claude'; };
A.status = () => {
  const m = A.mode();
  if (m === 'artifact') return { ok: true, label: 'Claude connected', web: false };
  if (m === 'api') return { ok: true, label: 'Claude connected · live web', web: true };
  if (m === 'oai') return { ok: true, label: A.name() + ' connected · ' + pcfg(A.provider().id).model, web: false };
  return { ok: false, label: 'No AI connected — pick a provider in Settings', web: false };
};
A.canSearch = () => A.mode() === 'api';
A.model = () => store.get('model', MODELS[0].id);

const sysBase = () => `You are ${A.mode() === 'oai' ? 'an AI assistant' : 'Claude'}, working inside Kairo, a personal workspace app${store.get('name', '') ? ' belonging to ' + store.get('name', '') : ''}. Today is ${new Date().toDateString()}. User time zone: ${Intl.DateTimeFormat().resolvedOptions().timeZone}.
Style: direct, calm, concise, structured; no filler, no motivational padding. Use Markdown (short headings, lists, tables) when it helps scanning. Never invent facts, figures, commands, packages or URLs.`;

/* ---------- connectors as page tools (artifact only) ---------- */
const trim = (v, n = 20000) => { let s = typeof v === 'string' ? v : JSON.stringify(v); return s.length > n ? s.slice(0, n) + '…[truncated]' : s; };
const callConn = async (server, tool, input, signal) => {
  const m = await A.mcp(); if (!m) throw new Error('Connectors are not available in this view.');
  try { const r = await m.callTool(server, tool, input, { signal }); return trim(r.payload ?? r.content); }
  catch (e) {
    const map = { needs_reauth: `${server} needs reconnecting in claude.ai Settings → Connectors.`, server_not_connected: `${server} isn't connected — check claude.ai Settings → Connectors.`, not_in_manifest: `${server} is not allowed for this app.`, blocked_by_policy: `${server} is unavailable here.`, approval_required: `${server} needs your approval.` };
    throw new Error(map[e.code] || e.message || 'Connector failed');
  }
};
A.connectorTools = onUse => {
  const on = store.get('conns', {});
  const T = [];
  const t = (id, name, description, props, req, run) => { if (on[id]) T.push({ name, description, inputSchema: { type: 'object', properties: props, required: req }, execute: async (inp, ctx) => { onUse && onUse(name, inp); return run(inp, ctx.signal); } }); };
  t('gmail', 'gmail_search', 'Search the user\'s Gmail threads with Gmail query syntax (from:, subject:, newer_than:7d, is:unread…). Returns thread ids, subjects, senders, snippets. Read-only.', { query: { type: 'string' }, pageSize: { type: 'integer', description: '1-20' } }, ['query'], (i, s) => callConn('Gmail', 'search_threads', { query: String(i.query || ''), pageSize: Math.min(20, Number(i.pageSize) || 10), view: 'THREAD_VIEW_MINIMAL' }, s));
  t('gmail', 'gmail_read', 'Read one Gmail thread in full as plain text by its thread id (from gmail_search). Read-only.', { threadId: { type: 'string' } }, ['threadId'], (i, s) => callConn('Gmail', 'get_thread', { threadId: String(i.threadId), messageFormat: 'PLAIN_TEXT' }, s));
  t('cal', 'calendar_events', 'List events on the user\'s primary Google Calendar. Optional startTime/endTime as local ISO without offset (2026-04-30T10:00:00); optional fullText keyword filter. Read-only.', { startTime: { type: 'string' }, endTime: { type: 'string' }, fullText: { type: 'string' } }, [], (i, s) => { const q = { pageSize: 25, orderBy: 'startTime' }; if (i.startTime) q.startTime = String(i.startTime); if (i.endTime) q.endTime = String(i.endTime); if (i.fullText) q.fullText = String(i.fullText); return callConn('Google Calendar', 'list_events', q, s); });
  t('drive', 'drive_search', 'Search the user\'s Google Drive. Query syntax: title contains \'x\', fullText contains \'x\', mimeType = \'application/pdf\', modifiedTime > \'2026-01-01T00:00:00Z\'. Returns file ids, titles, snippets.', { query: { type: 'string' } }, ['query'], (i, s) => callConn('Google Drive', 'search_files', { query: String(i.query), pageSize: 10, snippetVerbosity: 'BRIEF' }, s));
  t('drive', 'drive_read', 'Read the text content of one Google Drive file by fileId (from drive_search).', { fileId: { type: 'string' } }, ['fileId'], (i, s) => callConn('Google Drive', 'read_file_content', { fileId: String(i.fileId) }, s));
  t('mwb', 'link_check', 'Check whether a URL is safe, suspicious or malicious with Malwarebytes threat intelligence.', { url: { type: 'string' } }, ['url'], (i, s) => callConn('Malwarebytes', 'reputation-check_link', { url: String(i.url) }, s));
  return T;
};

/* ---------- attachments ---------- */
A.readAttachment = async file => {
  const name = file.name, type = file.type || '';
  if (type.startsWith('image/')) return { kind: 'image', name, file };
  if (type === 'application/pdf' || /\.pdf$/i.test(name)) {
    const text = await E.pdfText(file).catch(() => '');
    return { kind: 'pdf', name, file, text };
  }
  if (/\.(xlsx|xlsm|xls|ods)$/i.test(name)) {
    await E.loadScript('vendor/xlsx.full.min.js');
    const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
    const text = wb.SheetNames.map(n => `### Sheet: ${n}\n` + XLSX.utils.sheet_to_csv(wb.Sheets[n])).join('\n\n');
    return { kind: 'text', name, text };
  }
  return { kind: 'text', name, text: await file.text() };
};
const fileB64 = f => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(f); });
const attText = atts => atts.filter(a => a.text).map(a => `\n\n<file name="${a.name}">\n${a.text.slice(0, 120000)}\n</file>`).join('');

/* ---------- main call ---------- */
// opts: { system, messages:[{role,content}], atts:[...] (for last user msg), web:bool, tier, onText, onSearch, onTool, signal }
A.run = async opts => {
  const mode = A.mode();
  if (mode === 'artifact') return runSample(opts);
  if (mode === 'api') return runApi(opts);
  if (mode === 'oai') return runOai(opts);
  const e = new Error('No AI is connected. Open Settings, pick a provider and add its key.'); e.code = 'no_key'; throw e;
};

const runSample = async ({ system, messages, atts = [], web, tier, onText, onSearch, onTool, signal }) => {
  const s = await A.sample();
  if (!s) { const e = new Error('Claude is not reachable from this view. Open Kairo inside the Claude app.'); e.code = 'no_sample'; throw e; }
  if (web && onSearch) onSearch({ type: 'note', text: 'Live web search runs in the installed app. Inside Claude, answers come from Claude’s own knowledge' + (store.get('conns', {}) && Object.values(store.get('conns', {})).some(Boolean) ? ' and your connectors.' : '.') });
  const msgs = messages.map(m => ({ role: m.role, content: m.content }));
  const last = msgs[msgs.length - 1];
  last.content = last.content + attText(atts);
  const input = [{ role: 'user', content: (system || sysBase()) + '\n\n(Standing instructions above. The conversation follows.)' }, ...msgs];
  const o = { signal, onText: ({ text }) => onText && onText(text), cache: false, modelTier: tier || store.get('tier', 'default') };
  const imgs = atts.filter(a => a.kind === 'image').map(a => a.file);
  if (imgs.length) {
    const lim = await s.limits().catch(() => null);
    if (lim && lim.images) o.images = imgs.slice(0, lim.images.maxCount);
  }
  const tools = A.connectorTools(onTool);
  if (tools.length) { const lim = await s.limits().catch(() => null); if (lim && lim.tools) { o.tools = tools.slice(0, lim.tools.maxCount); delete o.cache; } }
  try { const r = await s(input, o); return { text: r.text, truncated: r.truncated, sources: [] }; }
  catch (e) { throw normSampleErr(e); }
};
const normSampleErr = e => {
  const m = { not_granted: 'Permission to use Claude was declined for this app.', rate_limited: e.reason === 'usage_limit' ? 'You have reached your Claude usage limit for now.' : 'Too many requests — wait a moment and try again.', session_expired: 'Your Claude session expired — sign in again.', refused: 'Claude declined that request. Try rephrasing it.', empty_completion: 'Claude returned nothing. Try asking differently.', prompt_too_large: 'That is too much text at once — attach less or shorten it.', cancelled: 'Stopped.', sampling_disabled: 'Claude is not available for this account here.' };
  const x = new Error(m[e.code] || e.message || 'Something went wrong.'); x.code = e.code; x.partial = e.text; return x;
};

const runApi = async ({ system, messages, atts = [], web, onText, onSearch, signal, maxTokens }) => {
  const key = store.get('apikey', '');
  const msgs = [];
  for (let i = 0; i < messages.length; i++) {
    const m = messages[i];
    if (i === messages.length - 1 && m.role === 'user' && atts.length) {
      const content = [];
      for (const a of atts) {
        if (a.kind === 'image' && /image\/(jpeg|png|gif|webp)/.test(a.file.type) && a.file.size < 5e6) content.push({ type: 'image', source: { type: 'base64', media_type: a.file.type, data: await fileB64(a.file) } });
        else if (a.kind === 'pdf' && a.file.size < 30e6) content.push({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: await fileB64(a.file) }, title: a.name });
      }
      content.push({ type: 'text', text: m.content + attText(atts.filter(a => a.kind === 'text')) });
      msgs.push({ role: 'user', content });
    } else msgs.push({ role: m.role, content: m.content });
  }
  const body = { model: A.model(), max_tokens: maxTokens || 8000, system: system || sysBase(), messages: msgs, stream: true };
  if (web) body.tools = [{ type: 'web_search_20250305', name: 'web_search', max_uses: store.get('maxSearch', 5) }];
  let text = '', sources = [], rounds = 0;
  while (true) {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', signal,
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify(body)
    }).catch(e => { if (e.name === 'AbortError') { const x = new Error('Stopped.'); x.code = 'cancelled'; x.partial = text; throw x; } throw new Error('Network error — check your connection.'); });
    if (!res.ok) {
      let msg = ''; try { const j = await res.json(); msg = j.error && j.error.message; } catch (e) {}
      const map = { 401: 'Your API key was rejected. Check it in Settings.', 403: 'This key is not allowed to do that.', 429: 'Rate limited — wait a moment.', 529: 'Claude is overloaded right now — try again shortly.', 400: 'Request rejected: ' + msg };
      const x = new Error(map[res.status] || ('Error ' + res.status + (msg ? ': ' + msg : ''))); x.code = 'http_' + res.status; throw x;
    }
    const blocks = []; let stop = null;
    const reader = res.body.getReader(), dec = new TextDecoder(); let buf = '';
    try {
      while (true) {
        const { value, done } = await reader.read(); if (done) break;
        buf += dec.decode(value, { stream: true });
        let idx;
        while ((idx = buf.indexOf('\n\n')) >= 0) {
          const chunk = buf.slice(0, idx); buf = buf.slice(idx + 2);
          const line = chunk.split('\n').find(l => l.startsWith('data:')); if (!line) continue;
          let ev; try { ev = JSON.parse(line.slice(5)); } catch (e) { continue; }
          if (ev.type === 'content_block_start') {
            const b = ev.content_block; blocks[ev.index] = JSON.parse(JSON.stringify(b)); if (b.type === 'server_tool_use') blocks[ev.index]._json = '';
            if (b.type === 'text' && b.text) { text += b.text; onText && onText(text); }
            if (b.type === 'web_search_tool_result') {
              const c = b.content;
              if (Array.isArray(c)) { const items = c.filter(x => x.type === 'web_search_result').map(x => ({ title: x.title, url: x.url, age: x.page_age })); items.forEach(it => { if (!sources.some(s => s.url === it.url)) sources.push(it); }); onSearch && onSearch({ type: 'results', items }); }
              else onSearch && onSearch({ type: 'error', text: (c && c.error_code) || 'search failed' });
            }
          } else if (ev.type === 'content_block_delta') {
            const d = ev.delta, b = blocks[ev.index];
            if (d.type === 'text_delta') { text += d.text; if (b) b.text = (b.text || '') + d.text; onText && onText(text); }
            else if (d.type === 'input_json_delta' && b) { b._json += d.partial_json; const m = /"query"\s*:\s*"((?:[^"\\]|\\.)*)/.exec(b._json); if (m) onSearch && onSearch({ type: 'typing', id: b.id, q: m[1] }); }
            else if (d.type === 'citations_delta' && d.citation && d.citation.url) { const c = d.citation; if (!sources.some(s => s.url === c.url)) sources.push({ title: c.title, url: c.url }); }
          } else if (ev.type === 'content_block_stop') {
            const b = blocks[ev.index];
            if (b && b.type === 'server_tool_use') { try { b.input = JSON.parse(b._json || '{}'); } catch (e) { b.input = {}; } onSearch && onSearch({ type: 'query', id: b.id, q: b.input.query || '' }); }
          } else if (ev.type === 'message_delta') { stop = ev.delta && ev.delta.stop_reason; }
          else if (ev.type === 'error') { throw new Error((ev.error && ev.error.message) || 'Stream error'); }
        }
      }
    } catch (e) {
      if (e.name === 'AbortError') { const x = new Error('Stopped.'); x.code = 'cancelled'; x.partial = text; throw x; }
      throw e;
    }
    if (stop === 'pause_turn' && rounds < 3) {
      rounds++;
      const content = blocks.filter(Boolean).map(b => { const c = { ...b }; delete c._json; if (c.type === 'text') delete c.citations; return c; });
      body.messages = [...msgs, { role: 'assistant', content }];
      continue;
    }
    return { text, sources, truncated: stop === 'max_tokens' };
  }
};

/* ---------- any OpenAI-compatible provider ---------- */
const oaiHeaders = (p, key) => { const h = { 'content-type': 'application/json' }; if (key) h.authorization = 'Bearer ' + key; if (p.id === 'openrouter') { h['HTTP-Referer'] = location.origin; h['X-Title'] = 'Kairo'; } return h; };
const netErr = (p, text) => { const x = new Error(p.k ? 'Could not reach ' + p.t + ' — check your connection.' : 'Could not reach ' + p.t + ' at ' + pbase(p) + '. Is it running, and does it allow browser access (CORS)?'); x.partial = text; return x; };
const runOai = async ({ system, messages, atts = [], web, onText, onSearch, signal, maxTokens, _p, _c }) => {
  const p = _p || A.provider(), c = _c || pcfg(p.id);
  if (web && onSearch) onSearch({ type: 'note', text: 'Live web search is a Claude feature. ' + p.t + ' answers from its own knowledge.' });
  const msgs = [{ role: 'system', content: system || sysBase() }];
  for (let i = 0; i < messages.length; i++) {
    const m = messages[i];
    if (i === messages.length - 1 && m.role === 'user' && atts.length) {
      const content = [{ type: 'text', text: m.content + attText(atts) }];
      for (const a of atts) if (a.kind === 'image' && /image\/(jpeg|png|gif|webp)/.test(a.file.type) && a.file.size < 5e6) content.push({ type: 'image_url', image_url: { url: 'data:' + a.file.type + ';base64,' + await fileB64(a.file) } });
      msgs.push({ role: 'user', content: content.length === 1 ? content[0].text : content });
    } else msgs.push({ role: m.role, content: m.content });
  }
  const body = { model: c.model, messages: msgs, stream: true, max_tokens: maxTokens || 4096 };
  let text = '', stop = null;
  const res = await fetch(pbase(p) + '/chat/completions', { method: 'POST', signal, headers: oaiHeaders(p, c.key), body: JSON.stringify(body) })
    .catch(e => { if (e.name === 'AbortError') { const x = new Error('Stopped.'); x.code = 'cancelled'; x.partial = text; throw x; } throw netErr(p, text); });
  if (!res.ok) {
    let msg = ''; try { const j = await res.json(); msg = (j.error && (j.error.message || j.error)) || j.message || ''; if (Array.isArray(j) && j[0] && j[0].error) msg = j[0].error.message; } catch (e) {}
    const map = { 401: 'The key was rejected. Check it in Settings.', 403: 'This key is not allowed to do that.', 404: 'Model not found: ' + c.model + '. Use Load models in Settings.', 429: 'Rate limited or out of credit — wait a moment.' };
    const x = new Error(map[res.status] || ('Error ' + res.status + (msg ? ': ' + msg : ''))); x.code = 'http_' + res.status; throw x;
  }
  const reader = res.body.getReader(), dec = new TextDecoder(); let buf = '';
  try {
    while (true) {
      const { value, done } = await reader.read(); if (done) break;
      buf += dec.decode(value, { stream: true });
      let idx;
      while ((idx = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, idx).trim(); buf = buf.slice(idx + 1);
        if (!line.startsWith('data:')) continue;
        const d = line.slice(5).trim(); if (d === '[DONE]') continue;
        let ev; try { ev = JSON.parse(d); } catch (e) { continue; }
        if (ev.error) throw new Error(ev.error.message || 'Stream error');
        const ch = ev.choices && ev.choices[0]; if (!ch) continue;
        const t = ch.delta && ch.delta.content; if (t) { text += t; onText && onText(text); }
        if (ch.finish_reason) stop = ch.finish_reason;
      }
    }
  } catch (e) { if (e.name === 'AbortError') { const x = new Error('Stopped.'); x.code = 'cancelled'; x.partial = text; throw x; } throw e; }
  return { text, sources: [], truncated: stop === 'length' };
};
const listModels = async (p, c) => {
  const r = await fetch(pbase(p) + '/models', { headers: oaiHeaders(p, c.key) }).catch(() => { throw netErr(p, ''); });
  if (!r.ok) throw new Error(r.status === 401 ? 'The key was rejected.' : 'Could not list models (error ' + r.status + ').');
  const j = await r.json(); return (j.data || j.models || []).map(m => String(m.id || m.name || '').replace(/^models\//, '')).filter(Boolean).sort();
};

/* simple helpers */
A.ask = (prompt, o = {}) => A.run({ messages: [{ role: 'user', content: prompt }], ...o });

/* ---------- voice ---------- */
A.listen = async ({ onPartial, onFinal, onState }) => {
  const d = await dict();
  if (d) {
    const offs = [d.onPartial(({ text }) => onPartial && onPartial(text)), d.onFinal(({ text }) => onFinal && onFinal(text)), d.onState(({ state }) => onState && onState(state))];
    try { await d.start(); } catch (e) { offs.forEach(f => typeof f === 'function' && f()); throw new Error(e.code === 'not_granted' ? 'Microphone access was declined.' : 'Voice input is not available here.'); }
    return async () => { try { await d.stop(); } catch (e) {} offs.forEach(f => typeof f === 'function' && f()); };
  }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) throw new Error(E.env.ios ? 'Tap the microphone on your iPhone keyboard to dictate.' : 'Voice input is not supported in this browser.');
  const r = new SR(); r.lang = store.get('voiceLang', navigator.language || 'en-US'); r.interimResults = true; r.continuous = true;
  r.onresult = e => { let interim = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript; if (e.results[i].isFinal) onFinal && onFinal(t); else interim += t; } if (interim) onPartial && onPartial(interim); };
  r.onend = () => onState && onState('idle'); r.onerror = e => { onState && onState('idle'); if (e.error === 'not-allowed') E.toast('Microphone access was declined.'); };
  r.start(); onState && onState('listening');
  return async () => { try { r.stop(); } catch (e) {} };
};
A.voiceAvailable = async () => !!(await dict()) || !!(window.SpeechRecognition || window.webkitSpeechRecognition);

const plain = md => String(md).replace(/```[\s\S]*?```/g, ' (code block) ').replace(/[#*_`>|]/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/\n{2,}/g, '\n').trim();
A.speak = async (text, onState) => {
  const t = await tts();
  const p = plain(text);
  if (t) {
    const off = t.onState(({ state }) => onState && onState(state));
    try { const chunks = p.match(/[\s\S]{1,1900}(?=\s|$)/g) || [p]; for (const c of chunks) await t.speak(c, { voice: store.get('voice', undefined) }); }
    catch (e) { if (e.code !== 'viewer_stopped') E.toast(e.code === 'busy' ? 'Stop dictation first.' : 'Read-aloud is not available.'); }
    finally { onState && onState('idle'); typeof off === 'function' && off(); }
    return;
  }
  if (!window.speechSynthesis) { E.toast('Read-aloud is not supported here.'); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(p); u.rate = store.get('rate', 1.05);
  u.onstart = () => onState && onState('speaking'); u.onend = u.onerror = () => onState && onState('idle');
  speechSynthesis.speak(u);
};
A.stopSpeak = async () => { const t = await tts(); if (t) t.stop(); if (window.speechSynthesis) speechSynthesis.cancel(); };

/* ---------- settings panel ---------- */
A.settings = el => {
  const m = A.mode();
  if (E.env.inArtifact) {
    const on = store.get('conns', {});
    el.innerHTML = `<b>Claude</b>
    <p class="mut small" style="margin:0">Connected through your Claude account. Usage counts toward your Claude plan.</p>
    <div class="field"><label class="lb" for="tier">Model</label><select class="inp" id="tier">${TIERS.map(t => `<option value="${t.id}" ${t.id === store.get('tier', 'default') ? 'selected' : ''}>${t.t}</option>`).join('')}</select></div>
    <b style="margin-top:6px">Connectors</b>
    <p class="mut small" style="margin:0">Let Claude read from your connected apps while answering. Read-only. The first use asks for your approval.</p>
    ${CONNECTORS.map(c => `<div class="row" style="justify-content:space-between"><span><i class="ti ${c.i}"></i> ${esc(c.t)}</span><label class="switch"><input type="checkbox" data-c="${c.id}" ${on[c.id] ? 'checked' : ''}><span></span></label></div>`).join('')}
    <p class="mut small" style="margin:0">Other AIs (ChatGPT, Gemini, Grok, DeepSeek, Ollama and more) can be picked when Kairo runs outside Claude: installed as an app, or opened from the zip on any web host.</p>
    <div class="field"><label class="lb" for="vc">Read-aloud voice</label><select class="inp" id="vc">${['', 'buttery', 'airy', 'glassy', 'rounded'].map(v => `<option value="${v}" ${v === (store.get('voice', '') || '') ? 'selected' : ''}>${v ? v[0].toUpperCase() + v.slice(1) : 'Your default'}</option>`).join('')}</select></div>`;
    $('#tier', el).onchange = e => store.set('tier', e.target.value);
    $('#vc', el).onchange = e => store.set('voice', e.target.value || undefined);
    el.querySelectorAll('[data-c]').forEach(i => i.onchange = () => { const o = store.get('conns', {}); o[i.dataset.c] = i.checked; store.set('conns', o); });
    return;
  }
  const p = A.provider();
  el.innerHTML = `<b>AI provider</b>
  <div class="field"><label class="lb" for="prov">Provider</label><select class="inp" id="prov">${PROVIDERS.map(x => `<option value="${x.id}" ${x.id === p.id ? 'selected' : ''}>${esc(x.t)}</option>`).join('')}</select></div>
  <div id="pbox" style="display:grid;gap:10px"></div>`;
  $('#prov', el).onchange = e => { store.set('provider', e.target.value); A.settings(el); };
  const box = $('#pbox', el);
  const keyRow = (v, ph) => `<div class="field"><label class="lb" for="key">API key</label><div class="row" style="flex-wrap:nowrap"><input class="inp" id="key" type="password" autocomplete="off" spellcheck="false" placeholder="${esc(ph || 'paste key')}" value="${esc(v || '')}"><button class="btn sm" id="kshow" type="button">Show</button></div></div>`;
  if (p.id === 'anthropic') {
    box.innerHTML = `<p class="mut small" style="margin:0">Uses your own Anthropic API key (console.anthropic.com → API keys). Only Claude has live web search here. The key stays in this browser and is never included in backups.</p>
    ${keyRow(store.get('apikey', ''), p.kh)}
    <div class="field"><label class="lb" for="mdl">Model</label><select class="inp" id="mdl">${MODELS.map(x => `<option value="${x.id}" ${x.id === A.model() ? 'selected' : ''}>${x.t}</option>`).join('')}</select></div>
    <div class="field"><label class="lb" for="ms">Max web searches per answer: <b id="msv">${store.get('maxSearch', 5)}</b></label><input type="range" id="ms" min="1" max="10" value="${store.get('maxSearch', 5)}"></div>
    <div class="row"><button class="btn sm pri" id="ktest">Save and test</button><button class="btn sm" id="kdel">Remove key</button><span class="small" id="kres"></span></div>`;
    $('#mdl', box).onchange = e => store.set('model', e.target.value);
    $('#ms', box).oninput = e => { store.set('maxSearch', +e.target.value); $('#msv', box).textContent = e.target.value; };
  } else {
    const c = pcfg(p.id);
    box.innerHTML = `<p class="mut small" style="margin:0">${p.k ? `Uses your own ${esc(p.t)} key${p.site ? ' (' + esc(p.site) + ')' : ''}.` : p.id === 'custom' ? 'Any server that speaks the OpenAI chat format.' : `Runs on this computer — free. Start ${esc(p.t.split(' ')[0])} first${p.id === 'ollama' ? ', with OLLAMA_ORIGINS=* set so the browser may connect' : ', with CORS enabled in its server settings'}.`} Live web search is Claude-only. Keys stay in this browser and are never included in backups.</p>
    ${p.k || p.id === 'custom' ? keyRow(c.key, p.kh) : ''}
    <div class="field"><label class="lb" for="purl">Base URL</label><input class="inp" id="purl" spellcheck="false" placeholder="https://…/v1" value="${esc(c.url || p.url || '')}"></div>
    <div class="field"><label class="lb" for="pmdl">Model</label><div class="row" style="flex-wrap:nowrap"><input class="inp" id="pmdl" list="pml" spellcheck="false" placeholder="${esc(p.hint ? 'e.g. ' + p.hint : 'model id')}" value="${esc(c.model || '')}"><button class="btn sm" id="pload" type="button">Load models</button></div><datalist id="pml"></datalist></div>
    <div class="row"><button class="btn sm pri" id="ktest">Save and test</button><button class="btn sm" id="kdel">Clear</button><span class="small" id="kres"></span></div>`;
  }
  const res = (t, col) => { const r = $('#kres', box); r.style.color = col || 'var(--mut)'; r.textContent = t; };
  const ks = $('#kshow', box); if (ks) ks.onclick = () => { const i = $('#key', box); i.type = i.type === 'password' ? 'text' : 'password'; };
  const read = () => ({ key: ($('#key', box) || {}).value ? $('#key', box).value.trim() : '', url: (($('#purl', box) || {}).value || '').trim(), model: (($('#pmdl', box) || {}).value || '').trim() });
  const lb = $('#pload', box);
  if (lb) lb.onclick = async () => {
    res('Loading models…');
    try { const ms = await listModels({ ...p, url: read().url || p.url }, read()); $('#pml', box).innerHTML = ms.map(m => `<option value="${esc(m)}">`).join(''); res(ms.length + ' models — tap the Model box to pick', 'var(--acctxt)'); if (!read().model && ms.length) $('#pmdl', box).value = ms.includes(p.hint) ? p.hint : ms[0]; }
    catch (e) { res(e.message, 'var(--bad)'); }
  };
  $('#kdel', box).onclick = () => { if (p.id === 'anthropic') { store.del('apikey'); $('#key', box).value = ''; } else { store.del('prov_' + p.id); A.settings(el); } res('Cleared'); };
  $('#ktest', box).onclick = async () => {
    const v = read();
    if (p.id === 'anthropic') {
      if (!/^sk-ant-/.test(v.key)) { res('That does not look like an Anthropic key (sk-ant-…).', 'var(--bad)'); return; }
      store.set('apikey', v.key); res('Testing…');
      try { await runApi({ messages: [{ role: 'user', content: 'Reply with the single word: ready' }], maxTokens: 20 }); res('Connected', 'var(--acctxt)'); }
      catch (e) { res(e.message, 'var(--bad)'); }
      return;
    }
    if (p.k && !v.key) { res('Paste your API key first.', 'var(--bad)'); return; }
    if (!(v.url || p.url)) { res('Enter the base URL.', 'var(--bad)'); return; }
    if (!v.model) { res('Pick a model (Load models lists them).', 'var(--bad)'); return; }
    const c = { key: v.key, model: v.model }; if (v.url && v.url !== p.url) c.url = v.url;
    store.set('prov_' + p.id, c); res('Testing…');
    try { await runOai({ messages: [{ role: 'user', content: 'Reply with the single word: ready' }], maxTokens: 20, _p: p, _c: c }); res('Connected', 'var(--acctxt)'); }
    catch (e) { res(e.message, 'var(--bad)'); }
  };
};
})();
