const controls = document.querySelector('[data-filters]');
if (controls) {
  const query = controls.querySelector('input');
  const filters = [...controls.querySelectorAll('select')];
  const cards = [...document.querySelectorAll('[data-entry]')];
  const status = document.querySelector('[data-result-status]');
  const normalize = (text) => text.normalize('NFKC').toLowerCase();
  const texts = cards.map((card) =>
    normalize(card.textContent + ' ' + (card.dataset.search || '')),
  );
  const offers = cards.map((card) =>
    card.dataset.offers ? JSON.parse(card.dataset.offers) : null,
  );
  function apply() {
    const platform = controls.querySelector('[data-platform]')?.value;
    const kind = controls.querySelector('[data-key="kind"]')?.value;
    const words = normalize(query?.value ?? '')
      .trim()
      .split(/\s+/);
    let count = 0;
    cards.forEach((card, index) => {
      card.hidden =
        !words.every((word) => texts[index].includes(word)) ||
        (offers[index] &&
          !offers[index].some(
            (offer) =>
              (!platform || offer.platform === platform) &&
              (!kind || offer.kind === kind),
          )) ||
        filters.some(
          (select) =>
            select.dataset.key !== 'kind' &&
            select.value &&
            !card.dataset[select.dataset.key]
              ?.split(',')
              .includes(select.value),
        );
      if (!card.hidden) count++;
    });
    const apps = cards[0]?.hasAttribute('data-app-card');
    status.textContent =
      document.documentElement.lang === 'ja'
        ? count + '件'
        : count + ' ' + (apps ? 'app' : 'result') + (count === 1 ? '' : 's');
  }
  controls.addEventListener('input', apply);
  controls.addEventListener('change', apply);
  controls.querySelector('[data-reset]')?.addEventListener('click', () => {
    query.value = '';
    for (const select of filters) select.value = '';
    apply();
    query.focus();
  });
  window.addEventListener('pageshow', apply);
  controls.hidden = false;
  apply();
}
