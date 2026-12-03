# PRD: Bangkok Zoning Envelope Tool

Status: draft v3 (guide re-check of v2 applied)
Spec: docs/specs/bangkok-zoning-envelope.md (v3, approved)
Decisions: docs/decisions.md
Workspace: greenfield
Related: guide/plan.md, research-docs/bangkok-zoning-domain.md (no verified numbers), docs/data/SOURCES.md (pending)

Governing rule: every numeric value is a PARAMETER in src/rules/bkk-residential-condo.json, not a constant in code. Each parameter has `status: verified | unverified` and a source. Unverified values are applied by default and labelled in the UI. Commonly cited numbers are leads to verify, not facts. Tests never use the production rules file; they use fixtures (see Tests).

## Problem

A Bangkok developer needs to know what can be built on a plot before hiring an architect. Nothing exists in the repo yet. The controlling rules are in Thai ministerial regulations and the 2013 Comprehensive Plan, and they are not scalars: setbacks depend on height band, on wall openings and on distance from the road; the road-width height limit is a sloped plane; the allowed size class depends on road width and frontage. No verified numbers are available yet, so the engine must model these dependencies correctly and take every value from data with its source attached.

## Goal

A static browser app. The user draws a plot on a Bangkok map, clicks the road edge(s) it faces, enters the road width, and picks a building type. For one residential condo zone (2013 plan), the app shows the applicable rules, the buildable envelope in 3D among real OSM buildings and roads, and at least two concept designs with pass/fail checklists. Every change recomputes with no reload. Every result carries "Indicative only, not a legal opinion".

## Non-goals

- All Bangkok zones. One residential condo zone.
- Legal compliance certificate, architectural drawings, structure, cost.
- EIA thresholds and the 2023 MNRE notice (listed as not modelled).
- Cadastral data. The user draws the plot.
- Canal (khlong) setbacks: not modelled unless a simple rule is verified.
- Accounts, server storage, mobile layout, Google 3D tiles.
- FAR bonus, parking, fire access, airport height zones: only if time allows.

## Requirements

Numbering follows spec FR1–FR15 where they overlap.

Rules data
1. `src/rules/bkk-residential-condo.json` holds every value as a parameter: `id`, `value`, `unit`, `zone`, `class` (if any), `baseline` (`property_line` | `road_centreline`), `source` (document, clause, URL), `thai_quote`, `status`.
2. Unverified values are APPLIED by default. The UI labels them "not yet verified". Checklist rows for them show `unverified`, never pass/fail. The user can switch any rule off to see its effect (FR7).
3. Band parameters include `bandScope: building | part` (default `building`, the conservative choice, until verified) and a flag saying whether each band boundary is inclusive (`>=` or `>`). Each has its own clause and status.
4. `scripts/check-rules.ts` fails the build if any parameter lacks `source`, `baseline`, `status`, or (for bands) `bandScope` and inclusivity.

Input and normalisation
5. `Input`: plot polygon (lng/lat); `edges: { id: string; class: 'road' | 'side' | 'rear' | 'waterway'; openings: boolean /* default true */ }[]`; road width `roadWidth: { value: number; source: 'osm' | 'user' }` (W is right-of-way width, property line to property line); `buildingType`; `toggles`.
6. Normalisation before compute: orient the ring counter-clockwise; merge collinear edges and edges shorter than 0.5 m, keeping edge ids stable so classes and openings do not move to other edges when a vertex is dragged. Invalid rings are caught in req 14.

Geometry core (pure, no DOM, no network)
7. Work in UTM 47N (EPSG:32647, proj4). Areas in m², lengths in m.
8. Envelope per height tier: `envelope_t = plot − union_i( buffer(edge_i, d_i(t)) )`, where the buffer uses JSTS with `BufferParameters` CAP_ROUND and quadrantSegments ≥ 8. Round caps give exact distance to the segment everywhere, including reflex vertices, with arc error well under 0.1 m for d ≤ 20 m. Clean slivers below 0.5 m². The subtraction is plot minus the buffers, so the result is inside the plot.
9. `d_i(t) = f(edge class, W, band t, openings_i)`, read from the rules file. Openings `true` gives the larger distance. Road distance with centreline baseline is `d_road = rule − W/2`.
10. Height tiers: `low`, `mid`, `highrise`, split at the band thresholds from the rules file (commonly cited 9 m and 23 m: unverified).
    - `bandScope = building`: the whole building takes the band of its total height. A tower makes its podium high-rise too.
    - `bandScope = part`: each part takes the band of its own height (true stacked tiers).
    A design's floors must sit inside the tier for its band under the chosen scope.
