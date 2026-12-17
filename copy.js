/* Studio interactions: SHA-256 copy buttons, live tool launcher, category filters, Ctrl+K focus */
'use strict';
(() => {
  /* 1. SHA-256 copy buttons on release pages */
  document.querySelectorAll('.file button').forEach(button => {
    button.onclick = async () => {
      const code = button.previousElementSibling;
      try {
        await navigator.clipboard.writeText(code.textContent);
        button.textContent = 'Copied';
      } catch {
        window.getSelection().selectAllChildren(code);
        button.textContent = 'Selected';
      }
      setTimeout(() => (button.textContent = 'Copy'), 2200);
    };
  });

  /* 2. Interactive launcher, top search, and category filter pills */
  const topQ = document.getElementById('studio-q');
  const launchQ = document.getElementById('launcher-q');
  const launchGo = document.getElementById('launcher-go');
  const resultsBox = document.getElementById('launcher-results');
  const items = [...document.querySelectorAll('[data-item]')];
  const sections = [...document.querySelectorAll('[data-cat-sec]')];
  const fchips = [...document.querySelectorAll('.fchip')];
  let activeCat = 'all';

  function applyFilter(query) {
    const q = (query || '').trim().toLowerCase();
    const words = q ? q.split(/\s+/) : [];
    const matches = [];

    items.forEach(el => {
      const cat = el.dataset.cat || '';
      const hay = (el.dataset.search || '').toLowerCase();
      const catOk = activeCat === 'all' || cat === activeCat;
      const qOk = !words.length || words.every(w => hay.includes(w));
      const show = catOk && qOk;
      el.classList.toggle('hide', !show);
      if (qOk && q) matches.push(el);
    });

    sections.forEach(sec => {
      const visibleCount = sec.querySelectorAll('[data-item]:not(.hide)').length;
      sec.classList.toggle('hide', visibleCount === 0);
    });

    if (resultsBox) {
      if (!q) {
        resultsBox.classList.add('hide');
        resultsBox.innerHTML = '';
      } else if (!matches.length) {
        resultsBox.classList.remove('hide');
        resultsBox.innerHTML = '<p style="font-size:13px;padding:4px 6px">No matching project. Try <strong>pdf</strong>, <strong>orbit</strong>, <strong>sha256</strong>, <strong>kairo</strong>, or <strong>diff</strong>.</p>';
      } else {
        resultsBox.classList.remove('hide');
        resultsBox.innerHTML = matches.slice(0, 5).map(el => {
          const href = el.dataset.href || '#';
          const title = el.dataset.title || '';
          const sub = el.dataset.sub || '';
          const badge = el.dataset.badge || '';
          return `<a class="launcher-hit" href="${href}"><span><b>${title}</b><small>${sub}</small></span><span class="tag">${badge}</span></a>`;
        }).join('');
      }
    }
  }

  function syncInputs(val, src) {
    if (topQ && src !== topQ) topQ.value = val;
    if (launchQ && src !== launchQ) launchQ.value = val;
    applyFilter(val);
  }

  if (topQ) {
    topQ.addEventListener('input', () => syncInputs(topQ.value, topQ));
    topQ.addEventListener('keydown', e => {
      if (e.key === 'Enter' && resultsBox) {
        const first = resultsBox.querySelector('a');
        if (first) location.href = first.getAttribute('href');
      }
    });
  }

  if (launchQ) {
    launchQ.addEventListener('input', () => syncInputs(launchQ.value, launchQ));
    launchQ.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        const first = (resultsBox && resultsBox.querySelector('a')) || document.querySelector('[data-item]:not(.hide)');
        if (first) {
          const href = first.getAttribute('href') || first.dataset.href;
          if (href) location.href = href;
        }
      }
    });
  }

  if (launchGo) {
    launchGo.addEventListener('click', () => {
      const first = (resultsBox && resultsBox.querySelector('a')) || document.querySelector('[data-item]:not(.hide)');
      if (first) {
        const href = first.getAttribute('href') || first.dataset.href;
        if (href) location.href = href;
      } else if (launchQ) {
        launchQ.focus();
      }
    });
  }

  document.querySelectorAll('[data-starter]').forEach(btn => {
    btn.addEventListener('click', () => {
      const q = btn.dataset.starter || '';
      activeCat = 'all';
      fchips.forEach(c => c.setAttribute('aria-pressed', c.dataset.filter === 'all' ? 'true' : 'false'));
      syncInputs(q, null);
      if (launchQ) launchQ.focus();
    });
  });

  fchips.forEach(chip => {
    chip.addEventListener('click', () => {
      activeCat = chip.dataset.filter || 'all';
      fchips.forEach(c => c.setAttribute('aria-pressed', c === chip ? 'true' : 'false'));
      applyFilter((launchQ && launchQ.value) || (topQ && topQ.value) || '');
    });
  });

  /* Ctrl+K / Cmd+K focuses search/launcher */
  addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      const target = launchQ || topQ;
      if (target) {
        e.preventDefault();
        target.focus();
        target.select();
      }
    } else if (e.key === 'Escape' && ((launchQ && launchQ.value) || (topQ && topQ.value))) {
      syncInputs('', null);
    }
  });
})();
