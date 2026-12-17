/* Kairo PDF suite — everything runs on-device with pdf-lib and pdf.js */
(() => {
const { $, $$, esc } = E;
const P = (id, t, d, i, run, k = '') => E.reg({ id, t, d, i, s: 'tools', g: 'PDF', k: k + ' pdf', run });
const lib = () => E.loadScript('vendor/pdf-lib.min.js').then(() => window.PDFLib);
const pjs = () => E.loadScript('vendor/pdf.min.js').then(() => { pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js'; return pdfjsLib; });
const isPdf = f => f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
const base = n => n.replace(/\.pdf$/i, '');
const busy = (btn, on, label) => { btn.disabled = on; if (on) { btn.dataset.l = btn.innerHTML; btn.innerHTML = `<span class="dots"><i></i><i></i><i></i></span>${label || 'Working'}`; } else if (btn.dataset.l) btn.innerHTML = btn.dataset.l; };
const savePdf = async (doc, name) => E.save(new Blob([await doc.save({ useObjectStreams: true })], { type: 'application/pdf' }), name);
const loadDoc = async f => { const { PDFDocument } = await lib(); try { return await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true }); } catch (e) { throw new Error(`${f.name} could not be opened${/encrypt/i.test(e.message) ? ' — it is password-protected' : ''}.`); } };
const parseRanges = (s, n) => { const out = []; for (const part of s.split(',').map(x => x.trim()).filter(Boolean)) { const m = /^(\d+)\s*(?:-\s*(\d+|end))?$/i.exec(part); if (!m) throw new Error(`“${part}” is not a page or range (use 1-3, 5, 7-end).`); const a = +m[1], b = m[2] ? (/end/i.test(m[2]) ? n : +m[2]) : a; if (a < 1 || b > n || a > b) throw new Error(`Range ${part} is outside 1–${n}.`); out.push([a, b]); } return out; };

E.pdfText = async (file, max = 200) => { const lib2 = await pjs(); const doc = await lib2.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise; let t = ''; for (let i = 1; i <= Math.min(doc.numPages, max); i++) { const p = await doc.getPage(i); const c = await p.getTextContent(); let line = '', lastY = null; for (const it of c.items) { const y = it.transform[5]; if (lastY !== null && Math.abs(y - lastY) > 2) { t += line.trimEnd() + '\n'; line = ''; } line += it.str + (it.hasEOL ? '' : ''); if (it.hasEOL) { t += line.trimEnd() + '\n'; line = ''; } lastY = y; } t += line + `\n\n--- page ${i} ---\n\n`; } return t; };

/* thumbnails grid with select / rotate / reorder */
const thumbGrid = async (host, file, { selectable = true, onChange } = {}) => {
  const lib2 = await pjs();
  const doc = await lib2.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const pages = Array.from({ length: doc.numPages }, (_, i) => ({ src: i, rot: 0, sel: false }));
  host.className = 'thumbs';
  const cache = {};
  const thumb = async (i, cv) => { if (!cache[i]) { const p = await doc.getPage(i + 1); const vp = p.getViewport({ scale: 1 }); const s = 220 / vp.width; const v2 = p.getViewport({ scale: s }); const c = document.createElement('canvas'); c.width = v2.width; c.height = v2.height; await p.render({ canvasContext: c.getContext('2d'), viewport: v2 }).promise; cache[i] = c; } cv.width = cache[i].width; cv.height = cache[i].height; cv.getContext('2d').drawImage(cache[i], 0, 0); };
  let drag = null;
  const draw = () => {
    host.innerHTML = pages.map((p, k) => `<div class="thumb${p.sel ? ' sel' : ''}" data-k="${k}" draggable="true"><canvas style="transform:rotate(${p.rot}deg);transition:transform .2s"></canvas><small>Page ${p.src + 1}${k !== p.src ? ` → ${k + 1}` : ''}</small></div>`).join('');
    $$('.thumb', host).forEach((t, k) => { thumb(pages[k].src, $('canvas', t)); });
    onChange && onChange(pages);
  };
  host.onclick = e => { const t = e.target.closest('.thumb'); if (!t || !selectable) return; const p = pages[+t.dataset.k]; p.sel = !p.sel; t.classList.toggle('sel', p.sel); onChange && onChange(pages); };
  host.ondragstart = e => { const t = e.target.closest('.thumb'); if (t) { drag = +t.dataset.k; t.classList.add('drag'); } };
  host.ondragover = e => e.preventDefault();
  host.ondrop = e => { e.preventDefault(); const t = e.target.closest('.thumb'); if (t == null || drag == null) return; const to = +t.dataset.k; const [m] = pages.splice(drag, 1); pages.splice(to, 0, m); drag = null; draw(); };
  /* touch reorder: long-press then move */
  let lp = null, from = null;
  host.addEventListener('touchstart', e => { const t = e.target.closest('.thumb'); if (!t) return; lp = setTimeout(() => { from = +t.dataset.k; t.classList.add('drag'); E.vibe(20); }, 380); }, { passive: true });
  host.addEventListener('touchmove', e => { if (from == null) { clearTimeout(lp); return; } e.preventDefault(); }, { passive: false });
  host.addEventListener('touchend', e => { clearTimeout(lp); if (from == null) return; const tt = e.changedTouches[0]; const over = document.elementFromPoint(tt.clientX, tt.clientY); const t = over && over.closest('.thumb'); if (t) { const to = +t.dataset.k; const [m] = pages.splice(from, 1); pages.splice(to, 0, m); } from = null; draw(); e.preventDefault(); });
  draw();
  return { pages, doc, redraw: draw };
};

/* ---------- Merge ---------- */
P('pdf-merge', 'Merge PDFs', 'Combine several PDFs into one, in your order', 'ti-files', el => {
  let files = [];
  el.innerHTML = `<div id="mz"></div><div class="files" id="ml" style="margin-top:12px"></div><div class="row hide" id="ma" style="margin-top:12px"><input class="inp" id="mn" value="merged.pdf" style="flex:1;min-width:160px"><button class="btn pri" id="mg"><i class="ti ti-files"></i>Merge</button></div><p class="err" id="me"></p>`;
  const draw = () => { $('#ml', el).innerHTML = files.map((f, i) => `<div class="file"><i class="ti ti-file-type-pdf"></i><span class="tx"><b>${esc(f.name)}</b><small>${E.bytes(f.size)}</small></span><button class="ib" data-u="${i}" aria-label="Move up"><i class="ti ti-arrow-up"></i></button><button class="ib" data-d="${i}" aria-label="Move down"><i class="ti ti-arrow-down"></i></button><button class="ib" data-x="${i}" aria-label="Remove"><i class="ti ti-x"></i></button></div>`).join(''); $('#ma', el).classList.toggle('hide', files.length < 2); };
  E.dropzone($('#mz', el), { accept: 'application/pdf,.pdf', label: 'Choose PDFs to merge', hint: 'Add more any time' }, f => { files.push(...f.filter(isPdf)); draw(); });
  $('#ml', el).onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +(b.dataset.u ?? b.dataset.d ?? b.dataset.x); if (b.dataset.x !== undefined) files.splice(i, 1); else { const j = b.dataset.u !== undefined ? i - 1 : i + 1; if (j >= 0 && j < files.length) [files[i], files[j]] = [files[j], files[i]]; } draw(); };
  $('#mg', el).onclick = async () => { const b = $('#mg', el); busy(b, true, 'Merging'); $('#me', el).textContent = ''; try { const { PDFDocument } = await lib(); const out = await PDFDocument.create(); for (const f of files) { const d = await loadDoc(f); (await out.copyPages(d, d.getPageIndices())).forEach(p => out.addPage(p)); } await savePdf(out, ($('#mn', el).value.trim() || 'merged').replace(/(\.pdf)?$/i, '.pdf')); } catch (e) { $('#me', el).textContent = e.message; } finally { busy(b, false); } };
}, 'combine join');

/* ---------- Split ---------- */
P('pdf-split', 'Split PDF', 'Every page, custom ranges, or every N pages', 'ti-cut', el => {
  let file, doc;
  el.innerHTML = `<div id="sz"></div><div id="sw" class="stack hide" style="margin-top:14px"><div class="file"><i class="ti ti-file-type-pdf"></i><span class="tx"><b id="sn"></b><small id="sc"></small></span></div>
  <div class="seg" id="sm"><button aria-pressed="true" data-m="all">Every page</button><button aria-pressed="false" data-m="ranges">Ranges</button><button aria-pressed="false" data-m="n">Every N pages</button></div>
  <div id="so2"></div><button class="btn pri" id="sg"><i class="ti ti-cut"></i>Split</button><p class="err" id="se"></p></div>`;
  let mode = 'all';
  const opts = () => { $('#so2', el).innerHTML = mode === 'ranges' ? `<div class="field"><label class="lb" for="sr">Ranges — each becomes its own file</label><input class="inp" id="sr" placeholder="1-3, 4-6, 7-end"></div>` : mode === 'n' ? `<div class="field"><label class="lb" for="snn">Pages per file</label><input class="inp" id="snn" type="number" value="2" min="1"></div>` : '<p class="mut small" style="margin:0">Each page becomes its own PDF, downloaded together as a ZIP.</p>'; };
  opts();
  $('#sm', el).onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; mode = b.dataset.m; $$('#sm button', el).forEach(x => x.setAttribute('aria-pressed', x === b)); opts(); };
  E.dropzone($('#sz', el), { accept: 'application/pdf,.pdf', multiple: false, label: 'Choose a PDF' }, async f => { file = f[0]; try { doc = await loadDoc(file); $('#sn', el).textContent = file.name; $('#sc', el).textContent = doc.getPageCount() + ' pages · ' + E.bytes(file.size); $('#sw', el).classList.remove('hide'); } catch (e) { E.toast(e.message); } });
  $('#sg', el).onclick = async () => { const b = $('#sg', el); $('#se', el).textContent = ''; const n = doc.getPageCount(); let groups;
    try { if (mode === 'all') groups = Array.from({ length: n }, (_, i) => [i + 1, i + 1]); else if (mode === 'ranges') groups = parseRanges($('#sr', el).value, n); else { const k = Math.max(1, parseInt($('#snn', el).value) || 1); groups = []; for (let i = 1; i <= n; i += k) groups.push([i, Math.min(n, i + k - 1)]); } if (!groups.length) throw new Error('Enter at least one range.'); }
    catch (e) { $('#se', el).textContent = e.message; return; }
    busy(b, true, 'Splitting');
    try { const { PDFDocument } = await lib(); const outs = []; for (const [a, z] of groups) { const o = await PDFDocument.create(); (await o.copyPages(doc, Array.from({ length: z - a + 1 }, (_, i) => a - 1 + i))).forEach(p => o.addPage(p)); outs.push({ name: `${base(file.name)}_${a === z ? 'p' + a : 'p' + a + '-' + z}.pdf`, data: await o.save() }); }
      if (outs.length === 1) await E.save(new Blob([outs[0].data], { type: 'application/pdf' }), outs[0].name);
      else { await E.loadScript('vendor/jszip.min.js'); const zp = new JSZip(); outs.forEach(o => zp.file(o.name, o.data)); await E.save(await zp.generateAsync({ type: 'blob' }), base(file.name) + '_split.zip'); } }
    catch (e) { $('#se', el).textContent = e.message; } finally { busy(b, false); } };
}, 'separate pages ranges');