11. Road-width height plane: for a road edge e with width W, the height limit at point p is `h(p) = slope × (dist(p, PL_e) + W) + datum_offset`, where `PL_e` is the property line on the near side of the road (the plot geometry's road boundary, so W is not counted twice) and `dist` is the horizontal distance from p to PL_e. `datum_offset` is the parameterised reference height (clause). Fixture test: a point on the property line gives h = slope × W + datum_offset. With several frontages, the cap at p is the minimum over the applicable planes. The frontage choice (`widest` or `nearest`) is a parameter until verified. `heightCap = { absoluteCap: number | null; roadPlanes: Plane[]; bindingAt(p): number }`.
12. Zone absolute height cap: if the zone has none (common outside special areas; unverified), `absoluteCap = null` and the UI shows "no zone cap". No value is invented. Building-type height limits are only included if a clause names them.
13. Size class: the largest class allowed by W and frontage length (ordinary; large ≥ 2,000 m²; extra-large ≥ 10,000 m²; high-rise ≥ 23 m; road width and frontage per class are parameters, unverified). Each design is capped to this class (GFA and height). A design is not removed for being capped. "Fail with no designs" only when even the smallest condo class is blocked. A public road and a minimum frontage length are required.
14. Invalid plot (self-intersecting, or below minimum area): `envelope: null`, checklist line `invalid-plot` with result fail and a reason, no designs (FR15).
15. Two different no-envelope cases, kept separate:
    - No area left after setbacks: `envelope: null`, reason given (spec criterion: reason and no envelope).
    - Envelope exists but too small for any design (below the minimum footprint or core size): envelope shown, reason given, no designs.
16. Outside the supported zone: no envelope and a clear statement (spec criterion).
17. High-rise clear space (fire access, commonly cited, unverified): a checklist row, and an envelope inset only once verified. Otherwise "not modelled".

GFA, FAR and open space
18. GFA_max is per design: `GFA_max(d) = min(FAR × A, (A − footprint(d)) / OSR)`, where A is plot area. The rules panel shows the plot-level `FAR × A` separately, so the user does not see two different "max GFA" numbers.
19. GFA definition (what counts: parking, basements, roof plant): a parameter, verified or flagged. Per-floor sums and open space use the same basis.
20. Residential minimum open-space share of the plot (commonly cited 30%: unverified) is always checked separately from OSR.

Designs
21. Two designs per building type: tower-on-podium and slab/courtyard mid-rise. Each has a band, floors, floor height, footprint per floor inside the correct tier, and per-floor areas.
22. Per-floor areas sum to the total within 1 m². Coverage, open space and GFA use the req 19 basis.
23. Checklist per design: one row per applicable rule, `pass` | `fail` | `unverified`, the numbers, baseline, source id.

UI and live behaviour
24. MapLibre GL with OpenFreeMap. OSM buildings as `fill-extrusion`: height tag, else levels × 3 m, else 9 m, labelled "estimated".
25. terra-draw for the plot (vertices draggable). The user clicks road edge(s), enters W (labelled user-entered when overriding OSM), and sets openings per edge.
26. Overpass context within 300 m, cached; fallback to bundled `demo-site.geojson`.
27. Envelope tiers and designs as translucent 3D volumes (Three.js custom layer or deck.gl). Each rule has a toggle that shows its layer and can switch the rule off.
28. Any change recomputes within 500 ms on the reference laptop, debounced ~50 ms, no reload.
29. Every result shows "Indicative only, not a legal opinion". Labels use m, m², floors. No placeholders, dev controls or console errors in the production build. Loads under 10 s in incognito, no sign-in.

Tests (Vitest, tests/compute.test.ts; fixtures in tests/fixtures/rules-*.json)
Tests use fixture rule sets with known numbers. They do NOT import the production rules file, so verifying or changing a value does not break them. A separate test checks that the production file is valid (req 4).

30. (27) Rectangle and typology sums: per-floor sums equal totals for both designs (tower-on-podium and slab/courtyard).
31. (28) L-shape: both arms survive. Min distance from the envelope to each edge_i ≥ d_i − 0.1 m. At the reflex vertex, the distance from the envelope to the vertex ≥ d − 0.1 m.
32. (29) Band boundary: at 22.9 m the design uses mid distances; at 23.0 m it uses high-rise distances. Run for `bandScope = building` and `bandScope = part`. Two inclusivity fixtures: one where 23.0 m falls in the high-rise band (`>=`), and one with the opposite inclusivity (`>`), so both branches are covered.
33. Road plane: a tower set back from the road is allowed a taller height than a point nearer the road.
34. (31) OSR binds before FAR on a small plot (GFA_max is the OSR term).
35. (32) Narrow road caps the size class: designs shrink, not removed. Below the smallest class: fail and no designs.
36. Centreline vs property-line baseline gives different d_road.
37. Openings false vs true gives different d_i.
38. Two frontages: widest vs nearest choice gives different caps.
39. Open-space share check (req 20) fails when coverage is too high.
40. (a) Toggling a rule off changes the envelope or numbers (FR7).
41. (b) Unverified rules give `unverified` rows, never pass/fail.
42. (c) `absoluteCap` null gives "no zone cap" and adds no height from that rule.
43. (g) Edge ids stay stable after a vertex drag.
44. (h) Performance: a 40-vertex concave plot computes in under 100 ms in Node (margin for the 500 ms target).
45. (i) Determinism: same input gives the same output.
46. Invalid plot, self-intersecting plot, tiny plot, no-area setbacks, too-small envelope. Two no-envelope cases (req 15) are tested separately.
47. Build-time rules check passes on the production file, and fails on a fixture with a rule missing `source`.

Delivery
48. Public GitHub repo; skeleton deployed to Vercel or Netlify early (timeline T+2h).

## Design / Approach

Structure (greenfield):

```
index.html
src/
  main.ts, store.ts
  compute/
    index.ts          compute(input) -> Result (pure, deterministic)
    frame.ts          lng/lat <-> UTM 47N (proj4)
    normalise.ts      orient CCW, merge short/collinear edges, stable ids (req 6)
    setbacks.ts       d_i(t, class, W, openings) (req 9)
    envelope.ts       plot minus round-cap buffers, per tier (req 8)
    height.ts         bands, road planes, bindingAt (req 10-12)
    sizeclass.ts      W + frontage -> permitted class (req 13)
    far_osr.ts        GFA_max(design), open-space share (req 18-20)
    designs.ts        tower-on-podium, slab/courtyard (req 21-22)
    checklist.ts      rows with status, baseline, source (req 23)
    types.ts
  rules/bkk-residential-condo.json
  data/overpass.ts, demo-site.geojson
  map/map.ts, draw.ts, layers3d.ts
  ui/panels.ts
tests/
  compute.test.ts
  fixtures/rules-*.json
scripts/check-rules.ts
```

Algorithm per compute call
1. Normalise (req 6). Project to metric frame (req 7). Validity check (req 14). A = plot area.
2. Size class from W, frontage length (req 13). If none permitted: fail, no designs.
3. For each tier t in {low, mid, highrise}: d_i(t) from rules (req 9); envelope_t = plot minus union of round-cap buffers, sliver clean-up (req 8). Empty result: no-area case (req 15a). Too small for the smallest design: too-small case (req 15b).
4. Heights: absolute cap (or null), road planes (req 11), bindingAt(p) for clipping.
5. Band scope (req 10): assign each design a band under `building` or `part`.
6. Designs: each uses its band's tier and is capped to the size class. Floors are footprints inside the tier, clipped by the height plane. GFA_max(d) per design (req 18). Per-floor sums (req 22).
7. Checklist rows with status and baseline (req 23).

Key types
- `Input { plot: LngLat[]; edges: { id; class; openings }[]; roadWidth: { value; source: 'osm' | 'user' }; buildingType; toggles }`. `frontageLength` is DERIVED in normalise.ts (sum of road-class edge lengths), not entered by the user.
- `Result { envelopes: Record<Tier, Polygon | null>; heightCap: { absoluteCap: number | null; roadPlanes: Plane[]; bindingAt(p): number }; sizeClass; designs: Design[]; checklist: ChecklistRow[]; notes: string[] }`
- `ChecklistRow { ruleId; label; result: 'pass' | 'fail' | 'unverified'; numbers: string; baseline; sourceId }`

## Open questions

- All rule values are unverified until research clauses return. Target list sent to research-analyst-bangk-4afe1147: height-band setbacks, openings effect, road plane and datum, centreline baseline, size-class table, residential open space, OSR/FAR and GFA definition, high-rise clear space, zone height cap. Still pending.
- `bandScope` (default building) and band inclusivity: verify.
- Frontage choice (widest or nearest) and datum: verify.
- Zone height cap: verify whether one exists.
- Canal setbacks: model or list as not modelled.
- Second building type: only if time allows.

Cut order: FAR bonus, parking, second type, Web Worker, visual polish, canal setbacks. Never cut: concave envelope accuracy, real site context, live updates, two designs with checklists.

Next step (not started): implement `envelope.ts` and the L-shape test first, since it is on the critical path, through `/implement` once the candidate confirms.

## Phases

Added after plan v3 sign-off. The candidate asked for a prototype on mock data first, with the verified data update as a later phase.

### Phase 1: prototype on assumed mock data (in progress)
- Rules come from `src/rules/mock-assumed.json` (copied to `tests/fixtures/rules-mock.json`). Every value is labelled MOCK and `unverified`.
- Working pipeline: normalise, per-tier envelopes (round-cap buffers), road-plane height cap, size class, two designs (slab-midrise, tower-on-podium), checklist rows.
- Checklist rows show `unverified` with the mock numbers ("would pass" or "would fail"), never a real pass/fail.
- Exit: `compute()` runs end to end on the mock file; the tests in `tests/envelope.test.ts` and `tests/compute.test.ts` pass (15 tests); `tsc --noEmit` is clean.
- Not in Phase 1: frame.ts (plot stays in a local metric frame), real map, OSM data, UI, deploy.

### Phase 2: verified data update (later)
- Replace the mock values with verified clauses from the research run (plan req 1-3, 9-13, 20, and the target list). Each value gets `status: verified` with its clause, Thai quote and URL.
- Move production values into `src/rules/bkk-residential-condo.json`. Keep tests on fixtures; add a check that the production file passes `scripts/check-rules.ts`.
- Set the band thresholds, inclusivity and `bandScope` from the verified clauses.
- Replace the placeholder `minRoadWidthToBuild`, size-class widths and frontage rules with verified values.
- Add the demo site (OSM extract in `docs/data/`, with licence and attribution) and wire frame.ts so real lng/lat plots compute in UTM 47N.
- Exit: every production parameter is `verified` or shown as `unverified` in the UI; the checklist can show real pass/fail only for verified rules; tests still pass.

### Phase 3: map, UI and release
- Items t17 to t25 of the bangkok-impl todo list (map, Overpass, drawing, state, 3D layers, panels, perf pass, optional second type, deploy).

### Added after the candidate's place-search request (uncommitted, not yet guide-reviewed)
27. Place search: the user types a place name. Nominatim (ODbL) geocodes it, the map centres on the point, and Overpass (ODbL; mirrors tried in turn) returns building ways within 15 m. The way whose polygon contains the point becomes the plot ring (closing vertex dropped). If none contains it, or Overpass is unavailable, the status says so. Spec FR16.
