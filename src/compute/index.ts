// compute(input, rules) -> Result. Pure and deterministic (plan req 4, 7).
// PROTOTYPE: uses mock rules; plot coordinates are metric until frame.ts (t4) is wired.
import type { ChecklistRow, EdgeClass, Input, Result, Tier } from './types';
import type { RulesFile } from './rules';
import { checkPlot, normalise, type Pt } from './normalise';
import { buildEnvelope, plotGeometry, gf } from './envelope';
import { setbackFor } from './setbacks';
import { buildDesigns, designGfaCap } from './designs';
import { designChecklist } from './checklist';
import { capDesign } from './sizeclass';
import { sizeClassFor, deriveFrontageLength } from './sizeclass';
import DistanceOp from 'jsts/org/locationtech/jts/operation/distance/DistanceOp.js';
import Coordinate from 'jsts/org/locationtech/jts/geom/Coordinate.js';

const TIERS: Tier[] = ['low', 'mid', 'highrise'];

const emptyResult = (notes: string[], rows: ChecklistRow[] = []): Result => ({
  envelopes: { low: null, mid: null, highrise: null },
  heightCap: null, sizeClass: null, plotArea: 0, frontageLength: 0, designs: [], checklist: rows, notes,
});

export function compute(input: Input, r: RulesFile): Result {
  const notes = ['PROTOTYPE: mock rules (assumed, not verified). Do not show as facts.'];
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
  for (const t of TIERS) {
    const d = classes.map((c, i) => setbackFor(c, t, openings[i], r, W));
    envelopes[t] = buildEnvelope(norm.ring, d);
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
  const heightCap = r.roadPlane.slope * (W + dist) + r.roadPlane.datum;

  // size class
  const sc = sizeClassFor(W, frontageLength, r);
  const sizeClass = sc ? sc.id : null;
  if (W < r.minRoadWidthToBuild || !sizeClass) {
    return { ...emptyResult([...notes, `Road width ${W} m is below the minimum ${r.minRoadWidthToBuild} m`], [
      { ruleId: 'road-width', label: 'Minimum road width', result: 'fail',
        numbers: `${W} m vs ${r.minRoadWidthToBuild} m`, baseline: 'property_line', sourceId: 'MOCK' },
    ]), heightCap, sizeClass: null, envelopes: envelopes as Result['envelopes'], plotArea, frontageLength };
  }

  const built = buildDesigns(envelopes as Result['envelopes'], heightCap, r).designs;
  const designs = built.flatMap((d) => {
    const maxGfa = Math.min(designGfaCap(d.groundFootprint, plotArea, r), sc?.maxGfa ?? Infinity);
    const capped = capDesign(d, { maxGfa });
    if (capped) {
      if (capped.floors < d.floors) notes.push(`${d.id} reduced from ${d.floors} to ${capped.floors} floors to meet FAR/OSR`);
      return [capped];
    }
    notes.push(`${d.id} dropped: no floor fits the FAR/OSR/size-class GFA cap`);
    return [];
  });
  const checklist: ChecklistRow[] = [];
  for (const d of designs) {
    const rows = designChecklist(d, plotArea, heightCap, sizeClass, r);
    checklist.push(...rows.map((row) => ({ ...row, ruleId: `${d.id}:${row.ruleId}` })));
    d.coverage = d.groundFootprint / plotArea;
    d.openSpace = plotArea - d.groundFootprint;
  }
  return { envelopes: envelopes as Result['envelopes'], heightCap, sizeClass, plotArea, frontageLength, designs, checklist, notes };
}
