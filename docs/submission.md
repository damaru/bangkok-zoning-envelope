# Submission: Founding Team Engineer, Generalist (General Machines)

**Candidate:** Damarugendra M · damaru@gmail.com
**Assignment:** Bangkok zoning envelope tool (one zone: ย.4), 48 hours, deadline 2026-12-05 04:03:39 UTC

> **DRAFT. Before sharing:**
> - Replace every `TODO(candidate)`. Parts 5–7 must be in your own words and numbers; the drafts below are only prompts built from what is visible in this repo.
> - Make the repo public and deploy, then fill in parts 1–2.
> - Re-check part 3 (d) against the code at submission time.
> - Host this doc somewhere viewable by anyone with the link, and open every link in an incognito window.
> - Never paste the access key into this doc.

---

## 1. Live link

**TODO(candidate):** `https://<project>.vercel.app` (no deploy URL exists yet. Run `npm run build` and deploy `dist/`; `public/data` is served with it.)

Try it:
1. Click **Load demo plot**, or click corners on the map and close the ring.
2. Tick the road edge(s) and set the road width (ROW) to 8, then 10, then 12 m.
3. Switch the building type and the design.

## 2. Repo

**TODO(candidate):** `https://github.com/<you>/bangkok-zoning-envelope` (no git remote is set yet; the repo must be public).

- Start with `docs/architecture.md`.
- Spec, plan and decisions: `docs/specs/`, `docs/plans/`, `docs/decisions.md`.
- Rule sources: `research-docs/` and `docs/data/SOURCES.md`.

---

## 3. One-pager

### (a) What I understood

A Bangkok developer wants to know what fits on a plot before paying an architect: how much floor area, how tall, and what shape. The answer comes from two layers of Thai law:
- **The zone plan** (Bangkok Comprehensive Plan B.E. 2556). Per zone it sets the floor area ratio (FAR), the open space ratio (OSR) and the uses allowed. For condos in ย.2–ย.7, permission depends on building size, road right-of-way width (ROW) and distance to a transit station.
- **Building Control** (Ministerial Regulations 55 and 33). These set road and boundary setbacks by building height, a height limit of 2 × the distance to the far side of the road, open-space minimums, and extra access rules for high-rise (≥ 23 m) and extra-large (≥ 10,000 m²) buildings.

These rules depend on each other. Setbacks depend on height, the allowed height depends on distance from the road, and the allowed size depends on road width. So the "envelope" is a set of stacked volumes, one per height band, not a single number.

### (b) What I did, and why

- **I read the law before writing rules.** My first AI research pass worked from search snippets and found no usable numbers, so I treated every number as unverified. I then had a research agent read the Thai primary texts (BMA2556 Gazette copy, MR55, MR33). It recorded each value with clause, page and Thai quote, and listed what it could *not* verify (`research-docs/bangkok-zoning-data-findings.md`).
- **I chose zone ย.4 (FAR 3, OSR 10 %).** Its condo rule steps with road width: up to 2,000 m² anywhere; 2,000–10,000 m² only on a ROW ≥ 10 m. The ROW ≥ 10 m line matches MR33's high-rise access rule, so changing one input (road width) visibly changes the size class, the setback band and the height. In ย.1–ย.2 condos are banned or capped at 12 m; in ย.8–ย.10 condos are not restricted by road width, so there is less to show.
- **I wrote a spec, then a plan, and had each reviewed before coding.** The reviews caught real bugs on paper (see part 4). For example, intersecting half-planes cut off one arm of an L-shaped plot, and one height formula counted the road width twice.
- **Every number is data, not code.** `src/rules/bkk-residential-condo.json` holds each value with its clause and a `verified | unverified` status. The UI shows that status, and the build fails if a value has no source.

### (c) Technical decisions, and why

