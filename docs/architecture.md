# Architecture: Bangkok Zoning Envelope Tool (as built)

Status: describes the code at commit `8c0609e`, plus the uncommitted edits to `src/main.ts` and `index.html` (2026-12-03).
Checks at the time of writing: `vitest` 125/125 pass, `tsc --noEmit` clean.
Related: spec `docs/specs/bangkok-zoning-envelope.md` (v3), plan `docs/plans/bangkok-zoning-envelope.md` (v3), decisions `docs/decisions.md`, rules research `research-docs/bangkok-zoning-data-findings.md`, data sources `docs/data/SOURCES.md`.

This document records what the code does today, not what the plan intends. Where the two differ, §8 lists the gaps and §9 lists the review findings in order of severity.

---

## 1. What the system is

A static single-page app (Vite + TypeScript, no backend). The user:
1. draws a plot on a MapLibre map, loads the demo plot, or searches for a place;
2. ticks the plot edge(s) that face a public road and enters the road right-of-way width W;
3. picks a building type.

The app then computes, in the browser:
- buildable envelopes for three height tiers;
- a road-plane height cap;
- a size class;
- two concept designs;
- a per-design checklist.

It renders these in 3D on the map, in a plan SVG, in a section SVG and in tables. Every input change recomputes synchronously, with no reload.

```
 ┌──────────────────────────── index.html ────────────────────────────┐
 │ #panel (inputs)        │ #map (MapLibre, 3D)      │ #right (results)  │
 │ demo/clear/place       │ basemap: OpenFreeMap     │ #live  #results   │
 │ #row (W)  #roadEdges   │ context: public/data/*   │ #designSel        │
 │ #btype  #tg-* toggles  │ envelopes / design /plot │ #designs #floors  │
 │                        │ #lyr-* layer legend      │ #planview #section│
 └────────────┬───────────┴─────────────┬────────────┴─────────┬────────┘
              │ DOM events              │ map clicks           ▲ innerHTML / SVG / setData
              ▼                         ▼                      │
        ┌──────────────── src/main.ts (UI controller, 673 lines) ───────┐
        │ module state: corners[], closed, roadTicks[], selId, last     │
        │ buildInput() ──► compute(input, R) ──► render*/draw*          │
        └──────────────────────────┬────────────────────────────────────┘
                                   │ pure call
        ┌──────────────── src/compute/ (engine, pure, no DOM) ──────────┐
        │ normalise → envelope(×3 tiers) → height cap → size class →    │
        │ designs → FAR/OSR/size-class capping → checklist              │
        └──────────────────────────┬────────────────────────────────────┘
                                   │ reads
              src/rules/bkk-residential-condo.json  (zone ย.4 parameters + verification map)
```

## 2. Module map

