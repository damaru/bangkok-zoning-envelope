// compute(input, rules) -> Result. Pure and deterministic (plan req 4, 7).
// PROTOTYPE: uses mock rules; plot coordinates are metric until frame.ts (t4) is wired.
import type { ChecklistRow, Design, EdgeClass, Input, Result, Tier } from './types';
import type { RulesFile } from './rules';
import { checkPlot, normalise, type Pt } from './normalise';
import { buildEnvelope, plotGeometry, gf } from './envelope';
import { setbackFor } from './setbacks';
import { buildDesigns, designGfaCap } from './designs';
import { designChecklist } from './checklist';
import { capDesign } from './sizeclass';
import { sizeClassFor, deriveFrontageLength } from './sizeclass';
import { highRiseAccess } from './access';
import { BUILDING_TYPES, type BuildingTypeId } from './buildingTypes';
import DistanceOp from 'jsts/org/locationtech/jts/operation/distance/DistanceOp.js';
import Coordinate from 'jsts/org/locationtech/jts/geom/Coordinate.js';

const TIERS: Tier[] = ['low', 'mid', 'highrise'];

// Type overrides applied to a copy of the rules; unknown types fall back to condo (no overrides).
function typeRules(base: RulesFile, tid: BuildingTypeId): RulesFile {
  const out = { ...base } as Record<string, unknown>;
  for (const [k, v] of Object.entries(BUILDING_TYPES[tid].rules)) out[k] = v.value;
  return out as unknown as RulesFile;
}

// Extra checklist rows a type adds per design; always unverified.
function typeRows(tid: BuildingTypeId, d: Design, plotArea: number): ChecklistRow[] {
  const bt = BUILDING_TYPES[tid];
  const rows: ChecklistRow[] = [];
  const base = { baseline: 'property_line' as const, sourceId: 'PROTOTYPE' };
  if (bt.maxHeight) {
    const h = d.floors * d.floorHeight;
    rows.push({ ruleId: `${tid}-max-height`, label: 'Hotel max height', result: 'unverified',
      numbers: `height ${h.toFixed(1)} m vs max ${bt.maxHeight.value} m — ${h <= bt.maxHeight.value ? 'would pass' : 'would fail'}`, ...base });
  }
  if (bt.farCap) {
    const cap = bt.farCap.value * plotArea;
    rows.push({ ruleId: `${tid}-far-cap`, label: 'Utility FAR cap', result: 'unverified',
      numbers: `GFA ${d.totalGfa.toFixed(0)} m2 vs ${cap.toFixed(0)} m2 (${bt.farCap.value} x plot) — ${d.totalGfa <= cap ? 'would pass' : 'would fail'}`, ...base });
  }
  return rows;
}

const emptyResult = (notes: string[], rows: ChecklistRow[] = []): Result => ({
  envelopes: { low: null, mid: null, highrise: null },
  edgeSetbacks: [], edgeSetbackTier: 'low',
  heightCap: null, sizeClass: null, plotArea: 0, frontageLength: 0, designs: [], checklist: rows, notes,
});