/* ---------- Organise (select, rotate, delete, reorder, extract) ---------- */
const organise = hint => el => {
  let file, grid;
  el.innerHTML = `<p class="mut" style="margin-top:0">${esc(hint)}</p><div id="oz"></div><div id="ow" class="stack hide" style="margin-top:14px">
  <div class="row" style="position:sticky;top:64px;z-index:5;background:var(--bg);padding:8px 0"><span class="mut small" id="oc" style="flex:1"></span>
  <button class="btn sm" id="oa">Select all</button><button class="btn sm" id="orl" aria-label="Rotate left"><i class="ti ti-rotate"></i></button><button class="btn sm" id="orr" aria-label="Rotate right"><i class="ti ti-rotate-clockwise"></i></button><button class="btn sm" id="od"><i class="ti ti-trash"></i>Delete</button></div>
  <div id="og"></div><p class="mut small">Tap pages to select. Drag to reorder (on phone: press and hold, then drag).</p>
  <div class="row"><button class="btn pri" id="os"><i class="ti ti-device-floppy"></i>Save PDF</button><button class="btn" id="ox"><i class="ti ti-file-export"></i>Extract selected</button></div><p class="err" id="oe"></p></div>`;
  const count = (pages = grid.pages) => { const s = pages.filter(p => p.sel).length; $('#oc', el).textContent = `${pages.length} pages${s ? ' · ' + s + ' selected' : ''}`; };
  E.dropzone($('#oz', el), { accept: 'application/pdf,.pdf', multiple: false, label: 'Choose a PDF' }, async f => { file = f[0]; $('#ow', el).classList.remove('hide'); $('#og', el).innerHTML = '<p class="mut">Rendering pages…</p>'; try { grid = await thumbGrid($('#og', el), file, { onChange: pg => count(pg) }); } catch (e) { $('#og', el).innerHTML = `<p class="err">${esc(e.message)}</p>`; } });
  const rot = d => { const s = grid.pages.filter(p => p.sel); (s.length ? s : grid.pages).forEach(p => p.rot = (p.rot + d + 360) % 360); grid.redraw(); };
  $('#orl', el).onclick = () => rot(-90); $('#orr', el).onclick = () => rot(90);
  $('#oa', el).onclick = () => { const all = grid.pages.every(p => p.sel); grid.pages.forEach(p => p.sel = !all); grid.redraw(); };
  $('#od', el).onclick = () => { const keep = grid.pages.filter(p => !p.sel); if (keep.length === grid.pages.length) return E.toast('Select pages to delete first'); if (!keep.length) return E.toast('A PDF needs at least one page'); grid.pages.splice(0, grid.pages.length, ...keep); grid.redraw(); };
  const build = async only => { const { PDFDocument, degrees } = await lib(); const src = await loadDoc(file); const o = await PDFDocument.create(); const list = only ? grid.pages.filter(p => p.sel) : grid.pages; if (!list.length) throw new Error('Select pages first.'); const cp = await o.copyPages(src, list.map(p => p.src)); cp.forEach((pg, i) => { if (list[i].rot) pg.setRotation(degrees((pg.getRotation().angle + list[i].rot) % 360)); o.addPage(pg); }); return o; };
  $('#os', el).onclick = async () => { const b = $('#os', el); busy(b, true, 'Saving'); $('#oe', el).textContent = ''; try { await savePdf(await build(false), base(file.name) + '_edited.pdf'); } catch (e) { $('#oe', el).textContent = e.message; } finally { busy(b, false); } };
  $('#ox', el).onclick = async () => { const b = $('#ox', el); busy(b, true, 'Extracting'); $('#oe', el).textContent = ''; try { await savePdf(await build(true), base(file.name) + '_extract.pdf'); } catch (e) { $('#oe', el).textContent = e.message; } finally { busy(b, false); } };
};
P('pdf-organize', 'Organise pages', 'Reorder, rotate, delete and extract pages visually', 'ti-layout-grid', organise('Rearrange pages, rotate, delete or pull out a selection.'), 'reorder sort arrange');
P('pdf-rotate', 'Rotate pages', 'Turn some or all pages 90° at a time', 'ti-rotate-clockwise', organise('Select pages (or none for all), then rotate.'), 'turn orientation landscape');
P('pdf-delete', 'Delete pages', 'Remove pages you don’t need', 'ti-file-minus', organise('Select the pages to remove, tap Delete, then Save.'), 'remove pages');
P('pdf-extract', 'Extract pages', 'Pull selected pages into a new PDF', 'ti-file-export', organise('Select the pages you want, then Extract selected.'), 'select pages subset');