| Path | Role | State |
|---|---|---|
| `index.html` | Three-column layout (inputs / map / results), CSS, element ids used by `main.ts` | Implemented (uncommitted edits) |
| `src/main.ts` | The whole UI: map setup, drawing, edge picking, place search, rendering of results, SVG views, layer and rule toggles, panel resize | Implemented. Monolithic: it absorbs what the plan put in `store.ts`, `map/*`, `ui/panels.ts` and `data/overpass.ts` |
| `src/compute/index.ts` | `compute(input, rules) → Result` orchestrator | Implemented |
| `src/compute/types.ts` | `Input`, `Result`, `Design`, `ChecklistRow`, `Tier`, `EdgeClass` | Implemented |
| `src/compute/rules.ts` | `RulesFile` type, `tierOfHeight()` | Implemented |
| `src/compute/normalise.ts` | CCW orientation, merging of short and collinear edges with stable edge ids, `checkPlot()` validity | Implemented |
| `src/compute/envelope.ts` | Plot minus union of round-cap edge buffers (JSTS), sliver cleanup | Implemented |
| `src/compute/setbacks.ts` | `setbackFor(class, tier, openings, rules, W)`, MR55 ข้อ ๔๑ road setback | Implemented (see §9 R1, R2) |
| `src/compute/height.ts` | Road-plane functions (`roadPlaneHeight`, `roadCapAt`, `heightCapFor`, `bandsForDesign`) | Implemented and tested, but **not called by `compute()`** |
| `src/compute/sizeclass.ts` | `sizeClassFor()`, `capDesign()`, `deriveFrontageLength()` | Implemented |
| `src/compute/far_osr.ts` | `maxGfaFar()`, `openSpace()` | Implemented |
| `src/compute/designs.ts` | `buildDesigns()` (slab, tower-on-podium), `designGfaCap()` | Implemented (prototype geometry) |
| `src/compute/checklist.ts` | Per-design rows: FAR, OSR, open-space share, height, size class | Implemented; every row is `unverified` |
| `src/compute/buildingTypes.ts` | Per-type overrides: office, hotel, residence, utility | Implemented; all values are prototype values |
| `src/compute/frame.ts` | lng/lat ↔ UTM 47N (proj4) | Implemented |
| `src/rule-source.ts` | Checklist ruleId → verification key → tooltip text | Implemented |
| `src/place/footprint.ts` | Point-in-ring, find the OSM footprint containing a point | Implemented |
| `src/rules/bkk-residential-condo.json` | Production rules for zone ย.4, with a `verification` map | Data |
| `src/rules/mock-assumed.json` | Earlier mock rules | Unused by the app |
| `src/store.ts`, `src/data/overpass.ts`, `src/map/{map,draw,layers3d}.ts`, `src/ui/panels.ts` | Plan placeholders, `export {}` | **Empty stubs** |
| `scripts/check-rules.ts` | Build-time schema check of the rules file (`npm run build`) | Implemented |
| `tests/*.test.ts`, `tests/fixtures/rules-*.json` | Vitest, fixture rule sets (`rules-y4`, `rules-incl-ge`, `rules-incl-gt`, `rules-mock`) | 15 files, 125 tests |
| `public/data/*.geojson` | Cached OSM buildings and roads for the demo area; Citypoint extract | Data (ODbL) |
| `public/maplibre-gl-worker.mjs` | MapLibre worker, served unbundled (`setWorkerUrl`) | Vendored |

## 3. Runtime data flow (one `render()`)

1. **Inputs from the DOM:**
   - `corners[]` (lng/lat, in drawing order) and `closed`;
   - `roadTicks[i]` per edge;
   - `#row` → W;
   - `#btype` → building type;
   - `#tg-*` rule checkboxes.
2. **Zone gate:** `inZone(corners)` checks that every corner lies inside a fixed lng/lat bbox (the Sukhumvit/Asok demo area, labelled ย.4). Outside it, everything is cleared and no compute runs.
3. **Local metric frame:** `metricRing()` projects corners to UTM 47N and subtracts the first corner, giving metres relative to the origin. Without this, JSTS tolerances break at about 1e6 m magnitudes.
4. **`buildInput()`:** edges are `e0..eN`; class is `road` if ticked, else `side`; `openings: true` always; `toggles: {}` always; `roadWidth.source: 'user'`.
5. **`compute(input, R)`:** see §4. It runs synchronously on the main thread. Its wall time is printed in `#live`.
6. **Render:**
   - `drawOverlays`: envelopes as fill plus fill-extrusion. Heights: low 9 m, mid 23 m, high-rise = `heightCap`.
   - `drawDesign`: the selected design's band envelope, extruded to floors × floor height.
   - Notes and the checklist table, plus `setbackRows()`.
   - The design card, the floors table, `drawPlanView`, `drawSectionView`.
   - Geometry goes back to lng/lat through `metricToLngLat` plus the origin.
7. **Rule toggles** (`#tg-far|osr|height|size`) only **hide checklist rows**. They do not reach the engine.

Event sources: map click (add corner, close the ring near the first corner, or toggle the road flag of the nearest edge within 18 px), `#row` input, `#btype` change, rule and layer checkboxes, `#demo`, `#clear`, `#findPlace`, design selection, panel grips.

## 4. Engine pipeline (`src/compute/index.ts`)

