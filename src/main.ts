// Browser prototype: draw a plot on the map, set road width and road edge, see envelopes and checklist live.
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { compute } from './compute';
import { setbackFor } from './compute/setbacks';
import { designVolumes } from './compute/volumes';
import { lngLatToMetric, metricToLngLat } from './compute/frame';
import type { Design, Input, Result, Tier } from './compute/types';
import type { RulesFile } from './compute/rules';
import rules from './rules/bkk-residential-condo.json';
import type Geometry from 'jsts/org/locationtech/jts/geom/Geometry.js';
import { pointInRing, findContainingFootprint } from './place/footprint';
import { checkPlot, signedArea, type Pt } from './compute/normalise';
import { ruleSource, NOT_VERIFIED, type Ver } from './rule-source';

type Feat = { type: 'Feature'; properties: Record<string, unknown>; geometry: unknown };
type FC = { type: 'FeatureCollection'; features: Feat[] };

const R = rules as unknown as RulesFile;
const VER = (rules as unknown as { verification: Record<string, Ver> }).verification;
// Serve the MapLibre worker from /public so Vite does not rewrite its URL.
maplibregl.setWorkerUrl(new URL('/maplibre-gl-worker.mjs', window.location.origin).href);
// Citypoint Hotel (OSM node 3877687709, geocoded via Nominatim, ODbL). Initial map view centre only.
const CENTRE: [number, number] = [100.56052, 13.735519];
const TIER_COLOUR: Record<Tier, string> = { low: '#bfdbfe', mid: '#60a5fa', highrise: '#2563eb' };
const TIER_TOP_M: Record<Tier, number> = { low: 9, mid: 23, highrise: 40 };
const DESIGN_COLOUR = '#7c3aed';
const PLOT_COLOUR = '#b45309';
// Supported zone for the demo (Bangkok ย.4 sample bbox, lng/lat). Outside it the tool shows no result.
const ZONE = { minLng: 100.5590, maxLng: 100.5760, minLat: 13.7220, maxLat: 13.7400 }; // demo: Sukhumvit/Asok cache + Citypoint
// Checkbox key -> engine ruleIds it controls (checklist ruleIds are prefixed with the design id).
const RULE_GROUPS: Record<string, string[]> = { far: ['far'], osr: ['osr', 'open-space-share'], height: ['height'], size: ['size-class'] };
// Layer legend checkbox id -> map layer ids it shows or hides.
const LAYER_GROUPS: Record<string, string[]> = {
  'lyr-ctx-bldg': ['context-buildings-3d'],
  'lyr-ctx-roads': ['context-roads-casing', 'context-roads'],
  'lyr-env': ['envelopes-fill', 'envelopes-3d'],
  'lyr-design': ['design-3d'],
  'lyr-plot': ['plot-line', 'plot-open', 'plot-points', 'plot-edges'],
};

const map = new maplibregl.Map({
  container: 'map',
  style: 'https://tiles.openfreemap.org/styles/liberty',
  center: CENTRE,
  zoom: 17.5,
  pitch: 45,
});

// Basemap sprite icons the app does not use: supply a transparent 1x1 image so maplibre does not warn.
map.setMissingStyleImageResolver(async (id) => {
  if (!map.hasImage(id)) map.addImage(id, { width: 1, height: 1, data: new Uint8Array(4) });
});

const BLDG_LEVEL_M = 3;
const BLDG_DEFAULT_M = 9;
const ROAD_WIDTH: maplibregl.ExpressionSpecification = ['match', ['get', 'highway'], ['primary'], 6, ['secondary'], 5, ['tertiary'], 4, 3];

function num(v: unknown): number {
  const n = parseFloat(String(v ?? ''));
  return Number.isFinite(n) ? n : 0;
}

function withHeights(fc: FC): FC {
  for (const f of fc.features) {
    const p = f.properties;
    const h = num(p.height);
    const lv = num(p['building:levels']);
    p.h_m = h > 0 ? h : lv > 0 ? lv * BLDG_LEVEL_M : BLDG_DEFAULT_M;
    p.estimated = !(h > 0);
  }
  return fc;
}