/* ---------- Images to PDF ---------- */
P('img-pdf', 'Images to PDF', 'Photos or scans into one PDF, A4/Letter/fit', 'ti-photo', el => {
  let files = [];
  el.innerHTML = `<div id="iz"></div><div class="files" id="il" style="margin-top:12px"></div><div id="iw" class="stack hide" style="margin-top:12px"><div class="grid2"><div class="field"><label class="lb" for="ips">Page size</label><select class="inp" id="ips"><option value="a4">A4</option><option value="letter">Letter</option><option value="fit">Fit to image</option></select></div><div class="field"><label class="lb" for="imr">Margin (mm)</label><input class="inp" id="imr" type="number" value="10"></div></div><button class="btn pri" id="ig"><i class="ti ti-file-type-pdf"></i>Create PDF</button><p class="err" id="ie"></p></div>`;
  const draw = () => { $('#il', el).innerHTML = files.map((f, i) => `<div class="file"><img src="${URL.createObjectURL(f)}" alt="" style="width:44px;height:44px;object-fit:cover;border-radius:8px"><span class="tx"><b>${esc(f.name)}</b><small>${E.bytes(f.size)}</small></span><button class="ib" data-u="${i}" aria-label="Move up"><i class="ti ti-arrow-up"></i></button><button class="ib" data-x="${i}" aria-label="Remove"><i class="ti ti-x"></i></button></div>`).join(''); $('#iw', el).classList.toggle('hide', !files.length); };
  E.dropzone($('#iz', el), { accept: 'image/*', label: 'Choose photos or scans' }, f => { files.push(...f.filter(x => x.type.startsWith('image/'))); draw(); });
  $('#il', el).onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x !== undefined) files.splice(+b.dataset.x, 1); else { const i = +b.dataset.u; if (i > 0) [files[i - 1], files[i]] = [files[i], files[i - 1]]; } draw(); };
  $('#ig', el).onclick = async () => { const b = $('#ig', el); busy(b, true, 'Building'); $('#ie', el).textContent = ''; try { const { PDFDocument } = await lib(); const d = await PDFDocument.create(); const sz = $('#ips', el).value, mm = Math.max(0, +$('#imr', el).value || 0) * 2.8346;
    for (const f of files) { const bmp = await createImageBitmap(f); const c = document.createElement('canvas'); const s = Math.min(1, 2400 / Math.max(bmp.width, bmp.height)); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bmp, 0, 0, c.width, c.height); const jb = await new Promise(r => c.toBlob(r, 'image/jpeg', .88)); const img = await d.embedJpg(await jb.arrayBuffer());
      let W, H; if (sz === 'fit') { W = img.width * .75 + mm * 2; H = img.height * .75 + mm * 2; } else { [W, H] = sz === 'a4' ? [595.28, 841.89] : [612, 792]; if (img.width > img.height) [W, H] = [H, W]; }
      const pg = d.addPage([W, H]); const r = Math.min((W - mm * 2) / img.width, (H - mm * 2) / img.height); const w = img.width * r, h = img.height * r; pg.drawImage(img, { x: (W - w) / 2, y: (H - h) / 2, width: w, height: h }); }
    await savePdf(d, 'images-' + E.today() + '.pdf'); } catch (e) { $('#ie', el).textContent = e.message; } finally { busy(b, false); } };
}, 'jpg png photo scan convert');