```
compute(input, r0)
 1. typeRules(r0, type)       copy of rules with per-type overrides (openSpaceMinShare, floorHeight)
 2. checkPlot(pts)            self-intersecting | too-small (<20 m²) | too-few-vertices → fail row, no envelope
 3. normalise(pts, ids)       CCW; drop short (<0.5 m) and collinear vertices; ids follow the surviving edge
 4. classes/openings per edge; plotArea (JSTS); frontageLength = Σ road-edge lengths
 5. no road edge              → fail row "Public road frontage"
 6. for tier in low/mid/highrise:
       d_i = setbackFor(class_i, tier, openings_i, r, W)
       envelope_t = plot − ∪ buffer(edge_i, d_i, CAP_ROUND, 8 quadrant segments); drop parts < 0.5 m²
 7. env0 = first non-null of low/mid/highrise; null → fail row "Area after setbacks"
 8. heightCap = slope × (W + min distance(env0, road edges)) + datum      ← one scalar for the whole plot
 9. sizeClass = sizeClassFor(W, frontage, r); none or W < minRoadWidthToBuild → fail row, envelopes kept
10. buildDesigns(envelopes, heightCap, r):
       maxFloors = ⌊heightCap / floorHeight⌋
       slab:  band = tier(maxFloors × fh); footprint = whole band envelope; every floor = envelope area
       tower: band = same; podium floors = envelope area; tower floors = envelope inset by towerInset
11. per design: maxGfa = min(FAR × A, (A − footprint)/OSR, sizeClass.maxGfa)
       capDesign removes floors from the top until Σ ≤ maxGfa; 0 floors → design dropped (note)
12. checklist rows per design (FAR, OSR, open-space share, height, size class) + type rows; all 'unverified',
    numbers say "would pass / would fail"; coverage and openSpace filled in
```

Properties that hold:
- Pure and deterministic (a test covers this).
- No DOM access.
- Every number comes from the rules file or a building-type override.
- Envelopes are correct for concave plots: round caps keep reflex corners at distance d (tests 28 and 31).

## 5. Rules data model

`src/rules/bkk-residential-condo.json` (zone ย.4, BMA2556 ข้อ ๑๑):

| Key | Value | Engine use |
|---|---|---|
| `far` / `osr` | 3 / 0.10 (OSR = open space ÷ total floor area) | GFA cap, checklist |
| `openSpaceMinShare` | 0.30 of plot | Checklist only, **not used in sizing** |
| `bands` | mid 9, high-rise 23, inclusive `>=`, bandScope `building` | `tierOfHeight` |
| `setbackBase.{side,rear,waterway}` | 2 / 3 / 6 m (low / mid / high-rise) | `setbackFor` + `openingsExtra` |
| `roadSetbackMr55` | <10 m: 6 m from centreline; 10–20 m: W/10; >20 m: 2 m | Overrides all road tiers |
| `openingsExtra` | +1.0 m (unverified placeholder) | Added whenever `openings = true` |
| `roadPlane` | slope 2, datum 0, frontage `widest` | Scalar height cap (frontage is ignored) |
| `sizeClasses` | ordinary (W ≥ 0, ≤ 2,000 m²), large (W ≥ 10, ≤ 10,000 m²) | GFA cap |
| `verification` | per key: `status`, `clause` / `note` | Tooltips via `rule-source.ts` |

`scripts/check-rules.ts` runs as part of `npm run build`. It enforces the presence of `source`, `status`, `bands.inclusive`, `bands.bandScope` and `baseline`, numeric setbacks, well-formed size classes, and a clause on every verified key. Tests never import this file; they use `tests/fixtures/rules-*.json`.

Building types (`buildingTypes.ts`) override `openSpaceMinShare` (office 0.10) and `floorHeight` (residence 3.0). Hotels add a 40 m max-height row and utilities add a 1.5 FAR-cap row. All of these are unverified, and only the checklist uses the hotel and utility rows. Unknown types silently fall back to condo.

## 6. Coordinates and geometry

- The engine takes a metric ring. `types.ts` still calls it "LngLat (metric in the prototype)".
- `main.ts` owns the projection: UTM 47N via proj4, then subtracts the origin at corner 0.
- JSTS is imported per file (`jsts/org/locationtech/jts/...js`) to keep the bundle small.
- Sliver threshold 0.5 m², minimum edge 0.5 m, minimum plot 20 m²: all hard-coded parameters, not taken from the rules file.

## 7. External data and services

| Source | Used for | Notes |
|---|---|---|
| OpenFreeMap `liberty` style | Basemap tiles | Missing sprite icons are replaced with a 1×1 image |
| `public/data/zone_buildings.geojson`, `zone_roads.geojson` | 3D context buildings and roads (demo bbox) | Heights: `height` tag, else levels × 3 m, else 9 m, marked `estimated` (not shown in the UI) |
| Nominatim | Place search → point | Called from the browser, no rate limiting |
| Local extracts, then Overpass (3 mirrors, 8 s timeout each) | Building footprint containing the point becomes the plot | The plot is a **building footprint**, not a land parcel |