function addContext() {
  map.addSource('context-roads', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addSource('context-buildings', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({ id: 'context-roads-casing', type: 'line', source: 'context-roads',
    paint: { 'line-color': '#cbd5e1', 'line-width': ['+', ROAD_WIDTH, 2] } });
  map.addLayer({ id: 'context-roads', type: 'line', source: 'context-roads',
    paint: { 'line-color': '#ffffff', 'line-width': ROAD_WIDTH } });
  map.addLayer({ id: 'context-buildings-3d', type: 'fill-extrusion', source: 'context-buildings',
    paint: { 'fill-extrusion-color': '#d9dde3', 'fill-extrusion-height': ['get', 'h_m'], 'fill-extrusion-base': 0, 'fill-extrusion-opacity': 0.9 } });
  fetch('/data/zone_roads.geojson').then((r) => r.json()).then((fc: FC) => {
    (map.getSource('context-roads') as maplibregl.GeoJSONSource).setData(fc as never);
  }).catch((e) => console.warn('context roads not loaded', e));
  fetch('/data/zone_buildings.geojson').then((r) => r.json()).then((fc: FC) => {
    (map.getSource('context-buildings') as maplibregl.GeoJSONSource).setData(withHeights(fc) as never);
  }).catch((e) => console.warn('context buildings not loaded', e));
}

let corners: [number, number][] = [];   // lng/lat, as drawn
let closed = false;
let selId: string | null = null;         // selected concept design (default: first)
let last: Result | null = null;

const $ = (id: string) => document.getElementById(id) as HTMLElement;
const rowInput = $('row') as HTMLInputElement;
const floorsInput = $('floors-in') as HTMLInputElement;
let roadTicks: boolean[] = [];           // per plot edge: faces a public road
let edgeMarkers: maplibregl.Marker[] = [];
const ROAD_HIT_PX = 18;                  // edge click target, screen px from the segment

function roadIdxs(): number[] {
  return roadTicks.map((t, i) => (t ? i : -1)).filter((i) => i >= 0);
}

// 40 m x 40 m empty block east of the Ratchadamri / Sukhumvit junction, south of the Krungsri building, west of 7-Eleven.
// Counter-clockwise lng/lat. Clear of OSM buildings and road centrelines by >= 10 m (checked against public/data caches).
function demoPlot(): [number, number][] {
  // Candidate-supplied corners (lng, lat), in order P1 to P4.
  return [[100.561201, 13.735089], [100.561054, 13.734803], [100.561321, 13.734710], [100.561452, 13.734995]];
}

function buildRoadChecks() {
  const box = $('roadEdges');
  box.innerHTML = '';
  roadTicks.forEach((on, i) => {
    const l = document.createElement('label');
    l.className = 'tg';
    const c = document.createElement('input');
    c.type = 'checkbox';
    c.id = `roadchk-${i}`;
    c.checked = on;
    c.addEventListener('change', () => { roadTicks[i] = c.checked; render(); });
    l.append(c, ` Edge ${i + 1}`);
    box.appendChild(l);
  });
}

// Plot maths runs relative to the first corner (UTM values are ~1e6 m, which breaks JSTS tolerances).
function origin(): [number, number] {
  return lngLatToMetric(corners[0]) as [number, number];
}

function geomToLngLat(g: Geometry): [number, number][][] {
  const o = origin();
  const out: [number, number][][] = [];
  for (let i = 0; i < g.getNumGeometries(); i++) {
    const part = g.getGeometryN(i);
    const coords = (part as unknown as { getCoordinates(): { x: number; y: number }[] }).getCoordinates();
    out.push(coords.map((c) => metricToLngLat([c.x + o[0], c.y + o[1]]) as [number, number]));
  }
  return out;
}

function drawOverlays(res: Result | null) {
  const src = map.getSource('envelopes') as maplibregl.GeoJSONSource | undefined;
  if (!src) return;
  const features: Feat[] = [];
  if (res) {
    for (const t of ['highrise', 'mid', 'low'] as Tier[]) {
      const g = res.envelopes[t];
      if (!g) continue;
      for (const poly of geomToLngLat(g)) {
        features.push({ type: 'Feature', properties: { tier: t, colour: TIER_COLOUR[t], h: tierTop(t, res) },
          geometry: { type: 'Polygon', coordinates: [[...poly, poly[0]]] } });
      }
    }
  }
  src?.setData({ type: 'FeatureCollection', features });
}

function tierTop(t: Tier, res: Result): number {
  return t === 'highrise' ? res.heightCap ?? TIER_TOP_M.highrise : TIER_TOP_M[t];
}

// Footprints come from the engine (res.footprints): the podium/slab the design sits on and the engine's tower inset.
function drawDesign(res: Result | null, d?: Design) {
  const src = map.getSource('design-3d') as maplibregl.GeoJSONSource | undefined;
  let vols: ReturnType<typeof designVolumes> = [];
  if (res && d) {
    if (d.id === 'tower-on-podium') {
      const fp = res.footprints?.['tower-on-podium'];
      if (fp) vols = designVolumes(fp.podium, fp.tower, d, R);
    } else {
      const fp = res.footprints?.['slab-midrise'];
      if (fp) vols = designVolumes(fp, null, d, R);
    }
  }
  const features: Feat[] = vols.flatMap((v) => geomToLngLat(v.geom).map((poly) => ({ type: 'Feature' as const,
    properties: { id: d!.id, part: v.part, base: v.base, h: v.top },
    geometry: { type: 'Polygon' as const, coordinates: [[...poly, poly[0]]] } })));
  src?.setData({ type: 'FeatureCollection', features } as FC);
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const VIEW = { w: 470, h: 300, pad: 12 };
const SEC_GROUND = 276;
const SEC_BAND_M = [9, 23];

function svgNode(tag: string, attrs: Record<string, string | number>, txt?: string): SVGElement {
  const e = document.createElementNS(SVG_NS, tag);
  for (const k of Object.keys(attrs)) e.setAttribute(k, String(attrs[k]));
  if (txt !== undefined) e.textContent = txt;
  return e;
}

function emptySvg(svg: SVGSVGElement) {
  svg.replaceChildren(svgNode('text', { x: 12, y: 24, 'font-size': 13, fill: '#64748b' }, 'No plan yet'));
}

function envelopeRings(g: Geometry): Pt[][] {
  const out: Pt[][] = [];
  for (let i = 0; i < g.getNumGeometries(); i++) {
    const part = g.getGeometryN(i) as unknown as { getCoordinates(): { x: number; y: number }[] };
    out.push(part.getCoordinates().map((c) => [c.x, c.y] as Pt));
  }
  return out;
}

function drawPlanView(res: Result | null) {
  const svg = $('planview') as unknown as SVGSVGElement;
  const ring = metricRing();
  if (!res || !ring) { emptySvg(svg); return; }
  const polys: { t: Tier; ring: Pt[] }[] = [];
  for (const t of ['highrise', 'mid', 'low'] as Tier[]) {
    const g = res.envelopes[t];
    if (g) for (const r of envelopeRings(g)) polys.push({ t, ring: r });
  }
  const all = [ring, ...polys.map((p) => p.ring)].flat();
  const x0 = Math.min(...all.map((p) => p[0])), x1 = Math.max(...all.map((p) => p[0]));
  const y0 = Math.min(...all.map((p) => p[1])), y1 = Math.max(...all.map((p) => p[1]));
  const s = Math.min((VIEW.w - 2 * VIEW.pad) / Math.max(x1 - x0, 1e-9), (VIEW.h - 2 * VIEW.pad) / Math.max(y1 - y0, 1e-9));
  const X = (x: number) => VIEW.pad + (x - x0) * s;
  const Y = (y: number) => VIEW.h - VIEW.pad - (y - y0) * s;
  const pts = (r: Pt[]) => r.map((p) => `${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(' ');
  const kids: SVGElement[] = polys.map((p) => svgNode('polygon', { points: pts(p.ring), fill: TIER_COLOUR[p.t], 'fill-opacity': 0.35, stroke: TIER_COLOUR[p.t], 'stroke-width': 1 }));
  kids.push(svgNode('polygon', { points: pts(ring), fill: 'none', stroke: PLOT_COLOUR, 'stroke-width': 1.5 }));
  roadIdxs().forEach((i) => {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    kids.push(svgNode('line', { x1: X(a[0]), y1: Y(a[1]), x2: X(b[0]), y2: Y(b[1]), stroke: PLOT_COLOUR, 'stroke-width': 4, 'stroke-linecap': 'round' }));
  });
  svg.replaceChildren(...kids);
}

function drawSectionView(res: Result | null, d?: Design) {
  const svg = $('sectionview') as unknown as SVGSVGElement;
  if (!res || !d) { emptySvg(svg); return; }
  const boxH = d.floors * d.floorHeight;
  const top = Math.max(boxH, res.heightCap ?? 0, ...SEC_BAND_M) * 1.1;
  const s = (SEC_GROUND - 20) / top;
  const Y = (m: number) => SEC_GROUND - m * s;
  const bw = 140, bx = (VIEW.w - bw) / 2;
  const kids: SVGElement[] = [
    svgNode('line', { x1: 12, y1: SEC_GROUND, x2: VIEW.w - 12, y2: SEC_GROUND, stroke: '#475569', 'stroke-width': 2 }),
    svgNode('rect', { x: bx, y: Y(boxH), width: bw, height: boxH * s, fill: DESIGN_COLOUR, 'fill-opacity': 0.6 }),
    svgNode('text', { x: bx + bw / 2, y: Y(boxH) - 6, 'text-anchor': 'middle', 'font-size': 12, fill: '#0f172a' },
      `${d.id}: ${d.floors} floors × ${d.floorHeight} m`),
    svgNode('text', { x: 12, y: SEC_GROUND + 14, 'font-size': 11, fill: '#64748b' }, 'ground'),
  ];
  const bands: [number, string][] = [[SEC_BAND_M[0], 'mid band'], [SEC_BAND_M[1], 'high-rise band']];
  for (const [m, lbl] of bands) {
    kids.push(svgNode('line', { x1: 12, y1: Y(m), x2: VIEW.w - 12, y2: Y(m), stroke: '#2563eb', 'stroke-width': 1, 'stroke-dasharray': '4 3' }));
    kids.push(svgNode('text', { x: 12, y: Y(m) - 4, 'font-size': 11, fill: '#2563eb' }, `${lbl} ${m} m`));
  }
  if (res.heightCap === null) {
    kids.push(svgNode('text', { x: VIEW.w - 12, y: 14, 'text-anchor': 'end', 'font-size': 11, fill: '#64748b' }, 'no zone cap'));
  } else {
    kids.push(svgNode('line', { x1: 12, y1: Y(res.heightCap), x2: VIEW.w - 12, y2: Y(res.heightCap), stroke: '#dc2626', 'stroke-width': 2 }));
    kids.push(svgNode('text', { x: VIEW.w - 12, y: Y(res.heightCap) - 4, 'text-anchor': 'end', 'font-size': 11, fill: '#dc2626' }, `height cap ${res.heightCap.toFixed(1)} m`));
  }
  svg.replaceChildren(...kids);
}

function drawPlot() {
  if (!map.getSource('plot')) return;
  const coords = closed ? [...corners, corners[0]] : corners;
  (map.getSource('plot') as maplibregl.GeoJSONSource).setData({
    type: 'FeatureCollection',
    features: (corners.length === 0 ? [] : [
      { type: 'Feature', properties: {}, geometry: closed
        ? { type: 'Polygon', coordinates: [coords] }
        : { type: 'LineString', coordinates: coords } },
      ...corners.map((c) => ({ type: 'Feature' as const, properties: {}, geometry: { type: 'Point' as const, coordinates: c } })),
    ]) as Feat[],
  } as FC);
}

function drawEdges() {
  const src = map.getSource('plot-edges') as maplibregl.GeoJSONSource | undefined;
  if (!src) return;
  const n = closed ? corners.length : 0;
  const features = Array.from({ length: n }, (_, i) => ({
    type: 'Feature' as const,
    properties: { sel: roadTicks[i] ? 1 : 0 },
    geometry: { type: 'LineString' as const, coordinates: [corners[i], corners[(i + 1) % n]] },
  }));
  src.setData({ type: 'FeatureCollection', features } as FC);
  edgeMarkers.forEach((m) => m.remove());
  edgeMarkers = Array.from({ length: n }, (_, i) => {
    const a = corners[i], b = corners[(i + 1) % n];
    const el = document.createElement('div');
    el.textContent = String(i + 1);
    el.style.cssText = `pointer-events:none;width:20px;height:20px;line-height:20px;border-radius:10px;text-align:center;font:600 12px sans-serif;color:#fff;background:${roadTicks[i] ? PLOT_COLOUR : '#6b7280'}`;
    return new maplibregl.Marker({ element: el }).setLngLat([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]).addTo(map);
  });
}

function segDist(p: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }): number {
  const dx = b.x - a.x, dy = b.y - a.y;
  const L = dx * dx + dy * dy;
  const t = L ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / L)) : 0;
  return Math.hypot(a.x + t * dx - p.x, a.y + t * dy - p.y);
}