- **Stack:** Vite + TypeScript static site; MapLibre GL with OpenFreeMap tiles for the 3D map; JSTS for polygon operations; proj4 for coordinates. There is no backend and no API key, so the live link always opens.
- **How allowed space is computed** (one pure function, `compute(input, rules)`, 224 Vitest tests on fixture rule sets):
  1. Project the plot to UTM 47N, in metres relative to the first corner. Check it is valid; orient it counter-clockwise; merge tiny or collinear edges while keeping edge ids stable.
  2. For each height band (low ≤ 9 m, mid < 23 m, high-rise ≥ 23 m), the envelope is the plot minus the union of round-capped buffers of each edge, each at that edge's setback. Round caps keep the inside corners of concave plots at the correct distance.
  3. The road setback follows MR55 ข้อ ๔๑: 6 m from the road centreline if ROW < 10 m, ROW/10 for 10–20 m, 2 m above 20 m.
  4. Height cap: 2 × (distance to the road boundary + ROW), from MR55 ข้อ ๔๔.
  5. Size class from ROW and frontage (BMA2556 ข้อ ๑๑).
  6. Two designs (slab, tower-on-podium) are built inside the band envelopes. They are trimmed floor by floor until total floor area ≤ min(FAR × plot, open space ÷ OSR, size-class cap). Per-floor areas add up to the total, and a test checks this.
- **Site data:** OpenStreetMap buildings and roads for the Sukhumvit/Asok demo area, cached in `public/data` (ODbL). Heights come from `height`, else levels × 3 m, else a 9 m default. OSM has no road ROW (0 of 409 ways), so the user enters it. Place search uses Nominatim, then Overpass with fallback mirrors.
- **Smoothness:** compute runs synchronously in a few ms per edit (shown live in the UI; a test requires a 40-vertex concave plot in < 100 ms). Rendering only resets GeoJSON sources, and MapLibre draws the extrusions on the GPU. There is no reload and no Web Worker.

### (d) What's still wrong, and what I'd do next

**TODO(candidate): re-check each item against the code at submission time and delete any that are fixed.** Full detail: `docs/architecture.md` §9 and §12.

**Fixed after the first review pass** (each has a test and a commit):
- High-rise road setback was about 1 m; now at least 6 m on road edges (MR33 ข้อ ๔).
- An unsourced +1 m "openings" extra was added on top of MR55 values that already assume openings; removed.
- The open-space check used 30 % of the plot (high-rise only) instead of 30 % of the largest floor for other buildings; the basis now depends on the band, and designs are trimmed so they pass their own open-space row.
- A design's height band was not recomputed after floors were trimmed; it is now recomputed, and the design is rebuilt on the right tier.
- High-rise access (plot side 12 m, road 10 m or 18 m above 30,000 m²) is enforced; failing it caps height below 23 m.
- Tower-on-podium duplicated the slab at low heights; it is now omitted with a note.
- Rule on/off switches only hid rows; they now change the engine and the notes say which cap was switched off.
- The 3D tower and podium were one block; they now use the engine's footprints.
- Setback rows showed text that did not match the engine; they now show the engine's per-edge distances.

**Still open (known limits, not built):**
- **Height limit:** one conservative plot-level value, measured at the nearest buildable point to the road. A per-footprint plane (2 × (d + W)) would allow towers set back from the road to rise higher. I kept the conservative value on purpose and documented it.
- **Rules still unverified:** the open-space share, floor height, tower inset, road-plane datum, the high-rise access thresholds, the under-6 m road rule, and boundary inclusivity at exactly 10 m and 20 m. The UI marks each as unverified; checklist rows never show a verified pass.
- **Not modelled:** the 500 m station exception and the road-continuity test (ข้อ ๓๖), the low-building exemption, canal setbacks, parking, fire access, airport and heritage height zones, EIA thresholds.
- **Data:** the zone is a demo bounding box. There is no open parcel-to-zone layer; OSM gives no road right-of-way widths, so the user enters them.
- **Code health:** `main.ts` is large and several planned modules are empty stubs; `height.ts` is tested but not called by the engine; `mock-assumed.json` is unused.

**Next steps:** verify the marked rules against primary texts (BMA City Planning Department and Royal Gazette); model the per-footprint height plane with a tested geometry; split `main.ts` into the planned modules; add a second zone's rules file.

---

## 4. Transcripts

**Note: what the AI missed, how I knew, and how I checked.**

