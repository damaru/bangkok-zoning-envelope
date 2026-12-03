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

[https://bangkok-zoning-envelope.vercel.app](https://bangkok-zoning-envelope.vercel.app/) (deployed from `dist/` with the Vercel CLI; open it in any browser, no sign-in).

Try it:
1. Click **Load demo plot**, or click corners on the map and close the ring.
2. Tick the road edge(s) and set the road width (ROW) to 8, then 10, then 12 m.
3. Switch the building type and the design.

## 2. Repo

- repo [https://github.com/damaru/bangkok-zoning-envelope](https://github.com/damaru/bangkok-zoning-envelope)
- Start with [`docs/architecture.md`](docs/architecture.md).
- Spec: [`docs/specs/bangkok-zoning-envelope.md`](docs/specs/bangkok-zoning-envelope.md). Plan: [`docs/plans/bangkok-zoning-envelope.md`](docs/plans/bangkok-zoning-envelope.md). Decisions: [`docs/decisions.md`](docs/decisions.md).
- Rule sources: [`research-docs/bangkok-zoning-data-findings.md`](research-docs/bangkok-zoning-data-findings.md) (verified clauses and open items), [`research-docs/bangkok-zoning-domain.md`](research-docs/bangkok-zoning-domain.md) (first research pass, no verified numbers), and [`docs/data/SOURCES.md`](docs/data/SOURCES.md) (data licences).

---

## 3. One-pager

### (a) What I understood

A Bangkok developer wants to know what fits on a plot before paying an architect: how much floor area, how tall, and what shape. The answer comes from two layers of Thai law:
- **The zone plan** (Bangkok Comprehensive Plan B.E. 2556). Per zone it sets the floor area ratio (FAR), the open space ratio (OSR) and the uses allowed. For condos in ย.2–ย.7, permission depends on building size, road right-of-way width (ROW) and distance to a transit station.
- **Building Control** (Ministerial Regulations 55 and 33). These set road and boundary setbacks by building height, a height limit of 2 × the distance to the far side of the road, open-space minimums, and extra access rules for high-rise (≥ 23 m) and extra-large (≥ 10,000 m²) buildings.

These rules depend on each other. Setbacks depend on height, the allowed height depends on distance from the road, and the allowed size depends on road width. So the "envelope" is a set of stacked volumes, one per height band, not a single number.

### (b) What I did, and why

- **I read the law before writing rules.** My first AI research pass worked from search snippets and found no usable numbers, so I treated every number as unverified. I then had a research agent read the Thai primary texts (BMA2556 Gazette copy, MR55, MR33). It recorded each value with clause, page and Thai quote, and listed what it could *not* verify ([`research-docs/bangkok-zoning-data-findings.md`](research-docs/bangkok-zoning-data-findings.md)).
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

Full detail: [`docs/architecture.md`](docs/architecture.md) §9 and §12.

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

- **Numbers from search snippets.** The first research pass produced a confident-looking domain note with no clause-level numbers ([`research-docs/bangkok-zoning-domain.md`](research-docs/bangkok-zoning-domain.md)). I didn't build on it. I sent a second agent with an explicit rule: "number + clause + Thai quote, or write *not verified*". It read the Gazette copy of BMA2556 and the consolidated MR55 and MR33 texts, and it listed what it couldn't confirm.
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
1. The session where the MCP server was connected and the assignment was started (`general-machines-1`): [https://github.com/damaru/bangkok-zoning-envelope/blob/master/transcripts/public/general-machines-1.md](https://github.com/damaru/bangkok-zoning-envelope/blob/master/transcripts/public/general-machines-1.md). 
2. Research agent, Thai primary texts: [https://github.com/damaru/bangkok-zoning-envelope/blob/master/transcripts/public/research-analyst-bangk.md](https://github.com/damaru/bangkok-zoning-envelope/blob/master/transcripts/public/research-analyst-bangk.md). 
3. Guide (spec and plan reviews): [https://github.com/damaru/bangkok-zoning-envelope/blob/master/transcripts/public/guide.md](https://github.com/damaru/bangkok-zoning-envelope/blob/master/transcripts/public/guide.md). 

*Each public copy is the raw export with only the access key value replaced by `[REDACTED-ACCESS-KEY]`. Verified: no copy under `transcripts/public/` still contains the key. The originals in `transcripts/` still hold it and must not be published. The `transcripts/memory/` folder is not linked; it is a memory export and also contains the key in one history file.*

---

## 5. My setup

1. **Tools, models and agents I use daily, and for what:** 
dhee agent CLI on Claude Opus for planning and review, Claude Sonnet for the research agent. Linux desktop.
2. **How I run them:** Seen here: parallel named sessions, a "student" builder, a "guide" reviewer and a background research analyst, talking via messages; goal/resolve context folding; project memory; skills; MCP servers for the hiring brief, the browser and Vercel; a git lock for shared checkouts
3. **Monthly token or money spend:** claude max
4. **Most ambitious thing I've built with AI, link, and where AI broke:** https://github.com/damaru/dhee
5. **How I get up to speed on an unseen codebase or domain:** 
ask the llm to use lsp_repo_map, find docs and research.
6. **Experience with 3D, vision, diffusion, local or open-source models:** yes.

 - Trulience.com : WebGL Real-Time Avatar (client renderer)
 - Trulience.com : Unreal Engine based streaming Real-Time Avatar (server renderer and webrtc client)

---

## 6. Projects

### Dhee - AI Agent

dhee : Terminal-Based AI Agent CLI (Personal Project - AI Assisted)

dhee is a terminal-based AI agent CLI that I designed and built from scratch in Rust (and now being ported to C) https://github.com/damaru/dhee,. It provides a conversational REPL that connects to multiple LLM providers (Anthropic Claude, OpenAI, Google Gemini) and can autonomously read/write/edit files, execute shell commands, browse the web, and navigate code via LSP directly in a project directory. The architecture centers on a modular plugin system — browser automation, git tooling, Python/Node execution, LSP integration, a skills and subagent/fork-exec model for spawning child agents, task orchestration agents, and local on-device inference via an embedded llama.cpp plugin.

Main thing i am proud of is the context management module (medha) that keeps the conversation going without summarizing compaction.

### Trulience client (digital-human avatars - pre ai).

Most complete end-to-end project: https://trulience.com/gallery

- The browser client for Trulience's WebGL digital avatars. It is a multi-module monorepo: a TypeScript engine (event bus, asset loading with encrypted-asset handling, worker messaging), WebGL avatar rendering, Rust/WASM modules, audio and voice pipelines, and an embeddable React SDK.
- I am the top contributor in the repo, with 2,154 of its commits (the next author has 844).
- Recent work I committed: adaptive face lighting (per-frame emissive gain), Preview Chats in the floating chat overlay, and chat-message formatting fixes.

### Advance Technology Group - NetAPP - pre ai

- Worked as researcher in NetAPP in the domain of data management. Hold following patents:
- Selective deduplication : WO US US11169967B2 
- Logical block replication with deduplication: US US8099571B1 

---

## 7. About me

- GitHub: https://github.com/damaru
- email: damaru@gmail.com
- phone: +91 [phone removed]

---

### Pre-submit checklist (delete before sharing)

- [ ] Repo public; no access key in files or git history (`git log -p | grep -i <first 6 chars>`)
- [ ] Live URL loads in incognito in < 10 s with no console errors; demo plot works
- [ ] All `TODO(candidate)` replaced; part 3 (d) matches the current code
- [ ] Transcript links are public, raw, and include the start session
- [ ] Doc link, live, repo and résumé all open without sign-in
- [ ] `submit_application` fields gathered from the candidate (phone, city, Bangalore/hybrid, LinkedIn, GitHub, URLs); keep the receipt ID