/* ---------- PDF to images ---------- */
P('pdf-img', 'PDF to images', 'Every page as PNG or JPG', 'ti-photo-down', el => {
  let file;
  el.innerHTML = `<div id="pz"></div><div id="pw" class="stack hide" style="margin-top:12px"><div class="grid2"><div class="field"><label class="lb" for="pf">Format</label><select class="inp" id="pf"><option value="image/png">PNG</option><option value="image/jpeg">JPG</option></select></div><div class="field"><label class="lb" for="pd">Resolution</label><select class="inp" id="pd"><option value="1.5">Screen (108 dpi)</option><option value="2.083" selected>Standard (150 dpi)</option><option value="4.167">High (300 dpi)</option></select></div></div><button class="btn pri" id="pg"><i class="ti ti-photo-down"></i>Convert</button><p class="mut small" id="pp"></p></div>`;
  E.dropzone($('#pz', el), { accept: 'application/pdf,.pdf', multiple: false, label: 'Choose a PDF' }, f => { file = f[0]; $('#pw', el).classList.remove('hide'); $('#pp', el).textContent = file.name; });
  $('#pg', el).onclick = async () => { const b = $('#pg', el); busy(b, true, 'Rendering'); try { const lib2 = await pjs(); const doc = await lib2.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise; const fmt = $('#pf', el).value, sc = +$('#pd', el).value, ext = fmt === 'image/png' ? 'png' : 'jpg'; await E.loadScript('vendor/jszip.min.js'); const zp = new JSZip(); let one;
    for (let i = 1; i <= doc.numPages; i++) { $('#pp', el).textContent = `Page ${i} of ${doc.numPages}…`; const p = await doc.getPage(i); const vp = p.getViewport({ scale: sc }); const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); await p.render({ canvasContext: x, viewport: vp }).promise; const bl = await new Promise(r => c.toBlob(r, fmt, .9)); one = bl; zp.file(`${base(file.name)}_p${String(i).padStart(3, '0')}.${ext}`, bl); }
    $('#pp', el).textContent = `${doc.numPages} pages converted.`; if (doc.numPages === 1) await E.save(one, `${base(file.name)}.${ext}`); else await E.save(await zp.generateAsync({ type: 'blob' }), base(file.name) + '_images.zip'); } catch (e) { $('#pp', el).textContent = e.message; } finally { busy(b, false); } };
}, 'png jpg export convert');