export function compute(input: Input, r0: RulesFile): Result {
  const notes = ['PROTOTYPE: mock rules (assumed, not verified). Do not show as facts.'];
  const on = (k: string) => input.toggles?.[k] !== false;
  for (const [k, label] of [['far', 'FAR cap'], ['osr', 'OSR cap'], ['height', 'Height cap'], ['size', 'Size-class cap']] as const) {
    if (!on(k)) notes.push(`${label} switched off by the user`);
  }
  const tid: BuildingTypeId = Object.hasOwn(BUILDING_TYPES, input.buildingType) ? input.buildingType as BuildingTypeId : 'condo';
  const r = typeRules(r0, tid);
  const pts: Pt[] = input.plot.map((p) => [p[0], p[1]] as Pt);
  const problem = checkPlot(pts);
  if (problem) {
    return emptyResult([...notes, `Invalid plot: ${problem}`], [
      { ruleId: 'invalid-plot', label: 'Plot is valid', result: 'fail', numbers: problem,
        baseline: 'property_line', sourceId: 'validity' },
    ]);
  }

  const ids = input.edges.map((e) => e.id);
  const norm = normalise(pts, ids);
  const edgeOf = new Map(input.edges.map((e) => [e.id, e]));
  const classes: EdgeClass[] = norm.edgeIds.map((id) => edgeOf.get(id)?.class ?? 'side');
  const openings: boolean[] = norm.edgeIds.map((id) => edgeOf.get(id)?.openings ?? true);
  const W = input.roadWidth.value;
  const plotArea = plotGeometry(norm.ring).getArea();

  const frontageLength = deriveFrontageLength(norm.ring, classes);
  const roadIdx = classes.map((c, i) => (c === 'road' ? i : -1)).filter((i) => i >= 0);
  if (roadIdx.length === 0) {
    return emptyResult([...notes, 'No road frontage: a public road is required'], [
      { ruleId: 'road-frontage', label: 'Public road frontage', result: 'fail',
        numbers: 'no road edge selected', baseline: 'property_line', sourceId: 'MOCK' },
    ]);
  }

  // envelopes per tier
  const envelopes = {} as Record<Tier, ReturnType<typeof buildEnvelope>>;
  let edgeSetbacks: Result['edgeSetbacks'] = [];
  for (const t of TIERS) {
    const d = classes.map((c, i) => setbackFor(c, t, openings[i], r, W));
    if (t === 'low') edgeSetbacks = d.map((setback, i) => ({ edgeId: norm.edgeIds[i], cls: classes[i], setback, openings: openings[i] }));
    envelopes[t] = buildEnvelope(norm.ring, d);
  }
  if (r.roadSetbackMr55 && r.roadUnder6 && W < 6) {
    notes.push('Road under 6 m: setback uses the unverified centre-line rule (MR55, not verified).');
  }

  // height cap from the road plane: h = slope * (W + dist(envelope, road edge)) + datum
  const ring = norm.ring;
  const roadSegs = roadIdx.map((i) =>
    gf.createLineString([new Coordinate(ring[i][0], ring[i][1]), new Coordinate(ring[(i + 1) % ring.length][0], ring[(i + 1) % ring.length][1])]));
  const env0 = envelopes.low ?? envelopes.mid ?? envelopes.highrise;
  if (!env0) {
    return emptyResult([...notes, 'No area left after setbacks'], [
      { ruleId: 'setbacks', label: 'Area after setbacks', result: 'fail',
        numbers: 'no buildable area', baseline: 'property_line', sourceId: 'MOCK' },
    ]);
  }
  const dist = Math.min(...roadSegs.map((s) => DistanceOp.distance(env0, s)));
  let heightCap = on('height') ? r.roadPlane.slope * (W + dist) + r.roadPlane.datum : Infinity;
  const acc = highRiseAccess(frontageLength, W, plotArea, r);
  if (acc && !acc.ok) {
    heightCap = Math.min(heightCap, r.bands.highrise - 0.01);
    notes.push(`High-rise access test failed (MR33 ข้อ ๒, unverified): height capped below ${r.bands.highrise} m`);
  }
  const hCap: number | null = Number.isFinite(heightCap) ? heightCap : null;

  // size class
  const sc = sizeClassFor(W, frontageLength, r);
  const sizeClass = sc ? sc.id : null;
  if (W < r.minRoadWidthToBuild || !sizeClass) {
    return { ...emptyResult([...notes, `Road width ${W} m is below the minimum ${r.minRoadWidthToBuild} m`], [
      { ruleId: 'road-width', label: 'Minimum road width', result: 'fail',
        numbers: `${W} m vs ${r.minRoadWidthToBuild} m`, baseline: 'property_line', sourceId: 'MOCK' },
    ]), heightCap: hCap, sizeClass: null, envelopes: envelopes as Result['envelopes'], edgeSetbacks, edgeSetbackTier: 'low', plotArea, frontageLength };
  }

  const capFn = (d: Design) => capDesign(d, { maxGfa: Math.min(designGfaCap(d.groundFootprint, plotArea, r, on('far'), on('osr')), on('size') ? sc?.maxGfa ?? Infinity : Infinity) });
  const built = buildDesigns(envelopes as Result['envelopes'], heightCap, r, input.maxFloors, capFn, on('osr') ? plotArea : undefined);
  notes.push(...built.notes);
  const designs = built.designs;
  const lbe = r.lowBuildingExemption;
  if (lbe && designs.some((d) => d.floors <= lbe.maxStoreys && d.floors * d.floorHeight <= lbe.maxHeightM)) {
    notes.push('low-building exemption may apply (not modelled)');
  }
  const checklist: ChecklistRow[] = [];
  for (const d of designs) {
    const rows = designChecklist(d, plotArea, hCap, sizeClass, r);
    const extra = typeRows(tid, d, plotArea);
    checklist.push(...[...rows, ...extra].map((row) => ({ ...row, ruleId: `${d.id}:${row.ruleId}` })));
    d.coverage = d.groundFootprint / plotArea;
    d.openSpace = plotArea - d.groundFootprint;
  }
  if (acc) {
    const word = acc.ok ? 'would pass' : 'would fail';
    checklist.push({ ruleId: 'highrise-access', label: 'High-rise access (MR33 ข้อ ๒)', result: 'unverified',
      numbers: `frontage ${acc.frontage.toFixed(1)} m vs ${acc.minFrontage} m; road ${acc.width} m vs ${acc.minWidth} m: ${word} (rule unverified)`,
      baseline: 'property_line', sourceId: 'MR33' });
  }
  return { envelopes: envelopes as Result['envelopes'], edgeSetbacks, edgeSetbackTier: 'low', footprints: built.footprints, heightCap: hCap, sizeClass, plotArea, frontageLength, designs, checklist, notes };
}
