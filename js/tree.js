/* Variant escape tree: time runs left→right, each lineage on its own row.
   Node position = first month the lineage was sequenced (META, from open sequence data).
   A thin bar under each node runs to the month my first paper on it appeared. */

const CATEGORIES = {
  strong:   { label: 'Escapes antibodies',        color: 'var(--strong)' },
  partial:  { label: 'Partial escape',            color: 'var(--partial)' },
  none:     { label: 'No added escape',           color: 'var(--none)' },
  profiled: { label: 'Entry & neutralisation profiled', color: 'var(--profiled)' },
};
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const META = window.META || { papers: {}, lineages: {} };

/* Link to a paper: its DOI when known, otherwise a Google Scholar title search. */
function paperUrl(p) {
  const m = META.papers[p.id];
  if (p.doi || (m && m.doi)) return 'https://doi.org/' + (p.doi || m.doi);
  return 'https://scholar.google.com/scholar?q=' + encodeURIComponent('"' + p.title + '"');
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/* 'YYYY-MM' -> decimal year at mid-month */
const ymToYear = (s) => (s ? +s.slice(0, 4) + (+s.slice(5, 7) - 1) / 12 + 1 / 24 : null);
const yearToLabel = (t) => {
  const y = Math.floor(t + 1e-6), m = Math.min(11, Math.floor((t - y) * 12 + 1e-6));
  return `${MONTHS[m]} ${y}`;
};
const monthsBetween = (a, b) => Math.round((b - a) * 12);

function renderTree(svg, detail, legend, variants, papers, opts = {}) {
  const NS = 'http://www.w3.org/2000/svg';
  const W = 760, TOP = 44, ROW = 30, LEFT = 24, RIGHT = 150;
  const lanes = Math.max(...variants.map((v) => v.lane)) + 1;
  const H = TOP + lanes * ROW + 10;
  const Y0 = 2020, Y1 = 2025.2;
  const x = (d) => LEFT + ((d - Y0) / (Y1 - Y0)) * (W - LEFT - RIGHT);
  const y = (lane) => TOP + lane * ROW + ROW / 2;
  const byId = Object.fromEntries(variants.map((v) => [v.id, v]));
  const paperById = Object.fromEntries(papers.map((p) => [p.id, p]));
  const pubDate = (pid) => ymToYear(META.papers[pid] && META.papers[pid].published);

  // Emergence (t) and first paper (pub) for every node
  for (const v of variants) {
    const firsts = (v.lineages || []).map((n) => META.lineages[n] && META.lineages[n].first).filter(Boolean).sort();
    v.t = firsts.length ? ymToYear(firsts[0]) : v.date;
    v.measured = firsts.length > 0;
    const pubs = v.papers.map(pubDate).filter(Boolean).sort();
    v.pub = pubs.length ? pubs[0] : null;
  }

  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const el = (tag, attrs, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    (parent || svg).appendChild(n);
    return n;
  };

  // Year axis
  const axis = el('g', { class: 'axis' });
  for (let yr = 2020; yr <= 2025; yr++) {
    el('line', { x1: x(yr), x2: x(yr), y1: TOP - 14, y2: H - 6 }, axis);
    el('text', { x: x(yr) + 4, y: TOP - 20 }, axis).textContent = yr;
  }
  const nowLine = el('line', { class: 'now', x1: 0, x2: 0, y1: TOP - 14, y2: H - 6 });

  // Links
  const linkEls = {};
  const elbow = (a, b) => {
    const px = x(a.t), py = y(a.lane), cx = x(b.t), cy = y(b.lane);
    const r = Math.min(8, Math.abs(cx - px)), s = cy > py ? 1 : -1;
    return `M${px},${py} V${cy - s * r} Q${px},${cy} ${px + r},${cy} H${cx}`;
  };
  const links = el('g', {});
  for (const v of variants) if (v.parent) linkEls[v.id] = el('path', { class: 'link', d: elbow(byId[v.parent], v) }, links);

  // Time-to-paper bars
  const barEls = {};
  const bars = el('g', { class: 'pubbars' });
  for (const v of variants) {
    if (!v.measured || !v.pub || v.pub <= v.t) continue;
    const by = y(v.lane) + 11;
    barEls[v.id] = {
      line: el('line', { x1: x(v.t), x2: x(v.pub), y1: by, y2: by }, bars),
      mark: el('path', { d: `M${x(v.pub)},${by - 4} l4,4 l-4,4 l-4,-4 z` }, bars),
    };
  }

  // Nodes
  const nodeEls = {};
  for (const v of variants) {
    const g = el('g', { class: 'node', tabindex: 0, role: 'button',
      'aria-label': `${v.name}${v.alias ? ' (' + v.alias + ')' : ''}: ${CATEGORIES[v.category].label}` });
    el('circle', { cx: x(v.t), cy: y(v.lane), r: 7, fill: CATEGORIES[v.category].color }, g);
    const t = el('text', { x: x(v.t) + 13, y: y(v.lane) + 4 }, g);
    t.textContent = v.name;
    if (v.alias) el('tspan', { class: 'alias', dx: 6 }, t).textContent = v.alias;
    g.addEventListener('click', () => select(v.id));
    g.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(v.id); }
    });
    nodeEls[v.id] = g;
  }

  // Legend
  legend.innerHTML = Object.values(CATEGORIES)
    .map((c) => `<span><i style="background:${c.color}"></i>${c.label}</span>`).join('') +
    '<span><svg width="26" height="10" aria-hidden="true"><line x1="0" x2="20" y1="5" y2="5" class="legend-bar"/><path d="M22,1 l4,4 l-4,4 l-4,-4 z" class="legend-mark"/></svg>Time until my paper</span>';

  // Detail panel
  const firstAuthored = variants.filter((v) => v.papers.some((id) => paperById[id].role !== 'coauthor')).length;
  const intro = `<h3>${variants.length} lineages</h3>
    <p class="tree-hint">I was first or corresponding author on ${firstAuthored} of them. Press play to watch them appear, or select a lineage to see what we found and the paper behind it.</p>`;
  detail.innerHTML = intro;

  let selected = null;
  function select(id) {
    const v = byId[id];
    selected = id;
    Object.values(nodeEls).forEach((n) => n.classList.remove('selected'));
    Object.values(linkEls).forEach((l) => l.classList.remove('on'));
    nodeEls[id].classList.add('selected');
    for (let cur = v; cur && cur.parent; cur = byId[cur.parent]) linkEls[cur.id].classList.add('on');

    const cat = CATEGORIES[v.category];
    const items = v.papers.map((pid) => {
      const p = paperById[pid];
      const role = p.role === 'first' ? (p.shared ? 'Shared first author' : 'First author')
        : p.role === 'corresponding' ? 'Corresponding author' : 'Co-author';
      const when = META.papers[pid] && META.papers[pid].published;
      return `<li>
        <span class="pd-venue">${escapeHtml(p.venue)} · ${when ? yearToLabel(ymToYear(when)) : p.year}</span>
        <a class="pd-title" href="${paperUrl(p)}" target="_blank" rel="noopener">${escapeHtml(p.title)}</a>
        <span class="badge ${p.role}">${role}</span></li>`;
    }).join('');
    const timing = v.measured && v.pub
      ? `<p class="timing"><b>${yearToLabel(v.t)}</b> first sequenced<br><b>${yearToLabel(v.pub)}</b> first paper, ${monthsBetween(v.t, v.pub)} months later</p>`
      : '';
    detail.innerHTML = `<h3>${escapeHtml(v.name)}</h3>
      ${v.alias ? `<p class="alias">${escapeHtml(v.alias)}</p>` : ''}
      <span class="tag" style="background:${cat.color}">${cat.label}</span>
      <p>${escapeHtml(v.finding)}</p>
      ${timing}
      <ul>${items}</ul>`;
    if (opts.onSelect) opts.onSelect(v);
  }

  // Time control
  const visiblePapers = new Set(variants.flatMap((v) => v.papers));
  function setTime(t, atEnd) {
    for (const v of variants) {
      const future = v.t > t;
      nodeEls[v.id].classList.toggle('future', future);
      if (linkEls[v.id]) linkEls[v.id].classList.toggle('future', future);
      const b = barEls[v.id];
      if (b) {
        b.line.classList.toggle('future', future);
        b.line.setAttribute('x2', x(Math.min(v.pub, Math.max(t, v.t))));
        b.mark.classList.toggle('future', v.pub > t);
      }
    }
    nowLine.setAttribute('x1', x(t)); nowLine.setAttribute('x2', x(t));
    nowLine.classList.toggle('hidden', !!atEnd);
    const lineages = variants.filter((v) => v.t <= t).length;
    const published = [...visiblePapers].filter((pid) => (pubDate(pid) || 9999) <= t).length;
    return { lineages, published, label: yearToLabel(t) };
  }

  return { select, setTime, range: [Y0, 2025.0], get selected() { return selected; } };
}

