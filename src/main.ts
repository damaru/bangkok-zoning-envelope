// Browser prototype: draw a plot on the map, set road width and road edge, see envelopes and checklist live.
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { compute } from './compute';
import { lngLatToMetric, metricToLngLat } from './compute/frame';
import type { Input, Result, Tier } from './compute/types';
import type { RulesFile } from './compute/rules';
import rules from './rules/bkk-residential-condo.json';
import type Geometry from 'jsts/org/locationtech/jts/geom/Geometry.js';

type Feat = { type: 'Feature'; properties: Record<string, unknown>; geometry: unknown };
type FC = { type: 'FeatureCollection'; features: Feat[] };

const R = rules as unknown as RulesFile;
// Serve the MapLibre worker from /public so Vite does not rewrite its URL.
maplibregl.setWorkerUrl(new URL('/maplibre-gl-worker.mjs', window.location.origin).href);
// Citypoint Hotel (OSM node 3877687709, geocoded via Nominatim, ODbL). Demo square centred 8 m from the node;
// all four corners clear the OSM road centrelines by >= 14 m.
const CENTRE: [number, number] = [100.56052, 13.735519];
const TIER_COLOUR: Record<Tier, string> = { low: '#8bc34a', mid: '#ffb74d', highrise: '#e57373' };

const map = new maplibregl.Map({
  container: 'map',
  style: 'https://tiles.openfreemap.org/styles/liberty',
  center: CENTRE,
  zoom: 17.5,
  pitch: 45,
});

let corners: [number, number][] = [];   // lng/lat, as drawn
let closed = false;

const $ = (id: string) => document.getElementById(id) as HTMLElement;
const rowInput = $('row') as HTMLInputElement;
const roadSelect = $('roadEdge') as HTMLSelectElement;

function demoPlot(): [number, number][] {
  // ~50 m x 50 m square around the centre (1 deg lat ~ 111,320 m; 1 deg lng ~ 111,320 * cos(lat) m)
  const dLat = 25 / 111320;
  const dLng = 25 / (111320 * Math.cos((CENTRE[1] * Math.PI) / 180));
  const [x, y] = CENTRE;
  return [[x - dLng, y - dLat], [x + dLng, y - dLat], [x + dLng, y + dLat], [x - dLng, y + dLat]];
}

function setRoadOptions(n: number) {
  const prev = roadSelect.value;
  roadSelect.innerHTML = '';
  for (let i = 0; i < n; i++) {
    const o = document.createElement('option');
    o.value = String(i);
    o.textContent = `Edge ${i + 1}`;
    roadSelect.appendChild(o);
  }
  if (prev && Number(prev) < n) roadSelect.value = prev;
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
        features.push({ type: 'Feature', properties: { tier: t, colour: TIER_COLOUR[t] },
          geometry: { type: 'Polygon', coordinates: [[...poly, poly[0]]] } });
      }
    }
  }
  src?.setData({ type: 'FeatureCollection', features });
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

function buildInput(): Input | null {
  if (corners.length < 3) return null;
  const o = origin();
  const metric = corners.map((c) => {
    const m = lngLatToMetric(c) as [number, number];
    return [m[0] - o[0], m[1] - o[1]] as [number, number];
  });
  const edges = metric.map((_, i) => ({
    id: `e${i}`,
    class: (i === Number(roadSelect.value) ? 'road' : 'side') as 'road' | 'side',
    openings: true,
  }));
  return {
    plot: metric as unknown as Input['plot'],
    edges,
    roadWidth: { value: Number(rowInput.value) || 0, source: 'user' },
    buildingType: 'condo',
    toggles: {},
  };
}

function render() {
  const input = buildInput();
  if (!input) {
    drawOverlays(null);
    $('results').innerHTML = '';
    $('status').textContent = corners.length ? `Corners: ${corners.length} (need at least 3)` : 'Draw a plot or load the demo.';
    return;
  }
  const res = compute(input, R);
  drawOverlays(res);
  $('status').textContent = `Plot area ${(res.checklist.length ? '' : '')}${res.sizeClass ? `class ${res.sizeClass}` : 'no size class'}; height cap ${res.heightCap === null ? 'none' : res.heightCap.toFixed(1) + ' m'}`;
  const rows = res.checklist.map((r) =>
    `<tr><td>${r.label ?? r.ruleId}</td><td class="${r.result}">${r.result}</td><td>${r.numbers}</td></tr>`).join('');
  const designs = res.designs.map((d) =>
    `<li><b>${d.id}</b>: ${d.floors} floors, GFA ${d.totalGfa.toFixed(0)} m², band ${d.band}</li>`).join('');
  $('results').innerHTML = `
    <h3>Notes</h3><ul>${res.notes.map((n) => `<li>${n}</li>`).join('')}</ul>
    <h3>Designs</h3><ul>${designs || '<li>none</li>'}</ul>
    <h3>Checklist</h3><table><tr><th>Rule</th><th>Result</th><th>Numbers</th></tr>${rows}</table>
    <div class="notice">Indicative only, not a legal opinion.</div>`;
}

function setRoadPlaceholder() {
  setRoadOptions(corners.length);
}

map.on('load', () => {
  map.addSource('plot', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addSource('envelopes', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({ id: 'envelopes-fill', type: 'fill', source: 'envelopes',
    paint: { 'fill-color': ['get', 'colour'], 'fill-opacity': 0.35 } });
  map.addLayer({ id: 'plot-line', type: 'line', source: 'plot', filter: ['==', ['geometry-type'], 'Polygon'],
    paint: { 'line-color': '#1565c0', 'line-width': 2 } });
  map.addLayer({ id: 'plot-open', type: 'line', source: 'plot', filter: ['==', ['geometry-type'], 'LineString'],
    paint: { 'line-color': '#1565c0', 'line-width': 2, 'line-dasharray': [2, 2] } });
  map.addLayer({ id: 'plot-points', type: 'circle', source: 'plot', filter: ['==', ['geometry-type'], 'Point'],
    paint: { 'circle-radius': 4, 'circle-color': '#1565c0' } });
  render();
});

map.on('click', (e: maplibregl.MapMouseEvent) => {
  if (closed) return;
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
function pointInRing(pt: [number, number], ring: [number, number][]): boolean {
  const [x, y] = pt;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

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
    localHit = c?.features.find((f) => pointInRing(pt, f.geometry.coordinates[0]));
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
roadSelect.addEventListener('change', render);