**TODO(candidate): rewrite in your own words; keep the items you actually noticed.**

- **Numbers from search snippets.** The first research pass produced a confident-looking domain note with no clause-level numbers (`research-docs/bangkok-zoning-domain.md`). I didn't build on it. I sent a second agent with an explicit rule: "number + clause + Thai quote, or write *not verified*". It read the Gazette copy of BMA2556 and the consolidated MR55 and MR33 texts, and it listed what it couldn't confirm.
- **Out-of-date legal text.** The first English text of the Environment Act (NEQA 2535) predated the 2018 amendment that rewrote the EIA chapter. I caught this by checking the Krisdika consolidated Thai text and the 2018 Gazette amendment, then scoped EIA out explicitly.
- **Geometry the AI got wrong on paper:**
  - Per-edge half-plane intersection silently drops one arm of an L-shaped plot.
  - The AI's own fix said "flat caps", which leaves a gap at inside corners. Round caps are correct, and a test now checks the distance at the inside corner.
  - A height formula counted the road width twice.

  Each was caught by writing the yes/no test first (the L-shape distance check) and working an example by hand.
- **Plausible but wrong rule modelling, caught in review against the clause text:**
  - The MR55 road setback was applied to high-rise buildings, which need MR33's 6 m.
  - An "openings" extra was double-counted.
  - The open-space base was 30 % of the plot (MR33, high-rise only) instead of 30 % of the largest floor (MR55).

  I caught these by running the engine on a probe plot at ROW 8, 10 and 12 m and comparing the output with the clauses.

**Links (raw, unedited, first sessions, research and planning only):**
1. **TODO(candidate):** the session where the MCP server was connected and the assignment was started (`general-machines-1`; export it and host it publicly).
2. Research agent, Thai primary texts: **TODO(candidate)** public link to `transcripts/research-analyst-bangk.md`.
3. Guide (spec and plan reviews): **TODO(candidate)** public link to `transcripts/guide.md`.

*Check these are raw exports and that the access key appears nowhere in them before publishing.*

---

## 5. My setup

**TODO(candidate): answer all six in your own words with real numbers.** The prompts in *italics* are what this repo shows; confirm, correct or delete them.

1. **Tools, models and agents I use daily, and for what:** TODO. *(Seen here: dhee agent CLI on Claude Opus for planning and review, Claude Sonnet for the research agent; Claude Code; MapLibre / Vite / Vitest toolchain.)*
2. **How I run them:** TODO. *(Seen here: parallel named sessions, a "student" builder, a "guide" reviewer and a background research analyst, talking via messages; goal/resolve context folding; project memory; skills; MCP servers for the hiring brief, the browser and Vercel; a git lock for shared checkouts.)*
3. **Monthly token or money spend:** TODO (₹/$ and tokens per month).
4. **Most ambitious thing I've built with AI, link, and where AI broke:** TODO.
5. **How I get up to speed on an unseen codebase or domain:** TODO. *(This assignment: primary texts first, every number tied to a clause, spec → plan → review before code, fixture-based tests.)*
6. **Experience with 3D, vision, diffusion, local or open-source models:** TODO.

---

## 6. Best project

**TODO(candidate):** one link to your most complete end-to-end project, plus which parts were yours.

---

## 7. About me

**TODO(candidate):** short intro (2–3 lines).

- Résumé: TODO (public link; same as `resume_url`)
- LinkedIn: TODO
- GitHub: TODO
- Portfolio: TODO (optional)
- Other projects: TODO (optional)
- Note: TODO (optional)

---

### Pre-submit checklist (delete before sharing)

- [ ] Repo public; no access key in files or git history (`git log -p | grep -i <first 6 chars>`)
- [ ] Live URL loads in incognito in < 10 s with no console errors; demo plot works
- [ ] All `TODO(candidate)` replaced; part 3 (d) matches the current code
- [ ] Transcript links are public, raw, and include the start session
- [ ] Doc link, live, repo and résumé all open without sign-in
- [ ] `submit_application` fields gathered from the candidate (phone, city, Bangalore/hybrid, LinkedIn, GitHub, URLs); keep the receipt ID