// Index of the plot edge nearest to a screen point, or -1 if none is within ROAD_HIT_PX.
function nearestEdge(p: { x: number; y: number }): number {
  let best = -1, bestD = ROAD_HIT_PX;
  corners.forEach((c, i) => {
    const d = segDist(p, map.project(c), map.project(corners[(i + 1) % corners.length]));
    if (d < bestD) { bestD = d; best = i; }
  });
  return best;
}

function metricRing(): Pt[] | null {
  if (corners.length < 3) return null;
  const o = origin();
  return corners.map((c) => {
    const m = lngLatToMetric(c) as [number, number];
    return [m[0] - o[0], m[1] - o[1]] as Pt;
  });
}

function widthSource(): 'osm' | 'user' {
  return 'user';
}

function inZone(ll: [number, number][]): boolean {
  return ll.every(([x, y]) => x >= ZONE.minLng && x <= ZONE.maxLng && y >= ZONE.minLat && y <= ZONE.maxLat);
}

function ruleToggles(): Record<string, boolean> {
  return Object.fromEntries(Object.keys(RULE_GROUPS).map((k) => [k, ($(`tg-${k}`) as HTMLInputElement).checked]));
}

function hiddenRules(): Set<string> {
  const s = new Set<string>();
  const tg = ruleToggles();
  for (const k of Object.keys(RULE_GROUPS)) {
    if (!tg[k]) RULE_GROUPS[k].forEach((id) => s.add(id));
  }
  return s;
}