/* ---------- Compress ---------- */
P('pdf-compress', 'Compress PDF', 'Shrink scans and image-heavy PDFs', 'ti-file-zip', el => {
  let file;
  el.innerHTML = `<div id="cz"></div><div id="cw" class="stack hide" style="margin-top:12px"><div class="file"><i class="ti ti-file-type-pdf"></i><span class="tx"><b id="cn"></b><small id="cs"></small></span></div>
  <div class="seg" id="cl"><button aria-pressed="false" data-q="light">Light</button><button aria-pressed="true" data-q="med">Balanced</button><button aria-pressed="false" data-q="strong">Strong</button></div>
  <p class="mut small" style="margin:0">Pages are re-drawn as images, so text becomes non-selectable. Best for scans and photos. Light mode keeps text by only repacking the file.</p>
  <button class="btn pri" id="cg"><i class="ti ti-file-zip"></i>Compress</button><div class="grid2" id="cr"></div></div>`;
  let q = 'med';
  $('#cl', el).onclick = e => { const b = e.target.closest('[data-q]'); if (!b) return; q = b.dataset.q; $$('#cl button', el).forEach(x => x.setAttribute('aria-pressed', x === b)); };
  E.dropzone($('#cz', el), { accept: 'application/pdf,.pdf', multiple: false, label: 'Choose a PDF' }, f => { file = f[0]; $('#cn', el).textContent = file.name; $('#cs', el).textContent = E.bytes(file.size); $('#cw', el).classList.remove('hide'); $('#cr', el).innerHTML = ''; });
  $('#cg', el).onclick = async () => { const b = $('#cg', el); busy(b, true, 'Compressing'); try { const { PDFDocument } = await lib(); let bytes;
    if (q === 'light') { const d = await loadDoc(file); bytes = await d.save({ useObjectStreams: true }); }
    else { const [sc, jq] = q === 'med' ? [1.6, .62] : [1.15, .45]; const lib2 = await pjs(); const src = await lib2.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise; const out = await PDFDocument.create();
      for (let i = 1; i <= src.numPages; i++) { b.innerHTML = `<span class="dots"><i></i><i></i><i></i></span>Page ${i}/${src.numPages}`; const p = await src.getPage(i); const v1 = p.getViewport({ scale: 1 }), vp = p.getViewport({ scale: sc }); const c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); await p.render({ canvasContext: x, viewport: vp }).promise; const jb = await new Promise(r => c.toBlob(r, 'image/jpeg', jq)); const img = await out.embedJpg(await jb.arrayBuffer()); const pg = out.addPage([v1.width, v1.height]); pg.drawImage(img, { x: 0, y: 0, width: v1.width, height: v1.height }); }
      bytes = await out.save({ useObjectStreams: true }); }
    const saved = 1 - bytes.length / file.size; $('#cr', el).innerHTML = `<div class="stat"><span>Before</span><b>${E.bytes(file.size)}</b></div><div class="stat"><span>After</span><b>${E.bytes(bytes.length)} (${saved > 0 ? '−' + Math.round(saved * 100) + '%' : 'no gain'})</b></div>`;
    if (saved > 0) await E.save(new Blob([bytes], { type: 'application/pdf' }), base(file.name) + '_compressed.pdf'); else E.toast('Already compact — try a stronger level'); } catch (e) { E.toast(e.message); } finally { busy(b, false); } };
}, 'reduce size smaller shrink');

