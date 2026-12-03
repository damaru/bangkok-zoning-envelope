# Bangkok zoning envelope tool: proposed stack and 48-hour plan

Goal from the brief: a browser tool. You draw a plot on a map, pick the zone and the road it faces, and pick a building type (e.g. condo). The tool shows the rules (FAR, open space, setbacks, height), the buildable envelope, and at least two concept designs with pass/fail checklists. All of it in 3D among the real surrounding buildings and roads, and it updates live. **Cover one zone, done properly.** Expect stress-testing on accuracy, live updates and smoothness.

---

## 1. Proposed stack (static site, no backend)

| Concern | Proposal | Why / alternative |
|---|---|---|
| App | **Vite + TypeScript** (React optional; plain TS + a small store also works) | Fast dev loop and a static build. React is worth it only if the side panel gets complex. |
| Map + 3D | **MapLibre GL JS** (free, no key) with a **Three.js custom layer** for the envelope and designs, or deck.gl `SolidPolygonLayer`/`PolygonLayer` extruded | MapLibre gives a 3D camera plus `fill-extrusion` for context buildings. Three.js/deck.gl gives exact per-floor geometry. Alternative: CesiumJS + Google Photorealistic 3D Tiles, which looks great but needs an API key and quota (see decisions). |
| Basemap tiles | **OpenFreeMap** or MapTiler/Protomaps (OpenMapTiles schema has `building` with `render_height`) | Free, so context buildings come straight from the tiles. |
| Site data (real buildings/roads) | OSM via **Overpass API**, fetched for a bbox around the plot (buildings with `height` / `building:levels`, highways with `width`/`lanes`), cached in the browser. Optionally pre-bake a GeoJSON for the demo area as an offline fallback. | Overpass is real data, but heights are often missing. Use a fallback (levels × 3 m, or a default) and say so in the UI. |
| Drawing | **terra-draw** (MapLibre adapter) or `@mapbox/mapbox-gl-draw` | Handles any polygon, with vertex editing for the live updates. |
| Geometry | **Turf.js** + **JSTS** (or `clipper2-js`) for robust **inward offsets** of arbitrary/concave polygons, area, and edge classification | A per-edge setback (road edge vs side/rear) needs edge-wise offsets, not a uniform buffer. This is the hardest correct part. |
| Projection | Do the maths in a **local metric frame** (UTM 47N, EPSG:32647, via `proj4`, or a local tangent plane) and convert back to lng/lat for display | Bangkok is in UTM zone 47N. Areas and setbacks in metres must be exact. |
| Rules | A **typed rules JSON** (`rules/bkk-<zone>.json`) with a source citation per rule (doc, clause, Thai text, English) | Shows research depth. The UI can display the source on hover. |
| State / live | One store: plot polygon, road edge(s) + width, building type, toggles → a **pure function** `compute(plot, road, type, rules) → {envelope, designs, checklist}` → render | Pure and deterministic, so it's testable (Vitest) and fast enough to recompute on every edit. Debounce ~50 ms and run in a Web Worker only if profiling says so. |
| Tests | **Vitest** unit tests on `compute()`: rectangle plot, L-shaped plot, plot with a narrow road (the rule should block the type), floor-area sums | Lets you claim "floor areas add up" with evidence. |
| Deploy | **Vercel / Netlify / GitHub Pages / Cloudflare Pages**, auto-deploy from the public repo | Free, public, no sign-in. Deploy the skeleton early. |

## 2. How "allowed space" is computed (draft algorithm; verify the rules first)

1. Plot polygon → metric frame. Plot area **A**.
2. User marks which edge(s) face the road, plus road width **W** (a default can be inferred from OSM, but let the user override it).
3. **Zone rules** (Bangkok Comprehensive Plan): max FAR → max GFA = FAR × A. Min OSR (open space ratio) → required open space = OSR × GFA. Also check zone-specific conditions: allowed uses by building type and size thresholds, and road-width conditions (e.g. large buildings may need ≥ X m road frontage).
4. **Building Control Act / Ministerial Regulations** (national + BMA ordinance): setbacks from the road (depend on road width and building height), side/rear setbacks (depend on height and openings), the height-vs-road-width rule (height limited by distance to the opposite side of the road), the max height cap, and the high-rise (≥ 23 m) and large-building (≥ 2,000 / 10,000 m²) thresholds that trigger extra requirements.
5. Envelope = per-edge inward offset of the plot (road edges vs other edges), with height capped by the road-angle rule and absolute limits. Render it as a translucent volume. Each rule toggles its own visible layer ("setback", "height plane"), so the user can see each rule change the envelope.
6. Concept designs (≥ 2, e.g. **tower-on-podium** and **slab/courtyard mid-rise**) fit inside the envelope. Per design: footprint, floors × floor height, GFA = Σ floor areas, coverage, open space = A − footprint (check what counts), parking estimate (optional) → **pass/fail checklist** against every rule, with the numbers shown.
7. Change any input → recompute → re-render. No reload.