function ruleKey(id: string): string {
  return id.slice(id.lastIndexOf(':') + 1);
}

function statusRow(label: string, ok: boolean): string {
  return `<div><label><input type="checkbox" class="status-cb" disabled${ok ? ' checked' : ''}> <span>${label}</span></label></div>`;
}

function updatePlotInfo(metric: Pt[] | null, res: Result | null) {
  const pm = $('plotMsg'), rm = $('roadMsg'), pc = $('plot-coords');
  pc.innerHTML = metric && corners.length ? corners.map(([lng, lat], i) => `<div>P${i + 1} ${lat.toFixed(6)}, ${lng.toFixed(6)}</div>`).join('') : '—';
  if (!metric) { pm.innerHTML = ''; rm.innerHTML = ''; return; }
  const p = checkPlot(metric);
  const inside = inZone(corners);
  const area = res && res.plotArea > 0 ? `Area ${res.plotArea.toFixed(0)} m² · ` : '';
  pm.innerHTML = [
    statusRow(p ? `Invalid polygon: ${p}` : 'Valid polygon (not self-intersecting)', !p),
    statusRow(inside ? 'Inside supported zone (demo area, Sukhumvit / Asok)' : 'Outside supported zone: no result', inside),
    `<div>${area}${metric.length} vertices</div>`,
  ].join('');
  const roadIdx = roadIdxs();
  rm.innerHTML = [
    widthSource() === 'osm' ? '<div>OSM width tag = carriageway only, overridden by user</div>' : '',
    roadIdx.length === 0
      ? statusRow('No public road edge ticked: tick the plot edge(s) that face the road', false)
      : statusRow(res ? `Public road · Frontage (derived): ${res.frontageLength.toFixed(1)} m` : 'Public road', true),
  ].filter(Boolean).join('');
}