/* ---------- Page numbers & watermark ---------- */
const stamp = (kind) => el => {
  let file;
  const isNum = kind === 'num';
  el.innerHTML = `<div id="wz"></div><div id="ww" class="stack hide" style="margin-top:12px"><div class="file"><i class="ti ti-file-type-pdf"></i><span class="tx"><b id="wn"></b><small id="wc"></small></span></div>
  ${isNum ? `<div class="grid2"><div class="field"><label class="lb" for="np">Position</label><select class="inp" id="np"><option value="bc">Bottom centre</option><option value="br">Bottom right</option><option value="bl">Bottom left</option><option value="tr">Top right</option></select></div><div class="field"><label class="lb" for="nf">Format</label><select class="inp" id="nf"><option value="n">1</option><option value="nofm">Page 1 of N</option><option value="dash">- 1 -</option></select></div><div class="field"><label class="lb" for="ns">Start at</label><input class="inp" id="ns" type="number" value="1"></div><div class="field"><label class="lb" for="nz">Font size</label><input class="inp" id="nz" type="number" value="10"></div></div>`
  : `<div class="field"><label class="lb" for="wt">Watermark text</label><input class="inp" id="wt" value="CONFIDENTIAL"></div><div class="grid2"><div class="field"><label class="lb" for="wo">Opacity <b id="wov">18</b>%</label><input type="range" id="wo" min="5" max="60" value="18"></div><div class="field"><label class="lb" for="ws">Size</label><input class="inp" id="ws" type="number" value="64"></div><div class="field"><label class="lb" for="wcol">Colour</label><input type="color" id="wcol" value="#c0392b" style="height:46px;width:100%;border:0;background:none"></div><div class="field"><label class="lb" for="wa">Angle</label><select class="inp" id="wa"><option value="45">Diagonal</option><option value="0">Horizontal</option></select></div></div>`}
  <button class="btn pri" id="wg"><i class="ti ti-stamp"></i>Apply</button><p class="err" id="we"></p></div>`;
  E.dropzone($('#wz', el), { accept: 'application/pdf,.pdf', multiple: false, label: 'Choose a PDF' }, f => { file = f[0]; $('#wn', el).textContent = file.name; $('#wc', el).textContent = E.bytes(file.size); $('#ww', el).classList.remove('hide'); });
  if (!isNum) $('#wo', el).oninput = e => $('#wov', el).textContent = e.target.value;
  $('#wg', el).onclick = async () => { const b = $('#wg', el); busy(b, true); $('#we', el).textContent = ''; try { const { StandardFonts, rgb, degrees } = await lib(); const d = await loadDoc(file); const font = await d.embedFont(isNum ? StandardFonts.Helvetica : StandardFonts.HelveticaBold); const pages = d.getPages(), N = pages.length;
    pages.forEach((p, i) => { const { width: W, height: H } = p.getSize();
      if (isNum) { const n = (+$('#ns', el).value || 1) + i, f = $('#nf', el).value, txt = f === 'nofm' ? `Page ${n} of ${N + (+$('#ns', el).value || 1) - 1}` : f === 'dash' ? `- ${n} -` : String(n); const sz = +$('#nz', el).value || 10, tw = font.widthOfTextAtSize(txt, sz), pos = $('#np', el).value; const x = pos === 'bc' ? (W - tw) / 2 : pos === 'bl' ? 36 : W - 36 - tw; const y = pos === 'tr' ? H - 30 : 22; p.drawText(txt, { x, y, size: sz, font, color: rgb(.25, .25, .25) }); }
      else { const t = $('#wt', el).value || 'DRAFT', sz = +$('#ws', el).value || 64, hx = $('#wcol', el).value, c = rgb(parseInt(hx.slice(1, 3), 16) / 255, parseInt(hx.slice(3, 5), 16) / 255, parseInt(hx.slice(5, 7), 16) / 255), a = +$('#wa', el).value, tw = font.widthOfTextAtSize(t, sz), r = a * Math.PI / 180; p.drawText(t, { x: W / 2 - Math.cos(r) * tw / 2 + Math.sin(r) * sz / 3, y: H / 2 - Math.sin(r) * tw / 2 - Math.cos(r) * sz / 3, size: sz, font, color: c, opacity: +$('#wo', el).value / 100, rotate: degrees(a) }); } });
    await savePdf(d, base(file.name) + (isNum ? '_numbered.pdf' : '_watermarked.pdf')); } catch (e) { $('#we', el).textContent = e.message; } finally { busy(b, false); } };
};
P('pdf-number', 'Add page numbers', 'Number pages with position and format options', 'ti-list-numbers', stamp('num'), 'pagination footer');
P('pdf-watermark', 'Watermark', 'Stamp text like CONFIDENTIAL or DRAFT on every page', 'ti-stamp', stamp('wm'), 'stamp draft confidential');

