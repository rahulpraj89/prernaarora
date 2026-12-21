/* Spike mutation strip: the 1,273-residue spike protein as a bar, with the changes
   a lineage carries (vs. the original Wuhan-Hu-1 spike) marked on it.
   Mutations come from META.lineages (open sequence data, >= 75% of sequences). */

const SPIKE_LEN = 1273;
// Approximate domain boundaries (residue numbers)
const SPIKE_DOMAINS = [
  { name: 'NTD', from: 14, to: 305, cls: 'ntd', note: 'N-terminal domain' },
  { name: 'RBD', from: 319, to: 541, cls: 'rbd', note: 'Receptor-binding domain: grips ACE2, main antibody target' },
  { name: 'FP', from: 788, to: 806, cls: 'fp', note: 'Fusion peptide' },
  { name: 'HR1', from: 912, to: 984, cls: 'hr', note: 'Heptad repeat 1' },
  { name: 'HR2', from: 1163, to: 1213, cls: 'hr', note: 'Heptad repeat 2' },
  { name: 'TM', from: 1214, to: 1237, cls: 'tm', note: 'Transmembrane anchor' },
];
// Residues and sites my own papers focus on
const SPIKE_STUDIED = [
  { pos: 484, label: '484', paper: 'E484D: ACE2-independent entry' },
  { pos: 614, label: '614', paper: 'D614G and transmission' },
  { pos: 655, label: '655', paper: 'Residue 655: entry pathway choice', row: 1 },
  { pos: 683, label: 'S1/S2', paper: 'S1/S2 cleavage-site polymorphisms' },
  { pos: 969, label: '969', paper: 'Residue 969: entry pathway choice' },
];

function spikeRegion(pos) {
  const d = SPIKE_DOMAINS.find((d) => pos >= d.from && pos <= d.to);
  if (d) return d.name;
  if (pos >= 672 && pos <= 709) return 'S1/S2 site';
  return pos < 686 ? 'Other S1' : 'Other S2';
}

function renderSpike(host, variant) {
  const lineages = variant ? (variant.lineages || []) : [];
  let active = lineages.find((n) => META.lineages[n] && META.lineages[n].spike.length) || null;

  function draw() {
    const W = 760, L = 20, R = 20, BAR_Y = 54, BAR_H = 18;
    const sx = (p) => L + (p / SPIKE_LEN) * (W - L - R);
    const data = active ? META.lineages[active] : null;
    const muts = data ? data.spike : [];

    const tabs = lineages.length > 1 ? `<div class="spike-tabs" role="tablist">${lineages.map((n) => {
      const ok = META.lineages[n] && META.lineages[n].spike.length;
      return `<button type="button" role="tab" class="chip" data-l="${n}" aria-selected="${n === active}" aria-pressed="${n === active}" ${ok ? '' : 'disabled'}>${n}</button>`;
    }).join('')}</div>` : '';

    let svg = `<svg viewBox="0 0 ${W} 140" class="spike-svg" role="img" aria-label="Spike protein${active ? ' mutations in ' + active : ''}">`;
    svg += `<rect x="${sx(1)}" y="${BAR_Y}" width="${sx(SPIKE_LEN) - sx(1)}" height="${BAR_H}" rx="4" class="spike-base"/>`;
    for (const d of SPIKE_DOMAINS) {
      svg += `<rect x="${sx(d.from)}" y="${BAR_Y}" width="${sx(d.to) - sx(d.from)}" height="${BAR_H}" class="dom ${d.cls}"><title>${d.note} (${d.from}–${d.to})</title></rect>`;
      svg += `<text x="${(sx(d.from) + sx(d.to)) / 2}" y="${BAR_Y + 13}" class="dom-label">${d.name}</text>`;
    }
    // S1 / S2 halves
    svg += `<line x1="${sx(685.5)}" x2="${sx(685.5)}" y1="${BAR_Y - 6}" y2="${BAR_Y + BAR_H + 6}" class="cleave"/>`;
    svg += `<text x="${sx(340)}" y="${BAR_Y + BAR_H + 18}" class="half">S1 · attaches</text>`;
    svg += `<text x="${sx(980)}" y="${BAR_Y + BAR_H + 18}" class="half">S2 · fuses</text>`;
    // Mutation ticks
    for (const m of muts) {
      const del = m.to === '-';
      svg += `<g class="mut${del ? ' del' : ''}"><line x1="${sx(m.pos)}" x2="${sx(m.pos)}" y1="${BAR_Y - 4}" y2="${BAR_Y - 18}"/>
        <circle cx="${sx(m.pos)}" cy="${BAR_Y - 22}" r="3.2"/><title>${m.from}${m.pos}${del ? ' deleted' : m.to}</title></g>`;
    }
    // Residues studied in my papers
    for (const s of SPIKE_STUDIED) {
      const hit = muts.some((m) => Math.abs(m.pos - s.pos) <= (s.label === 'S1/S2' ? 3 : 0));
      svg += `<g class="studied${hit ? ' hit' : ''}"><path d="M${sx(s.pos)},${BAR_Y + BAR_H + 24} l-4,7 h8 z"/>
        <text x="${sx(s.pos)}" y="${BAR_Y + BAR_H + 42 + (s.row ? 12 : 0)}">${s.label}</text><title>${s.paper}</title></g>`;
    }
    svg += '</svg>';

    // Grouped list
    const groups = {};
    for (const m of muts) (groups[spikeRegion(m.pos)] ||= []).push(m);
    const order = ['NTD', 'RBD', 'Other S1', 'S1/S2 site', 'FP', 'HR1', 'HR2', 'TM', 'Other S2'];
    const rbd = (groups.RBD || []).length;
    const list = muts.length ? `<p class="spike-summary"><b>${muts.length}</b> spike changes in ${active}${rbd ? `, <b>${rbd}</b> of them in the receptor-binding domain, where most neutralising antibodies bind` : ''}.</p>
      <dl class="spike-groups">${order.filter((g) => groups[g]).map((g) => `<div><dt>${g}</dt><dd>${groups[g]
        .map((m) => `<span class="${m.to === '-' ? 'del' : ''}">${m.from}${m.pos}${m.to === '-' ? 'Δ' : m.to}</span>`).join(' ')}</dd></div>`).join('')}</dl>`
      : `<p class="spike-summary">${variant
        ? (lineages.length ? `Too few open sequences of ${escapeHtml(lineages.join(', '))} to show a reliable mutation profile.` : 'This node groups several sublineages; see the paper for their spike changes.')
        : 'Select a lineage in the tree to see where its spike has changed.'}</p>`;

    host.innerHTML = `<div class="spike-head"><h3>Spike protein${active ? ` · <span>${active}</span>` : ''}</h3>${tabs}</div>
      ${svg}${list}
      <p class="spike-legend"><span class="k-mut"></span>change vs. original virus <span class="k-del"></span>deletion <span class="k-studied"></span>site studied in my papers (filled = changed here)</p>`;
    host.querySelectorAll('.spike-tabs button').forEach((b) => b.addEventListener('click', () => { active = b.dataset.l; draw(); }));
  }
  draw();
}
