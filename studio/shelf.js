'use strict';
(() => {
  const controls = document.querySelector('#shelf-controls');
  const search = document.querySelector('#search');
  const cards = Array.from(document.querySelectorAll('[data-project-card]'));
  const filters = Array.from(controls.querySelectorAll('[data-filter]'));
  const status = document.querySelector('#results');
  const empty = document.querySelector('#empty');
  const content = new Map(cards.map(card => [card, card.textContent.toLowerCase()]));
  let category = 'all';
  function update() {
    const words = search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    let count = 0;
    for (const card of cards) {
      const visible = (category === 'all' || category === card.dataset.category) &&
        words.every(word => content.get(card).includes(word));
      card.hidden = !visible;
      if (visible) count++;
    }
    status.textContent = count + (count === 1 ? ' project' : ' projects');
    empty.hidden = count !== 0;
  }
  for (const button of filters) button.addEventListener('click', () => {
    category = button.dataset.filter;
    for (const option of filters) option.setAttribute('aria-pressed', String(option === button));
    update();
  });
  search.addEventListener('input', update);
  search.addEventListener('search', update);
  controls.hidden = false;
  update();
})();