function buildInput(): Input | null {
  const metric = metricRing();
  if (!metric) return null;
  const edges = metric.map((_, i) => ({
    id: `e${i}`,
    class: (roadTicks[i] ? 'road' : 'side') as 'road' | 'side',
    openings: true,
  }));
  const fl = Number(floorsInput.value);
  return {
    plot: metric as unknown as Input['plot'],
    edges,
    roadWidth: { value: Number(rowInput.value) || 0, source: widthSource() },
    buildingType: buildingType(),
    toggles: ruleToggles(),
    ...(floorsInput.value.trim() !== '' && Number.isFinite(fl) && fl >= 1 ? { maxFloors: Math.floor(fl) } : {}),
  };
}

function buildingType(): string {
  return document.querySelector<HTMLSelectElement>('#btype')?.value ?? 'condo';
}

// Setback rows from the engine's per-edge distances (res.edgeSetbacks, the tier the envelope is built on).
// Road: no openings extra (MR55 ignores openings). Side/rear: openings included only where the engine applied them.
function setbackPairs(res: Result): [string, string, string][] {
  const road = res.edgeSetbacks.filter((e) => e.cls === 'road');
  const sr = res.edgeSetbacks.filter((e) => e.cls === 'side' || e.cls === 'rear');
  const rows: [string, string, string][] = [];
  if (road.length) {
    const d = [...new Set(road.map((e) => `${e.setback.toFixed(1)} m`))].join(' / ');
    rows.push(['Road setback', 'roadSetbackMr55', `${d} · no openings extra`]);
  }
  if (sr.length) {
    const d = [...new Set(sr.map((e) => `${e.cls} ${e.setback.toFixed(1)} m · ${e.openings ? 'openings included' : 'no openings extra'}`))].join(' · ');
    rows.push(['Side / rear setbacks', 'setbackBase.side', d]);
  }
  return rows;
}

// Always unverified; the title tooltip shows the rules-file clause for the source.
function setbackRows(res: Result): string {
  return setbackPairs(res).map(([lbl, key, txt]) =>
    `<tr><td title="${VER[key]?.clause ?? NOT_VERIFIED}">${lbl}</td><td class="unverified">unverified</td><td>${txt}</td></tr>`).join('');
}

function render() {
  const input = buildInput();
  const metric = metricRing();
  const zoneOk = inZone(corners);
  drawEdges();
  if (!input || !zoneOk) {
    updatePlotInfo(metric, null);
    drawOverlays(null);
    $('results').innerHTML = '';
    $('designs').innerHTML = '';
    $('floors').innerHTML = '';
    last = null;
    $('designSel').innerHTML = '';
    drawDesign(null);
    drawPlanView(null);
    drawSectionView(null);
    $('status').textContent = !input
      ? (corners.length ? `Corners: ${corners.length} (need at least 3)` : 'Draw a plot or load the demo.')
      : 'Outside supported zone: no result.';
    if (!input) $('live').textContent = '';
    $('live').textContent = '';
    syncExport();
    return;
  }
  const t0 = performance.now();
  const res = compute(input, R);
  last = res;
  const ms = performance.now() - t0;
  if (res.heightCap !== null) {
    const capF = Math.max(1, Math.floor(res.heightCap / R.floorHeight));
    floorsInput.max = String(capF);
    if (!floorsInput.dataset.touched) floorsInput.value = String(capF);
  }
  $('live').textContent = `Live: recomputed in ${ms.toFixed(1)} ms · no reload`;
  updatePlotInfo(metric, res);
  drawOverlays(res);
  $('status').textContent = `Plot area ${(res.checklist.length ? '' : '')}${res.sizeClass ? `class ${res.sizeClass}` : 'no size class'}; height cap ${res.heightCap === null ? 'none' : res.heightCap.toFixed(1) + ' m'}`;
  renderResults(res);
  renderDesigns(res);
  syncExport();
}

// Row tint follows the numbers' would-pass / would-fail outcome only, not a verified verdict.
function rowCls(numbers: string): string {
  return numbers.endsWith('would pass') ? 'row-pass' : numbers.endsWith('would fail') ? 'row-fail' : '';
}

// Notes, checklist rows and setback rows. Called from render() and from every design selection.
function renderResults(res: Result) {
  const hidden = hiddenRules();
  const rows = res.checklist.filter((r) => !hidden.has(ruleKey(r.ruleId))).map((r) =>
    `<tr class="${rowCls(r.numbers)}"><td title="${ruleSource(ruleKey(r.ruleId), VER)}">${r.label ?? r.ruleId}</td><td class="${r.result}">${r.result}</td><td>${r.numbers}</td></tr>`).join('');
  $('results').innerHTML = `
    <h3>Checklist</h3><table class="rules"><tr><th>Rule</th><th>Value</th><th>Numbers</th></tr>${rows}${setbackRows(res)}</table>
    <h3>Notes</h3><ul>${res.notes.map((n) => `<li>${n}</li>`).join('')}</ul>
    <div class="notice">Indicative only, not a legal opinion.</div>`;
}

