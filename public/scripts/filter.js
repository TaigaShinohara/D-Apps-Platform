// Keep search terms in the fragment so they never accompany HTTP requests.
const controls = document.querySelector('[data-filters]');
const prefix = '#filters:';
const readState = () =>
  new URLSearchParams(
    location.hash.startsWith(prefix)
      ? location.hash.slice(prefix.length)
      : (history.state?.filters ?? ''),
  );
function carryFilters(params) {
  const hash = params.size ? prefix + params.toString() : '';
  for (const link of document.querySelectorAll(
    '.language-switch a, .catalog-card-link, .back-link',
  )) {
    const url = new URL(link.href);
    url.hash = hash;
    link.href = url.pathname + url.hash;
  }
  return hash;
}

if (controls) {
  const query = controls.querySelector('input');
  const filters = [...controls.querySelectorAll('select')];
  const cards = [...document.querySelectorAll('[data-entry]')];
  const status = document.querySelector('[data-result-status]');
  const empty = document.querySelector('[data-empty]');
  const paging = document.querySelector('[data-paging]');
  const more = paging?.querySelector('[data-more]');
  const batch = 8;
  let limit = batch;
  const normalize = (text) => text.normalize('NFKC').toLowerCase();
  const texts = cards.map((card) =>
    normalize(card.dataset.search ?? card.textContent),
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
    const matches = [];
    cards.forEach((card, index) => {
      const matched =
        words.every((word) => texts[index].includes(word)) &&
        (!offers[index] ||
          offers[index].some(
            (offer) =>
              (!platform || offer.platform === platform) &&
              (!kind || offer.kind === kind),
          )) &&
        filters.every(
          (select) =>
            select.dataset.key === 'kind' ||
            !select.value ||
            card.dataset[select.dataset.key]?.split(',').includes(select.value),
        );
      if (matched) matches.push(card);
      card.hidden = !matched || (paging && matches.length > limit);
    });
    const count = matches.length;
    const apps = cards[0]?.hasAttribute('data-app-card');
    const ja = document.documentElement.lang === 'ja';
    status.textContent = ja
      ? count + '件'
      : count + ' ' + (apps ? 'app' : 'result') + (count === 1 ? '' : 's');
    if (empty) empty.hidden = count !== 0;
    if (paging) {
      paging.hidden = count === 0;
      more.hidden = limit >= count;
      if (!more.hidden)
        status.textContent += ja
          ? '中 ' + limit + '件を表示'
          : ' · showing ' + limit;
    }
    const params = new URLSearchParams();
    if (query?.value) params.set('q', query.value);
    for (const select of filters)
      if (select.value) params.set(select.dataset.key, select.value);
    if (paging && limit > batch) params.set('limit', limit);
    const hash = carryFilters(params);
    if (hash !== location.hash && (hash || location.hash.startsWith(prefix))) {
      history.replaceState(
        null,
        '',
        location.pathname + location.search + hash,
      );
    }
    return matches;
  }
  function restore() {
    const params = readState();
    if (query) query.value = (params.get('q') ?? '').slice(0, 160);
    for (const select of filters)
      select.value = params.get(select.dataset.key) ?? '';
    for (const select of filters)
      if (select.selectedIndex < 0) select.value = '';
    limit = Math.min(
      Math.ceil(cards.length / batch) * batch,
      Math.max(batch, parseInt(params.get('limit'), 10) || batch),
    );
    apply();
  }
  function update() {
    limit = batch;
    apply();
  }
  paging?.querySelector('[data-top]').addEventListener('click', (event) => {
    event.preventDefault();
    const heading = document.getElementById('content');
    heading.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  });
  more?.addEventListener('click', () => {
    const first = limit;
    limit += batch;
    apply()[first]?.querySelector('.catalog-card-link').focus();
  });
  controls.addEventListener('input', update);
  controls.addEventListener('change', update);
  for (const button of document.querySelectorAll('[data-reset]'))
    button.addEventListener('click', () => {
      query.value = '';
      for (const select of filters) select.value = '';
      update();
      query.focus();
    });
  window.addEventListener('pageshow', restore);
  window.addEventListener('hashchange', () => {
    if (!location.hash || location.hash.startsWith(prefix)) restore();
  });
  controls.hidden = false;
  const results = document.querySelector('[data-results]');
  if (results) results.hidden = false;
  restore();
} else {
  const params = readState();
  carryFilters(params);
  // The acquisition anchor replaces the fragment. Retain filters on reload.
  if (params.size)
    window.addEventListener('hashchange', () => {
      if (!location.hash.startsWith(prefix))
        history.replaceState({ filters: params.toString() }, '');
    });
  const options = [...document.querySelectorAll('.download-option')];
  const deviceWord = params
    .get('q')
    ?.normalize('NFKC')
    .match(/\b(android|iphone|ipad|ios)\b/i)?.[0]
    .toLowerCase();
  const platform =
    params.get('platforms') ||
    { android: 'Android', iphone: 'iPhone', ios: 'iPhone', ipad: 'iPad' }[
      deviceWord
    ] ||
    (/Android/i.test(navigator.userAgent) ? 'Android' : '');
  const kind = params.get('kind');
  const preferred =
    options.find(
      (option) =>
        (!kind || option.dataset.kind === kind) &&
        (!platform || option.dataset.devices.split(' / ').includes(platform)),
    ) || options.find((option) => kind && option.dataset.kind === kind);
  if (preferred && preferred !== options[0]) options[0].before(preferred);
}
