# Prerna Arora — personal research website: design

## Intent
A clean, professional one-page site for Dr. Prerna Arora (virologist, Staff Scientist at TiHo Hannover).
Audience: professional contacts — prize committees, hiring panels, collaborators. In about a minute a
visitor should grasp what she studies, how strong her record is, and how to reach her.

## Goals
- Present research, publications, awards and career clearly and credibly.
- One distinctive visualization: the **variant escape tree** — SARS-CoV-2 lineages she characterised,
  each linked to her paper and its finding.
- Easy to maintain: all content in one data file.

## Non-goals (v1)
- German version, blog, CMS, 3D spike model, decoy-particle animation (later rounds).

## Anti-goals
- No invented numbers: escape categories come from paper titles/abstracts only.
- No private contact data (home address, personal phone, personal Gmail) on the page.
- No gimmicks that slow the page or hide the content.

## Sources
- Publication list (Oct 2026): 38 peer-reviewed papers — 1 corresponding, 22 first/shared-first, 15 co-author.
  Source of truth for papers. Google Scholar only for citation metrics (3,222+ citations, h 22, i10 31).
- CV (GfV 3R prize) and Lebenslauf: positions, education, awards, methods, languages.

## Approaches considered
- **A. Hand-built single page (chosen):** HTML/CSS/JS, D3 for the tree, content in `data.js`. Free hosting
  (GitHub Pages), no build step.
- B. Astro static site: multi-page, build step — more than a one-page profile needs.
- C. Squarespace/Wix: easy editing, but no custom visualizations.

## Page structure
1. Hero — name, role, one-line research statement, portrait, links (email, LinkedIn, Scholar, CV).
2. Numbers strip — 38 papers · 22 first-author · h-index 22 · 3,200+ citations.
3. Variant escape tree — chronological lineage tree; node colour = finding (strong escape / partial /
   no increase / entry & mechanism); click → finding + paper.
4. Research themes — SARS-CoV-2 variants; influenza DIPs; H5N1 & organoids; animal-free (3R) models.
5. Publications — selected highlights, then full list filterable by role, topic, year.
6. Career path — timeline GITAM → Flensburg → MPI Magdeburg → RIZ → DPZ → TiHo, awards in place.
7. Awards.
8. Gallery — placeholders until photos arrive.
9. Contact — work email + LinkedIn.

## Builder's calls
Typography, palette, illustrations, exact tree layout, finding categories per paper (from titles).
English only. Placeholders clearly marked for portrait, photos, CV PDF.

## Round 2: interactive additions (Dec 2026)
- **Time slider + play** on the tree. Nodes sit at the first month a lineage was sequenced; a bar runs to
  her first paper on it. Lineages without enough open data (A.30, AY group) keep an estimated position and get no bar.
- **Spike mutation strip** under the tree: spike changes present in >= 75% of a lineage's sequences, grouped
  by domain, with the residues her papers study (484, 614, 655, S1/S2, 969) marked.
- **"How a virus gets in"** scroll explainer: Dock, Prime, Activate, Fuse, Block, with her papers on each step.
- Data: `tools/fetch-meta.mjs` writes `js/meta.js` from Crossref (DOIs, publication months) and
  LAPIS/CoV-Spectrum open data (lineage dates, spike mutations). Re-run to refresh; this is the basis for
  the planned weekly update job.