function selectDesign(id: string | null) {
  if (!last) return;
  selId = id;
  renderDesigns(last);
  renderResults(last);
}

function designCard(d: Design, res: Result): string {
  const chk = res.checklist.filter((r) => r.ruleId.startsWith(`${d.id}:`)).map((r) =>
    `<tr class="${rowCls(r.numbers)}"><td>${r.label}</td><td class="${r.result}">${r.result}</td><td>${r.numbers}</td></tr>`).join('');
  return `<div class="card dcard" data-d="${d.id}">
    <div class="dt">${d.id}</div>
    <div class="ds">${d.band} · ${d.floors} floors · GFA ${d.totalGfa.toFixed(0)} m²</div>
    <div class="dm">Coverage ${(d.coverage * 100).toFixed(0)}% · Open space ${d.openSpace.toFixed(0)} m²</div>
    <table class="rules">${chk}</table>
  </div>`;
}

function renderDesigns(res: Result) {
  const cur = res.designs.find((d) => d.id === selId) ?? res.designs[0];
  selId = cur ? cur.id : null;
  $('designSel').innerHTML = res.designs.map((d) =>
    `<option value="${d.id}"${d.id === selId ? ' selected' : ''}>${d.id}</option>`).join('');
  $('designs').innerHTML = cur
    ? designCard(cur, res)
    : '<div class="ds">No concept design fits the rules.</div>';
  drawDesign(res, cur);
  renderFloors(res, cur);
  drawPlanView(res);
  drawSectionView(res, cur);
}

function renderFloors(res: Result, d: Design | undefined) {
  if (!d) { $('floors').innerHTML = ''; return; }
  // Per-floor footprint is not in the result: the per-floor area is shown in both columns.
  const body = d.perFloorArea.map((a, i) => `<tr><td>${i + 1}</td><td>${a.toFixed(1)}</td><td>${a.toFixed(1)}</td></tr>`).join('');
  const far = res.plotArea > 0 ? (d.totalGfa / res.plotArea).toFixed(2) : '—';
  const cov = res.plotArea > 0 ? ((d.groundFootprint / res.plotArea) * 100).toFixed(0) : '—';
  $('floors').innerHTML = `
    <div class="lbl" style="margin-top: 18px">Floor areas</div>
    <div class="ds">${d.id} · ${d.floors} floors selected${floorsInput.value.trim() ? ` (max ${floorsInput.value})` : ''}</div>
    <table class="rules floors"><tr><th>Floor</th><th>Footprint (m²)</th><th>Area (m²)</th></tr>${body}
      <tr><td><b>Total GFA</b></td><td></td><td><b>${d.totalGfa.toFixed(1)}</b></td></tr></table>
    <p class="ds">FAR used ${far} of ${R.far.toFixed(2)} · coverage ${cov}%</p>`;
}

function el(tag: string, txt?: string): HTMLElement {
  const e = document.createElement(tag);
  if (txt !== undefined) e.textContent = txt;
  return e;
}

function reportTable(head: string[], rows: string[][]): HTMLTableElement {
  const t = el('table') as HTMLTableElement;
  const hr = el('tr');
  head.forEach((h) => hr.appendChild(el('th', h)));
  t.appendChild(hr);
  for (const r of rows) {
    const tr = el('tr');
    r.forEach((c) => tr.appendChild(el('td', c)));
    t.appendChild(tr);
  }
  return t;
}

// Fills #print-report from the result and the current inputs; all values go in as text nodes.
function buildReport(res: Result) {
  const rep = $('print-report');
  const cur = res.designs.find((d) => d.id === selId) ?? res.designs[0];
  const hidden = hiddenRules();
  const W = Number(rowInput.value) || 0;
  const band: Tier = cur ? cur.band : 'low';
  const edges = roadIdxs().map((i) => `Edge ${i + 1}`).join(', ') || 'none ticked';
  const verts = metricRing()?.length ?? corners.length;
  const checkRows = res.checklist.filter((r) => !hidden.has(ruleKey(r.ruleId))).map((r) => [r.label ?? r.ruleId, r.result, r.numbers]);
  checkRows.push(...setbackPairs(res).map(([lbl, key, txt]) => [lbl, 'unverified', `${txt} (${VER[key]?.clause ?? NOT_VERIFIED})`]));
  const designRows = res.designs.map((d) => [d.id, String(d.floors), `${d.totalGfa.toFixed(0)} m²`, `${(d.coverage * 100).toFixed(0)}%`]);
  const floorRows = cur ? cur.perFloorArea.map((a, i) => [String(i + 1), a.toFixed(1)]) : [];
  const btype = $('btype') as HTMLSelectElement;

  rep.replaceChildren(
    el('h1', 'Bangkok zoning envelope (prototype) report'),
    el('p', `Date: ${new Date().toISOString().slice(0, 10)}`),
    el('h2', 'Plot'),
    el('p', `Plot area: ${res.plotArea > 0 ? res.plotArea.toFixed(0) + ' m²' : '—'} · Vertices: ${verts}`),
    el('p', `Road edges: ${edges} · Road width W: ${W} m · Frontage (derived): ${res.frontageLength.toFixed(1)} m`),
    el('p', `Building type: ${btype.options[btype.selectedIndex]?.text ?? btype.value}`),
    el('p', `Height cap: ${res.heightCap === null ? 'none' : res.heightCap.toFixed(1) + ' m'} · Size class: ${res.sizeClass ?? 'none'}`),
    el('h2', 'Checklist'),
    reportTable(['Rule', 'Value', 'Numbers'], checkRows),
    el('h2', 'Concept designs'),
    designRows.length
      ? reportTable(['Design', 'Floors', 'GFA', 'Coverage'], designRows)
      : el('p', 'No concept design fits the rules.'),
    el('h2', `Floor areas${cur ? ` · ${cur.id}` : ''}`),
    cur
      ? reportTable(['Floor', 'Area (m²)'], [...floorRows, ['Total GFA', cur.totalGfa.toFixed(1)]])
      : el('p', '—'),
    el('p', 'Indicative only, not a legal opinion.'),
    el('p', 'Prototype: the rules are unverified placeholders for zone ย.4, not checked against a clause.'),
  );
}