Attribution for OSM and ODbL comes from the MapLibre attribution control only.

## 8. Plan v3 vs as built

| Plan item | As built |
|---|---|
| Road-width height **plane**, sampled per point, minimum over frontages, `widest`/`nearest` | One scalar cap from the low-tier envelope's nearest point. `height.ts` plane functions unused; `frontage` ignored; one W for every road edge |
| `bandScope: part` | Not reachable: compute always uses the whole-building band |
| Toggles switch rules off in the engine (FR7) | `input.toggles` is always `{}` and the engine ignores it. UI toggles only hide checklist rows |
| Edge classes road/side/rear/waterway, openings per edge with UI | Only road/side; openings always `true`; no UI |
| Envelope too small for any design (req 15b) | Not distinguished. Designs shrink to 1 floor or are dropped with a note |
| Per-design floor footprints (tower vs podium) in 3D and in the plan | 3D and plan draw the band envelope only; tower-on-podium renders as one block |
| `store.ts`, `map/*`, `ui/panels.ts`, `data/overpass.ts` modules | Stubs; logic lives in `main.ts` |
| Overpass context within 300 m of any plot | Fixed cached extract for the demo bbox; Overpass used only for place search |
| Zone lookup from the location | Hard-coded lng/lat bbox |
| Web Worker / debounce | None. Compute is synchronous (fast enough; see §10) |

## 9. Review findings

Status (after the fix pass): R1 fixed (high-rise road setback at least 6 m, road edges only); R2 fixed (openingsExtra set to 0, MR55 ข้อ ๕๐ values already cover openings); E1 fixed (band recomputed after capping, lower tier rebuild, fixed point within three passes). R3 fixed (open-space basis per band, footprint capped; status unverified). R4 fixed (per-threshold inclusivity). R5 fixed (high-rise access test: frontage and road width, height capped below 23 m when it fails; unverified). R6 fixed (boundaries parameterised; under-6 m rule flagged unverified with a note; low-building exemption recorded as not modelled). E3 fixed (tower-on-podium omitted with a note when it has no floors above the podium; demo plot still shows two designs). E4 fixed (rule toggles reach the engine; a switched-off rule skips its cap and notes it). U1 fixed (3D tower uses the engine's fitted footprint and inset; podium and tower drawn separately). U2 fixed (setback rows show the engine's per-edge distances; road row states no openings extra). U3 and U4 fixed (place search states the footprint is used as the plot, not the parcel; status text and dead code cleaned). Still open: E2, E5, E6, U1 to U6, C1 to C4.

Severity: **High** = wrong legal or numeric output a reviewer will see; **Med** = misleading UI or a missing brief feature; **Low** = code health.

Probe used: a 50 × 50 m square with one road edge, condo, production rules.

| W | Road setback (high-rise) | Height cap | Class | Designs (after capping) |
|---|---|---|---|---|
| 8 m | 2.0 m | 20.0 m | ordinary | both **1 floor, 3.2 m, band "mid"**, GFA 1,848, coverage 74% (open share "would fail") |
| 10 m | **1.0 m** | 22.0 m | large | both 3 floors, 9.6 m, identical, coverage 76% ("would fail") |
| 12 m | **1.2 m** | 26.4 m | large | slab 4 fl / 12.8 m, tower 5 fl / 16.0 m, both labelled **"highrise"** |

### Rules and legal correctness