/* ---------- Sign ---------- */
P('pdf-sign', 'Sign PDF', 'Draw your signature and place it on any page', 'ti-signature', el => {
  let file, pdfDoc, pageIdx = 0, place = null, sigBlob = null;
  el.innerHTML = `<div id="gz"></div><div id="gw" class="stack hide" style="margin-top:12px">
  <b>1 · Draw your signature</b><canvas id="gs" width="900" height="300" style="width:100%;height:150px;background:#fff;border-radius:12px;border:1px solid var(--line);touch-action:none"></canvas><div class="row"><button class="btn sm" id="gc">Clear</button><input type="color" id="gcol" value="#0b2a6b" aria-label="Ink colour" style="width:44px;height:36px;border:0;background:none"><span class="mut small">Saved on this device for next time</span></div>
  <b>2 · Tap where it goes</b><div class="row"><button class="ib" id="gp" aria-label="Previous page"><i class="ti ti-chevron-left"></i></button><span class="mut small" id="gpi"></span><button class="ib" id="gn" aria-label="Next page"><i class="ti ti-chevron-right"></i></button><div class="field" style="flex:1;min-width:140px"><label class="lb" for="gsz">Signature width <b id="gszv">30</b>%</label><input type="range" id="gsz" min="10" max="70" value="30"></div></div>
  <div style="position:relative;width:100%;max-width:520px;margin:0 auto" id="gbox"><canvas id="gpv" style="width:100%;height:auto;display:block;border-radius:8px;box-shadow:0 1px 6px rgba(0,0,0,.2);background:#fff;cursor:crosshair"></canvas><img id="gimg" alt="" style="position:absolute;pointer-events:none;display:none"></div>
  <button class="btn pri" id="gg"><i class="ti ti-signature"></i>Sign and save</button><p class="err" id="ge"></p></div>`;
  const sc = $('#gs', el), sx = sc.getContext('2d'); let drawing = false, has = false;
  const prev = E.store.get('sig', null); if (prev) { const im = new Image(); im.onload = () => { sx.drawImage(im, 0, 0); has = true; mk(); }; im.src = prev; }
  const pt = e => { const r = sc.getBoundingClientRect(); return [(e.clientX - r.left) * sc.width / r.width, (e.clientY - r.top) * sc.height / r.height]; };
  sc.onpointerdown = e => { drawing = true; sc.setPointerCapture(e.pointerId); const [x, y] = pt(e); sx.beginPath(); sx.moveTo(x, y); sx.lineWidth = 5; sx.lineCap = sx.lineJoin = 'round'; sx.strokeStyle = $('#gcol', el).value; };
  sc.onpointermove = e => { if (!drawing) return; const [x, y] = pt(e); sx.lineTo(x, y); sx.stroke(); has = true; };
  sc.onpointerup = () => { drawing = false; mk(); try { E.store.set('sig', sc.toDataURL('image/png')); } catch (e) {} };
  $('#gc', el).onclick = () => { sx.clearRect(0, 0, sc.width, sc.height); has = false; sigBlob = null; E.store.del('sig'); $('#gimg', el).style.display = 'none'; };
  const mk = () => { if (!has) return; const d = sx.getImageData(0, 0, sc.width, sc.height).data; let x0 = sc.width, y0 = sc.height, x1 = 0, y1 = 0; for (let y = 0; y < sc.height; y += 2) for (let x = 0; x < sc.width; x += 2) if (d[(y * sc.width + x) * 4 + 3] > 10) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } if (x1 <= x0) return; const c = document.createElement('canvas'); c.width = x1 - x0 + 12; c.height = y1 - y0 + 12; c.getContext('2d').drawImage(sc, x0 - 6, y0 - 6, c.width, c.height, 0, 0, c.width, c.height); c.toBlob(b => { sigBlob = b; $('#gimg', el).src = URL.createObjectURL(b); posImg(); }, 'image/png'); };
  const posImg = () => { if (!place || !sigBlob) return; const im = $('#gimg', el), box = $('#gpv', el); const w = box.clientWidth * (+$('#gsz', el).value / 100); im.style.width = w + 'px'; im.style.left = (place[0] * box.clientWidth - w / 2) + 'px'; im.style.top = (place[1] * box.clientHeight - (w * (im.naturalHeight / im.naturalWidth || .33)) / 2) + 'px'; im.style.display = ''; };
  $('#gsz', el).oninput = e => { $('#gszv', el).textContent = e.target.value; posImg(); };
  const render = async () => { const p = await pdfDoc.getPage(pageIdx + 1); const vp0 = p.getViewport({ scale: 1 }); const vp = p.getViewport({ scale: 1100 / vp0.width }); const c = $('#gpv', el); c.width = vp.width; c.height = vp.height; await p.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; $('#gpi', el).textContent = `Page ${pageIdx + 1} of ${pdfDoc.numPages}`; place = null; $('#gimg', el).style.display = 'none'; };
  $('#gpv', el).onclick = e => { const r = e.target.getBoundingClientRect(); place = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; if (!sigBlob) return E.toast('Draw your signature first'); posImg(); };
  $('#gp', el).onclick = () => { if (pageIdx > 0) { pageIdx--; render(); } }; $('#gn', el).onclick = () => { if (pageIdx < pdfDoc.numPages - 1) { pageIdx++; render(); } };
  E.dropzone($('#gz', el), { accept: 'application/pdf,.pdf', multiple: false, label: 'Choose a PDF to sign' }, async f => { file = f[0]; const lib2 = await pjs(); pdfDoc = await lib2.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise; pageIdx = pdfDoc.numPages - 1; $('#gw', el).classList.remove('hide'); render(); });
  $('#gg', el).onclick = async () => { $('#ge', el).textContent = ''; if (!sigBlob) { $('#ge', el).textContent = 'Draw your signature first.'; return; } if (!place) { $('#ge', el).textContent = 'Tap the page where the signature goes.'; return; } const b = $('#gg', el); busy(b, true, 'Signing');
    try { const d = await loadDoc(file); const png = await d.embedPng(await sigBlob.arrayBuffer()); const pg = d.getPage(pageIdx); const { width: W, height: H } = pg.getSize(); const rot = pg.getRotation().angle % 360; if (rot) E.toast('Rotated page — check placement'); const w = W * (+$('#gsz', el).value / 100), h = w * png.height / png.width; pg.drawImage(png, { x: place[0] * W - w / 2, y: H - place[1] * H - h / 2, width: w, height: h }); await savePdf(d, base(file.name) + '_signed.pdf'); } catch (e) { $('#ge', el).textContent = e.message; } finally { busy(b, false); } };
}, 'signature esign autograph');