function syncExport(): void {
  ($('exportPdf') as HTMLButtonElement).disabled = !last;
}

$('exportPdf').addEventListener('click', () => {
  if (!last) return;
  buildReport(last);
  window.print();
});

function setRoadPlaceholder() {
  roadTicks = corners.map((_, i) => i === 0);
  buildRoadChecks();
}

map.on('load', () => {
  addContext();
  map.addSource('plot', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addSource('envelopes', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({ id: 'envelopes-fill', type: 'fill', source: 'envelopes',
    paint: { 'fill-color': ['get', 'colour'], 'fill-opacity': 0.35 } });
  map.addLayer({ id: 'envelopes-3d', type: 'fill-extrusion', source: 'envelopes',
    paint: { 'fill-extrusion-color': ['get', 'colour'], 'fill-extrusion-height': ['get', 'h'], 'fill-extrusion-base': 0, 'fill-extrusion-opacity': 0.35 } });
  map.addSource('design-3d', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({ id: 'design-3d', type: 'fill-extrusion', source: 'design-3d',
    paint: { 'fill-extrusion-color': DESIGN_COLOUR, 'fill-extrusion-height': ['get', 'h'], 'fill-extrusion-base': ['get', 'base'], 'fill-extrusion-opacity': 0.6 } });
  map.addLayer({ id: 'plot-line', type: 'line', source: 'plot', filter: ['==', ['geometry-type'], 'Polygon'],
    paint: { 'line-color': PLOT_COLOUR, 'line-width': 2 } });
  map.addLayer({ id: 'plot-open', type: 'line', source: 'plot', filter: ['==', ['geometry-type'], 'LineString'],
    paint: { 'line-color': PLOT_COLOUR, 'line-width': 2, 'line-dasharray': [2, 2] } });
  map.addSource('plot-edges', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({ id: 'plot-edges', type: 'line', source: 'plot-edges',
    paint: { 'line-color': PLOT_COLOUR, 'line-width': ['case', ['==', ['get', 'sel'], 1], 6, 1], 'line-opacity': ['case', ['==', ['get', 'sel'], 1], 1, 0.5] } });
  map.addLayer({ id: 'plot-points', type: 'circle', source: 'plot', filter: ['==', ['geometry-type'], 'Point'],
    paint: { 'circle-radius': 4, 'circle-color': PLOT_COLOUR } });
  render();
});

map.on('click', (e: maplibregl.MapMouseEvent) => {
  if (closed) {
    const i = nearestEdge(e.point);
    if (i >= 0) {
      roadTicks[i] = !roadTicks[i];
      ($(`roadchk-${i}`) as HTMLInputElement).checked = roadTicks[i];
      render();
    }
    return;
  }
  const c: [number, number] = [e.lngLat.lng, e.lngLat.lat];
  if (corners.length >= 3) {
    // close if the click is near the first corner
    const first = map.project(corners[0]);
    const p = map.project(c);
    if (Math.hypot(first.x - p.x, first.y - p.y) < 12) {
      closed = true;
      setRoadPlaceholder();
      drawPlot();
      render();
      return;
    }
  }
  corners.push(c);
  setRoadPlaceholder();
  drawPlot();
  render();
});

// Place search: geocode a name (Nominatim, ODbL), then take the OSM building footprint that contains the point
// (Overpass, ODbL) as the plot. Plan req 27 / spec FR16.
async function selectBuildingAtPlace(name: string) {
  const status = $('status');
  // Clear the previous plot first: otherwise a failed search leaves an old plot (e.g. Citypoint) on the map.
  corners = [];
  closed = false;
  drawPlot();
  render();
  status.textContent = 'Searching for place...';
  const geo = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(name)}`,
    { headers: { 'Accept-Language': 'en' } });
  const [hit] = (await geo.json()) as { lat: string; lon: string }[];
  if (!hit) { status.textContent = `No place found for "${name}".`; return; }
  const pt: [number, number] = [Number(hit.lon), Number(hit.lat)];
  map.easeTo({ center: pt, zoom: 18.5 });

  // Local extract first (public/data, ODbL): works when the public Overpass servers are down.
  // Cached demo extracts (public/data, ODbL): zone-wide buildings first, then the Citypoint extract.
  type Cached = { features: { properties: { osm_id: number }; geometry: { coordinates: [number, number][][] } }[] } | null;
  const loadCache = (url: string) => fetch(url).then((r) => (r.ok ? (r.json() as Promise<Cached>) : null)).catch(() => null);
  const caches = [await loadCache('/data/zone_buildings.geojson'), await loadCache('/data/osm_buildings_citypoint.geojson')];
  let localHit: { properties: { osm_id: number }; geometry: { coordinates: [number, number][][] } } | undefined;
  for (const c of caches) {
    localHit = c ? findContainingFootprint(pt, c.features) : undefined;
    if (localHit) break;
  }
  if (localHit) {
    let ring = localHit.geometry.coordinates[0];
    const f0 = ring[0], fl = ring[ring.length - 1];
    if (f0[0] === fl[0] && f0[1] === fl[1]) ring = ring.slice(0, -1);
    corners = ring.map((c) => [c[0], c[1]] as [number, number]);
    closed = true;
    setRoadPlaceholder();
    drawPlot();
    render();
    status.textContent = `Selected OSM building way ${localHit.properties.osm_id} (local extract, ODbL).`;
    return;
  }
  const query = `[out:json][timeout:25];way(around:15,${pt[1]},${pt[0]})[building];out geom;`;
  // Public Overpass servers are often busy; try mirrors in turn.
  const mirrors = [
    'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
  ];
  let data: { elements: { geometry: { lat: number; lon: number }[] }[] } | null = null;
  for (const url of mirrors) {
    status.textContent = `Fetching buildings from ${new URL(url).host}...`;
    try {
      // A hung mirror must not block the rest: abort each attempt after 8 s.
      const ov = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'data=' + encodeURIComponent(query),
        signal: AbortSignal.timeout(8000),
      });
      if (ov.ok) { data = await ov.json(); break; }
    } catch { /* try the next mirror */ }
  }
  if (!data) { status.textContent = 'Building data is unavailable right now (Overpass busy). Try again, or draw the plot.'; return; }
  const way = data.elements.find((e) => pointInRing(pt, e.geometry.map((g) => [g.lon, g.lat] as [number, number])));
  if (!way) { status.textContent = 'No building footprint contains that point. Draw the plot instead.'; return; }
  let ring = way.geometry.map((g) => [g.lon, g.lat] as [number, number]);
  const first = ring[0], last = ring[ring.length - 1];
  if (first[0] === last[0] && first[1] === last[1]) ring = ring.slice(0, -1);
  corners = ring;
  closed = true;
  setRoadPlaceholder();
  drawPlot();
  render();
}

$('findPlace').addEventListener('click', () => {
  const name = (($('place') as HTMLInputElement).value || '').trim();
  if (name) void selectBuildingAtPlace(name);
});

$('demo').addEventListener('click', () => {
  corners = demoPlot();
  closed = true;
  setRoadPlaceholder();
  drawPlot();
  render();
});

$('clear').addEventListener('click', () => {
  corners = [];
  closed = false;
  setRoadPlaceholder();
  drawPlot();
  render();
});

rowInput.addEventListener('input', render);
document.querySelector<HTMLSelectElement>('#btype')?.addEventListener('change', render);
floorsInput.addEventListener('change', () => { floorsInput.dataset.touched = '1'; render(); });
floorsInput.addEventListener('input', () => { floorsInput.dataset.touched = '1'; render(); });
for (const k of Object.keys(RULE_GROUPS)) $(`tg-${k}`).addEventListener('change', render);
const pickDesign = (e: Event) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>('[data-d]');
  if (el) selectDesign(el.dataset.d ?? null);
};
$('designs').addEventListener('click', pickDesign);
$('designSel').addEventListener('change', (e: Event) => {
  selectDesign((e.target as HTMLSelectElement).value);
});

// Side panel resize: drag the grip on the inner edge; width kept within 240 px and 50vw, map fills the rest.
function wireGrip(id: string, side: 'left' | 'right') {
  const g = $(id);
  g.addEventListener('pointerdown', (e: PointerEvent) => {
    const w0 = $(side === 'left' ? 'panel' : 'right').getBoundingClientRect().width;
    const x0 = e.clientX;
    g.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - x0;
      const w = Math.max(240, Math.min(window.innerWidth * 0.5, side === 'left' ? w0 + dx : w0 - dx));
      document.documentElement.style.setProperty(side === 'left' ? '--left-w' : '--right-w', `${w}px`);
    };
    g.addEventListener('pointermove', move);
    g.addEventListener('pointerup', () => {
      g.removeEventListener('pointermove', move);
      map.resize();
    }, { once: true });
  });
}
wireGrip('gripL', 'left');
wireGrip('gripR', 'right');

for (const k of Object.keys(LAYER_GROUPS)) {
  $(k).addEventListener('change', () => {
    const on = ($(k) as HTMLInputElement).checked;
    for (const l of LAYER_GROUPS[k]) if (map.getLayer(l)) map.setLayoutProperty(l, 'visibility', on ? 'visible' : 'none');
  });
}