- **R1 (High): high-rise road setback is too small.** `setbackFor` returns the MR55 ข้อ ๔๑ road distance for every tier, so a high-rise gets 1.0–1.2 m from the road. MR33 ข้อ ๔ requires at least 6 m from neighbouring land **or a public road** for high-rise and extra-large buildings. Fix: for road edges, `max(mr55RoadSetback(W), setbackBase.road[tier])`, with `setbackBase.road.highrise = 6`.
- **R2 (High): openings are counted twice.** The verified MR55 ข้อ ๕๐ values (2 / 3 m) and MR33 ข้อ ๔ (6 m) already apply to walls *with* openings. `openingsExtra` (+1 m, no clause) is added on top whenever openings are true, which is always, so side setbacks become 3 / 4 / 7 m. Fix: set `openingsExtra` to 0, and model `openings = false` as the blank-wall case (≥ 0.5 m, ข้อ ๕๐ วรรคสอง; not for high-rise).
- **R3 (High): the open-space share uses the wrong basis and doesn't drive sizing.** `openSpaceMinShare = 0.30` of the **plot** is MR33 ข้อ ๖, which applies only to high-rise or extra-large residential buildings. For other buildings MR55 ข้อ ๓๓ requires 30 % of the **largest floor**. The engine also never limits the footprint by this rule: designs fill the whole envelope (74–76 % coverage) and then "would fail" their own checklist. Fix: choose the basis by band and size, and cap `groundFootprint ≤ A − required open space` when building each design.
- **R4 (Med): one inclusivity flag for two bands.** MR55 ข้อ ๕๐ reads "up to 9 m → 2 m, over 9 m → 3 m" (9.0 m is low, `>`), while MR33 high-rise is "23 m or more" (`>=`). The single `bands.inclusive` cannot express both. Today this is harmless only because 3.2 m floors never land exactly on 9.0 or 23.0. Fix: give each threshold its own inclusivity.
- **R5 (Med): high-rise access is not enforced.** MR33 ข้อ ๒ requires a plot side ≥ 12 m on a public road with ROW ≥ 10 m (≥ 18 m above 30,000 m²) for any high-rise or extra-large building. Today a plot on an 8 m road can still get a high-rise envelope and design if the height cap allows it. The ย.4 `large` class also lacks the ข้อ ๓๖ frontage minimum (`minFrontage: 12`). Fix: add `minFrontage` to size classes, and cap height below 23 m when the access test fails.
- **R6 (Low): unconfirmed boundaries in the MR55 road rule.** W = 10 and W = 20 are treated as inside the 10–20 m bracket (`W <= 20`, `W < 10`). This matches the open item in the rules file; keep it parameterised. The rule for roads under 6 m (3 m from the centreline) and the exemption for low buildings (≤ 2 storeys / 8 m) are not modelled.

### Engine logic

- **E1 (High): the band is not recomputed after capping.** `buildDesigns` picks a band from the uncapped height, and `capDesign` then removes floors without re-deriving the band. Result: a 3.2 m building labelled "mid", and 12.8–16 m buildings labelled and set back as "highrise" (see the probe). Fix: after capping, recompute the band; if it drops, rebuild the design on the lower tier's (larger) envelope and re-cap. Iterate to a fixed point, which takes at most 3 tiers.
- **E2 (High): the height cap is one conservative scalar.** It is computed from the low-tier envelope's closest point to the road and applied to every tier and design. A tower set back on the high-rise envelope (or the tower inset) could legally be taller (plan req 11; the brief's "each rule visibly changes it"). Fix: call `heightCapFor` with each design's footprint vertices on its own tier, or clip the 3D volume by the plane.
- **E3 (Med): the two designs collapse into one.** When the height cap or GFA cap leaves ≤ `podiumFloors` floors, tower-on-podium keeps only podium floors and becomes identical to the slab. That happens at W = 8 and W = 10, so the brief's "at least two fitting concept designs" is effectively not met there. Fix: drop or relabel a tower with no tower floors, and add a distinct second typology for low heights (e.g. a courtyard slab via an inset hole or a narrower bar).
- **E4 (Med): rule toggles don't affect the engine (FR7).** `Input.toggles` exists but is ignored, so switching off FAR, OSR, height or size class hides rows but the envelope and designs don't change. The spec criterion "toggling a rule changes the envelope or numbers" is not met. Fix: pass the checkbox states into `toggles` and skip the matching cap in `compute`.
- **E5 (Low):**
  - `compute` always pushes the note "PROTOTYPE: mock rules", even with the ย.4 file.
  - `capDesign` keeps the slab's equal floors but trims the tower from the top. That is fine, but the note says "to meet FAR/OSR" even when the size class is what binds.
  - `designs.ts` sets `coverage` and `openSpace` to 0, and `index.ts` fills them in afterwards.
  - `index.ts` imports `./sizeclass` twice.
- **E6 (Low):**
  - `normalise` uses an absolute collinearity tolerance of 1e-9 m². Relative to the origin this works, but it is scale-dependent.
  - The plot-validity thresholds (20 m², 0.5 m) are not in the rules file.