/* ---------- Text & info ---------- */
P('pdf-text', 'PDF to text', 'Extract all text — copy, save, or ask AI', 'ti-file-text', el => {
  let file, text = '';
  el.innerHTML = `<div id="tz"></div><div id="tw" class="stack hide" style="margin-top:12px"><div class="row"><button class="btn sm" id="tc"><i class="ti ti-copy"></i>Copy</button><button class="btn sm" id="ts"><i class="ti ti-download"></i>Save .txt</button><button class="btn sm acc" id="ta"><i class="ti ti-message-circle-2"></i>Ask AI about it</button><span class="mut small" id="ti2"></span></div><div class="pre" id="to"></div></div>`;
  E.dropzone($('#tz', el), { accept: 'application/pdf,.pdf', multiple: false, label: 'Choose a PDF' }, async f => { file = f[0]; $('#tw', el).classList.remove('hide'); $('#to', el).textContent = 'Reading…'; try { text = await E.pdfText(file, 500); $('#to', el).textContent = text.trim() || 'No text found — this may be a scanned image. Ask Claude to read it instead.'; $('#ti2', el).textContent = (text.match(/\S+/g) || []).length + ' words'; } catch (e) { $('#to', el).textContent = e.message; } });
  $('#tc', el).onclick = () => E.copy(text); $('#ts', el).onclick = () => E.save(new Blob([text], { type: 'text/plain' }), base(file.name) + '.txt');
  $('#ta', el).onclick = async () => { const a = await E.ai.readAttachment(file); E.chatStart('', false, { atts: [a] }); };
}, 'extract copy ocr read');
P('pdf-info', 'PDF info and metadata', 'Pages, sizes, and edit or strip metadata', 'ti-info-square', el => {
  let file, doc;
  el.innerHTML = `<div id="fz"></div><div id="fw" class="stack hide" style="margin-top:12px"><div class="grid2" id="fs"></div><div class="grid2">${['Title', 'Author', 'Subject', 'Keywords', 'Creator', 'Producer'].map(k => `<div class="field"><label class="lb" for="m${k}">${k}</label><input class="inp" id="m${k}"></div>`).join('')}</div><div class="row"><button class="btn pri" id="fsv">Save with metadata</button><button class="btn" id="fx">Strip all metadata</button></div><p class="err" id="fe"></p></div>`;
  E.dropzone($('#fz', el), { accept: 'application/pdf,.pdf', multiple: false, label: 'Choose a PDF' }, async f => { file = f[0]; try { doc = await loadDoc(file); const p = doc.getPage(0).getSize(); const mm = v => Math.round(v / 2.8346); $('#fs', el).innerHTML = `<div class="stat"><span>Pages</span><b>${doc.getPageCount()}</b></div><div class="stat"><span>File size</span><b>${E.bytes(file.size)}</b></div><div class="stat"><span>Page 1 size</span><b>${mm(p.width)} × ${mm(p.height)} mm</b></div><div class="stat"><span>Created</span><b>${esc(doc.getCreationDate() ? doc.getCreationDate().toLocaleDateString() : '—')}</b></div>`;
    $('#mTitle', el).value = doc.getTitle() || ''; $('#mAuthor', el).value = doc.getAuthor() || ''; $('#mSubject', el).value = doc.getSubject() || ''; $('#mKeywords', el).value = doc.getKeywords() || ''; $('#mCreator', el).value = doc.getCreator() || ''; $('#mProducer', el).value = doc.getProducer() || ''; $('#fw', el).classList.remove('hide'); } catch (e) { E.toast(e.message); } });
  $('#fsv', el).onclick = async () => { doc.setTitle($('#mTitle', el).value); doc.setAuthor($('#mAuthor', el).value); doc.setSubject($('#mSubject', el).value); doc.setKeywords($('#mKeywords', el).value.split(',').map(s => s.trim()).filter(Boolean)); doc.setCreator($('#mCreator', el).value); doc.setProducer($('#mProducer', el).value); await savePdf(doc, base(file.name) + '_meta.pdf'); };
  $('#fx', el).onclick = async () => { ['setTitle', 'setAuthor', 'setSubject', 'setCreator', 'setProducer'].forEach(f => doc[f]('')); doc.setKeywords([]); await savePdf(doc, base(file.name) + '_clean.pdf'); };
}, 'properties author title metadata');
})();
