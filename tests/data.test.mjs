import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = readFileSync(new URL('../js/data.js', import.meta.url), 'utf8');
const ctx = { window: {} };
vm.runInNewContext(src, ctx);
const SITE = ctx.window.SITE;

test('has 38 papers', () => {
  assert.equal(SITE.papers.length, 38);
});

test('role counts match the publication list', () => {
  const count = (r) => SITE.papers.filter((p) => p.role === r).length;
  assert.equal(count('corresponding'), 1);
  assert.equal(count('first'), 22);
  assert.equal(count('coauthor'), 15);
});

test('paper ids are unique', () => {
  const ids = SITE.papers.map((p) => p.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('every variant points at an existing paper and parent', () => {
  const paperIds = new Set(SITE.papers.map((p) => p.id));
  const variantIds = new Set(SITE.variants.map((v) => v.id));
  for (const v of SITE.variants) {
    for (const pid of v.papers) assert.ok(paperIds.has(pid), `${v.id} -> missing paper ${pid}`);
    assert.ok(v.parent === null || variantIds.has(v.parent), `${v.id} -> missing parent ${v.parent}`);
    assert.ok(['strong', 'partial', 'none', 'profiled'].includes(v.category), `${v.id} category`);
  }
});

// Private details to keep off the site. They live in tests/private-patterns.txt,
// which is git-ignored so the patterns themselves are never published.
const PRIVATE = (() => {
  try {
    return readFileSync(new URL('./private-patterns.txt', import.meta.url), 'utf8')
      .split('\n').map((l) => l.trim().toLowerCase()).filter(Boolean);
  } catch { return []; }
})();

test('no private contact details anywhere in the site', () => {
  const files = ['../js/data.js', '../index.html', '../cv/industry-cv.html', '../cv/academic-cv.html'].map((f) => {
    try { return readFileSync(new URL(f, import.meta.url), 'utf8'); } catch { return ''; }
  });
  for (const text of files) {
    for (const pat of PRIVATE) assert.ok(!text.toLowerCase().includes(pat), 'private detail found in a published file');
  }
});

const mctx = { window: {} };
vm.runInNewContext(readFileSync(new URL('../js/meta.js', import.meta.url), 'utf8'), mctx);
const META = mctx.window.META;

test('every tree lineage has fetched data', () => {
  for (const v of SITE.variants) for (const n of v.lineages) assert.ok(n in META.lineages, `missing lineage ${n}`);
});

test('every paper in the tree has a publication month', () => {
  for (const v of SITE.variants) for (const pid of v.papers) {
    assert.match(META.papers[pid]?.published || '', /^\d{4}-\d{2}$/, `${pid} has no date`);
  }
});

test('paper DOIs are journal DOIs, not preprints', () => {
  for (const [id, m] of Object.entries(META.papers)) if (m) assert.ok(!/^10\.(1101|21203)\//.test(m.doi), `${id} -> ${m.doi}`);
});

test('a lineage is never placed after her first paper on it', () => {
  const ym = (s) => +s.slice(0, 4) * 12 + +s.slice(5, 7);
  for (const v of SITE.variants) {
    const firsts = v.lineages.map((n) => META.lineages[n]?.first).filter(Boolean).sort();
    if (!firsts.length) continue;
    const pubs = v.papers.map((p) => META.papers[p]?.published).filter(Boolean).sort();
    assert.ok(ym(firsts[0]) <= ym(pubs[0]), `${v.id}: emerged ${firsts[0]} after paper ${pubs[0]}`);
  }
});