/* Play button + slider wired to a tree. */
function initTimeControl(tree, els) {
  const [T0, T1] = tree.range;
  const DURATION = 14000;
  let playing = false, raf = null, startAt = 0, from = T0;

  els.slider.min = T0; els.slider.max = T1; els.slider.step = 1 / 12; els.slider.value = T1;

  function show(t) {
    const atEnd = t >= T1 - 1e-6;
    const s = tree.setTime(atEnd ? 9999 : t, atEnd);
    els.date.textContent = atEnd ? 'All years' : s.label;
    els.count.textContent = atEnd ? '' : `${s.lineages} ${s.lineages === 1 ? 'lineage' : 'lineages'} had emerged · ${s.published} of my ${s.published === 1 ? 'paper' : 'papers'} out`;
  }
  function stop() {
    playing = false; cancelAnimationFrame(raf);
    els.play.textContent = 'Play'; els.play.setAttribute('aria-pressed', 'false');
  }
  function frame(now) {
    const t = Math.min(T1, from + ((now - startAt) / DURATION) * (T1 - T0));
    els.slider.value = t; show(t);
    if (t >= T1) return stop();
    raf = requestAnimationFrame(frame);
  }
  els.play.addEventListener('click', () => {
    if (playing) return stop();
    playing = true;
    els.play.textContent = 'Pause'; els.play.setAttribute('aria-pressed', 'true');
    from = +els.slider.value >= T1 - 1e-6 ? T0 : +els.slider.value;
    startAt = performance.now();
    raf = requestAnimationFrame(frame);
  });
  els.slider.addEventListener('input', () => { stop(); show(+els.slider.value); });
  show(T1);
}