## 3. Domain research to do first (T+0–6). Don't trust AI-recalled numbers.

- **Which plan is in force:** Bangkok Comprehensive Plan B.E. 2556 (2013, ผังเมืองรวมกรุงเทพมหานคร) vs the 4th-revision draft. Confirm which one is legally in effect as of Dec 2026, decide, and write the decision down.
- Zone codes and colours (ย.1–ย.10 residential, พ.1–พ.5 commercial, etc.). For the chosen zone: FAR, OSR, allowed uses for a condo, road-width conditions, FAR bonus rules (if in scope). Get these from the official BMA City Planning Dept documents (Thai) and cross-check with a secondary English summary.
- Ministerial Regulation No. 55 (B.E. 2543) and the BMA Building Control ordinance: road setbacks, height vs road width, side/rear distances. Ministerial Regulation No. 33 for high-rise/large buildings.
- Record **every** figure with source + clause + Thai quote in `research/rules.md`. Any figure the AI states that you couldn't verify is an "AI miss" candidate for transcript note part 4.
- Choose the demo site: a real plot in the chosen zone with good OSM building coverage nearby (e.g. a central Bangkok area). Check that Overpass returns buildings with heights there.

## 4. 48-hour time plan (T = 2026-12-03 04:03 UTC; IST = UTC+5:30)

| Window (T+h) | UTC | Work | Exit criterion |
|---|---|---|---|
| 0–2 | Thu 04–06 | Planning (this doc), public repo, Vite skeleton, deploy hello-world | Live URL + public repo exist |
| 2–7 | Thu 06–11 | **Domain research** (separate AI session for the transcript): plan in force, zone choice, rules table with sources, demo site | `research/rules.md` + `rules/*.json` with citations |
| 7–13 | Thu 11–17 | Map + 3D: MapLibre 3D, context buildings (tiles/Overpass), drawing tool, road-edge picking | Draw any polygon among real 3D buildings |
| 13–14 | | **Sleep / break block 1 starts around here; protect ~6 h** | |
| 14–20 | Thu 18 – Fri 00 | Sleep | |
| 20–27 | Fri 00–07 | `compute()` core: metric projection, per-edge setbacks, height rules, FAR/OSR, envelope mesh, Vitest | Envelope is correct for rectangle and L-shape tests |
| 27–33 | Fri 07–13 | 2 concept designs + checklist panel + rule toggles + live updates on every input | All "must haves" demoable end to end |
| 33–37 | Fri 13–17 | Polish: perf on a normal laptop, loading states, sensible defaults, presentable UI, edge cases (self-intersecting/tiny plots, no road) | Stress test passes; no console errors |
| 37–41 | Fri 17–21 | Write the one-pager, transcript note, setup/best project/about (candidate) and README | Doc complete |
| 41–43 | Fri 21–23 | Link checks in incognito → **first submit** | Receipt ID saved |
| 43–48 | Fri 23 – Sat 04 | Buffer: fixes + resubmit if needed. Short sleep. | Final submit before 04:03 UTC (09:33 IST) |

Cut order if behind: FAR bonus → parking → second building type → Web Worker → visual polish. **Never cut:** accuracy, real site context, live updates, ≥ 2 designs with checklists.

## 5. Open decisions for the candidate (make each call and write it down; the brief says questions won't be answered)

1. **Which zone** to do "properly" (e.g. a high-density residential ย.-zone vs a commercial พ.-zone where condos are typical). This drives every rule.
2. **Which plan:** the 2013 plan in force vs the draft revision.
3. **Building types** supported: condo only (with the others shown as disabled) or condo + 1 more.
4. **3D source:** free OSM/OpenFreeMap extrusions (no key, heights are approximate) vs Google Photorealistic 3D Tiles / Cesium (realistic, but needs a key and has quota/billing and ToS limits on a public URL).
5. **Road input:** user picks the frontage edge + enters the width, vs auto-detect from OSM with an override. Auto-detect is more impressive but riskier.
6. **Scope of rules:** which ones to model exactly vs list as "not modelled" (e.g. FAR bonus, EIA thresholds, fire access, parking, airport height zones, sky-exposure details).
7. **Framework:** React vs plain TS. **Renderer:** Three.js custom layer vs deck.gl.
8. **Hosting:** Vercel vs Netlify vs GitHub Pages. **Doc host:** Google Doc vs Notion vs repo markdown.
9. **Which sessions** become the 2–3 transcript links (decide now and keep research separate from coding).
10. **Personal parts 5–7 and the submit fields:** only the candidate can provide these. Start drafting early.