### UI (`main.ts`)

- **U1 (Med): the 3D design does not match the design.** `drawDesign` extrudes the whole band envelope to the design height, so tower-on-podium shows as one block, and the slab and the tower look identical apart from height. Low and mid envelope extrusions use fixed 9 / 23 m, not the height cap. Fix: return per-floor footprints (or podium/tower geometries) in `Design` and extrude them with `fill-extrusion-base`.
- **U2 (Med): the setback rows disagree with the engine.**
  - `setbackRows` calls `setbackFor(..., openings=false)` and prints "+1.0 m openings", while the engine uses `openings=true`.
  - For the road it prints "+1.0 m openings" although the MR55 road rule ignores openings.
  - Fix: show the exact `d_i` per edge that the engine used; add `edgeSetbacks` to `Result`.
- **U3 (Med): the place search uses a building footprint as the plot.** A footprint is usually smaller than the land parcel. The UI should say "footprint used as plot" in the status line.
- **U4 (Low): leftover and dead code.**
  - Status text `Plot area ${(res.checklist.length ? '' : '')}...`.
  - `widthSource()` always returns `'user'`, so the OSM branch is dead.
  - The `$('live')` clear is duplicated.
  - Overpass mirror loop lives inline in a 70-line async function (complexity 16).
- **U5 (Low): estimated heights are not visible.** The `estimated` property on context buildings is set but not visible in the legend or styling (spec: "Buildings with no height data use a stated default height").
- **U6 (Low): `innerHTML` with engine strings.** Strings are engine-generated (no user text except via `numbers`), so the XSS risk is low today. Keep `textContent` for any future user-entered text, such as plot names.

### Code health

- **C1:** `main.ts` is 673 lines and mixes state, map, drawing, search and rendering, while five planned modules are empty stubs. Either delete the stubs or move the code into them. Suggested split: `map/context.ts` (sources and layers), `map/draw.ts` (corners, edges, clicks), `ui/results.ts` (tables and cards), `ui/views.ts` (plan and section SVG), `data/place.ts` (Nominatim, Overpass).
- **C2:** `height.ts` (road planes, `bandsForDesign`) is tested but unused by `compute`, which reimplements a simplified cap inline. Wire it in (see E2) rather than keep two code paths.
- **C3:** `src/rules/mock-assumed.json` is unused. Remove it or move it to `tests/fixtures`.
- **C4:** the perf test reports 345 ms for its first run in the test log but asserts a median after warm-up. Fine, but the 500 ms UI target is measured only in `#live`, not in CI.

## 10. Performance

- `compute()` on demo-size plots measures a few ms to tens of ms in `#live`.
- The concave 40-vertex perf test passes in under 100 ms (median after warm-up).
- The main cost is JSTS overlay: N buffers × 3 tiers, with sequential unions. If large OSM footprints with many vertices are used as plots, consider `CascadedPolygonUnion` and simplifying the ring before compute.
- Rendering re-sets all GeoJSON sources on every change. That is acceptable at this size.

## 11. Build, test, deploy

- `npm run dev`: Vite dev server.
- `npm test`: Vitest. Fixtures only, except `check-rules.test.ts`, which also validates the production file.
- `npm run build`: rules check, then `tsc --noEmit`, then `vite build` into `dist/`. MapLibre is excluded from pre-bundling, and its worker is served from `public/` via `setWorkerUrl`.
- Static deploy of `dist/` plus `public/data` (Vercel, Netlify or Pages). No secrets or keys are needed.

## 12. Recommended order of fixes

1. R1 + R2: road setback for high-rise; remove `openingsExtra`. These are small rules-file and `setbackFor` changes; add fixture tests.
2. E1: recompute the band after capping, plus tests for "3.2 m slab is low band" and "16 m tower is mid band".
3. R3: open-space basis by band, and a footprint cap in `buildDesigns`, so designs pass their own open-space row.
4. E4: wire toggles into the engine (spec FR7 criterion).
5. E3 + U1: keep two distinct designs at low heights, and output per-floor footprints for the 3D and plan views.
6. E2 / C2: per-design road-plane cap via `height.ts`.
7. R4, R5: per-threshold inclusivity, and MR33 high-rise access with ข้อ ๓๖ frontage.
8. C1, C3, U4: split `main.ts`, delete stubs and the unused mock rules.
