(function () {
  const S = window.SITE;
  const $ = (id) => document.getElementById(id);
  const ROLE_LABEL = { first: 'First author', corresponding: 'Corresponding', coauthor: 'Co-author' };

  const authorsHtml = (a) => escapeHtml(a).replace(/Arora P\*?/g, (m) => `<b>${m}</b>`);

  // Numbers
  $('metrics').innerHTML = S.metrics
    .map((m) => `<li><span class="value">${m.value}</span><span class="label">${m.label}</span></li>`).join('');

  // Tree
  const tree = renderTree($('tree'), $('tree-detail'), $('tree-legend'), S.variants, S.papers, {
    onSelect: (v) => renderSpike($('spike'), v),
  });
  renderSpike($('spike'), null);
  initTimeControl(tree, { play: $('tree-play'), slider: $('tree-slider'), date: $('tree-date'), count: $('tree-count') });

  // Entry explainer

  // Highlights: five most-cited first-author papers, plus the newest first-author paper
  const own = S.papers.filter((p) => p.role === 'first');
  const newest = [...own].sort((a, b) => b.year - a.year)[0];
  const top = [...own].sort((a, b) => (b.cites || 0) - (a.cites || 0)).filter((p) => p !== newest).slice(0, 5);
  $('highlights').innerHTML = [...top, newest].map((p) => `
    <li>
      <span class="venue">${escapeHtml(p.venue)} · ${p.year}</span>
      <a href="${paperUrl(p)}" target="_blank" rel="noopener">${escapeHtml(p.title)}</a>
      <span class="meta">${p.shared ? 'Shared first author' : 'First author'}${p.cites ? ` · ${p.cites.toLocaleString('en')} citations` : ' · New'}</span>
    </li>`).join('');

  // Publication list + filters
  const state = { role: 'all', topic: 'all' };
  const chipGroup = (host, key, options) => {
    host.innerHTML = options.map(([v, label]) =>
      `<button type="button" class="chip" data-v="${v}" aria-pressed="${state[key] === v}">${label}</button>`).join('');
    host.addEventListener('click', (e) => {
      const b = e.target.closest('.chip');
      if (!b) return;
      state[key] = b.dataset.v;
      host.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', c === b));
      state.expanded = false;
      renderPubs();
    });
  };
  chipGroup($('role-filter'), 'role', [['all', 'All roles'], ['first', 'First author'], ['corresponding', 'Corresponding'], ['coauthor', 'Co-author']]);
  chipGroup($('topic-filter'), 'topic', [['all', 'All topics'], ['sars2', 'SARS-CoV-2'], ['flu', 'Influenza'], ['other', 'Other']]);


  const sorted = [...S.papers].sort((a, b) => b.year - a.year || (b.cites || 0) - (a.cites || 0));

  const COLLAPSED = 8;
  $('pubs-more').addEventListener('click', () => {
    state.expanded = !state.expanded;
    renderPubs();
    if (!state.expanded) $('pubs').scrollIntoView({ block: 'start' });
  });

  function renderPubs() {
    const list = sorted.filter((p) =>
      (state.role === 'all' || p.role === state.role) &&
      (state.topic === 'all' || p.topic === state.topic));
    const shown = state.expanded ? list : list.slice(0, COLLAPSED);
    $('result-count').textContent = `Showing ${shown.length} of ${list.length}${list.length < S.papers.length ? ` matching (${S.papers.length} in total)` : ''}`;
    $('pubs-more').hidden = list.length <= COLLAPSED;
    $('pubs-more').textContent = state.expanded ? 'Show fewer' : `Show all ${list.length} papers`;
    $('pubs').innerHTML = shown.length ? shown.map((p) => `
      <li>
        <span class="year">${p.year}</span>
        <div>
          <a class="title" href="${paperUrl(p)}" target="_blank" rel="noopener">${escapeHtml(p.title)}</a>
          <div class="authors">${authorsHtml(p.authors)}</div>
          ${p.venue ? `<div class="venue">${escapeHtml(p.venue)}${p.ref ? ' ' + escapeHtml(p.ref) : ''}</div>` : ''}
        </div>
        <div>
          <span class="badge ${p.role}">${ROLE_LABEL[p.role]}</span>
          ${p.cites ? `<span class="cites">${p.cites.toLocaleString('en')} cites</span>` : ''}
        </div>
      </li>`).join('')
      : '<li class="empty">No papers match these filters.</li>';
  }
  renderPubs();

  // Language names roll through each script I speak (Expertise + contact)
  document.querySelectorAll('.roll').forEach((box) => {
    const words = [...box.querySelectorAll('span')];
    const label = box.nextElementSibling?.classList.contains('roll-name') ? box.nextElementSibling : null;
    if (words.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const fit = (w) => { box.style.width = Math.ceil(w.scrollWidth) + 'px'; };
    let i = 0;
    fit(words[0]);
    document.fonts.ready.then(() => fit(words[i]));
    setInterval(() => {
      const cur = words[i];
      i = (i + 1) % words.length;
      const next = words[i];
      fit(next);
      cur.classList.replace('on', 'out');
      next.classList.remove('out');
      void next.offsetWidth;
      next.classList.add('on');
      if (label) {
        label.style.opacity = 0;
        setTimeout(() => { label.textContent = next.dataset.name; label.style.opacity = 1; }, 300);
      }
      setTimeout(() => cur.classList.remove('out'), 650);
    }, 2200);
  });

  // Phone menu
  const menuBtn = $('menu-btn');
  const siteNav = $('site-nav');
  const setMenu = (open) => {
    siteNav.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', open);
    menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  menuBtn.addEventListener('click', () => setMenu(!siteNav.classList.contains('open')));
  siteNav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  // Case-study paper links
  const byId = Object.fromEntries(S.papers.map((p) => [p.id, p]));
  document.querySelectorAll('.case-link[data-paper]').forEach((a) => { a.href = paperUrl(byId[a.dataset.paper]); });

  // Timeline, with awards attached to the step they were won in
  const used = new Set();
  $('timeline').innerHTML = S.career.map((c) => {
    const end = c.end || new Date().getFullYear();
    const awards = S.awards.filter((a) => !used.has(a) && a.year >= c.start && a.year <= end);
    awards.forEach((a) => used.add(a));
    const when = c.end === null ? `${c.start}–now` : c.start === c.end ? `${c.start}` : `${c.start}–${c.end}`;
    return `<li class="${c.end === null ? 'now' : ''}">
      <span class="when">${when}</span>
      <div>
        <h3>${escapeHtml(c.title)}</h3>
        <p class="place">${escapeHtml(c.place)}</p>
        <p class="note">${escapeHtml(c.note)}</p>
        ${awards.map((a) => a.url
          ? `<a class="award" href="${a.url}" target="_blank" rel="noopener">${a.year} · ${escapeHtml(a.title)} ↗</a>`
          : `<span class="award">${a.year} · ${escapeHtml(a.title)}</span>`).join(' ')}
      </div>
    </li>`;
  }).join('');

  // Awards
  $('awards-list').innerHTML = S.awards.map((a) => `
    <li><span class="yr">${a.year}</span><h3>${escapeHtml(a.title)}</h3><p>${escapeHtml(a.by)}</p>
      ${a.url ? `<a class="award-link" href="${a.url}" target="_blank" rel="noopener">Read more ↗</a>` : ''}</li>`).join('');
})();
