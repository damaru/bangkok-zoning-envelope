// Height bands per design and road-width height planes (plan req 10-11). Pure.
import type { Tier } from './types';
import type { RulesFile } from './rules';
import { tierOfHeight } from './rules';
import type { Pt } from './normalise';

export type Seg = [Pt, Pt];
export interface RoadEdge { seg: Seg; W: number }
export type RoadPlaneRules = Pick<RulesFile['roadPlane'], 'slope' | 'datum' | 'frontage'>;

// Band of a design from its total height. Under bandScope 'building' the whole building takes this band.
export function bandForDesign(totalHeight: number, r: RulesFile): Tier {
  return tierOfHeight(totalHeight, r);
}

// Per-part bands. partHeights[i] is the height to the top of part i (ground to top).
// 'building': every part takes the band of the tallest part (the building total).
// 'part': each part takes its own band.
export function bandsForDesign(partHeights: number[], r: RulesFile): Tier[] {
  if (r.bands.bandScope === 'part') return partHeights.map((h) => tierOfHeight(h, r));
  const t = bandForDesign(Math.max(...partHeights), r);
  return partHeights.map(() => t);
}

export function distToSegment(p: Pt, [a, b]: Seg): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2));
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

// h(p) = slope * (dist(p, PL_e) + W) + datum, PL_e = road edge segment on the property line.
export function roadPlaneHeight(p: Pt, roadSegment: Seg, W: number, rp: Pick<RoadPlaneRules, 'slope' | 'datum'>): number {
  return rp.slope * (distToSegment(p, roadSegment) + W) + rp.datum;
}

// Frontages that apply at p: 'nearest' keeps the nearest edge; 'widest' keeps the edges with the largest W.
export function applicableEdges(p: Pt, edges: RoadEdge[], frontage: RoadPlaneRules['frontage']): RoadEdge[] {
  if (edges.length === 0) throw new Error('no road edges');
  if (frontage === 'nearest') {
    let best = edges[0];
    let bd = distToSegment(p, best.seg);
    for (const e of edges) {
      const d = distToSegment(p, e.seg);
      if (d < bd) { best = e; bd = d; }
    }
    return [best];
  }
  const wmax = Math.max(...edges.map((e) => e.W));
  return edges.filter((e) => e.W === wmax);
}

// Cap at p: minimum over the applicable road planes.
export function roadCapAt(p: Pt, edges: RoadEdge[], rp: RoadPlaneRules): number {
  return Math.min(...applicableEdges(p, edges, rp.frontage).map((e) => roadPlaneHeight(p, e.seg, e.W, rp)));
}

// Height cap for an envelope given as its boundary points: minimum of the cap over those points (metres).
export function heightCapFor(boundary: Pt[], edges: RoadEdge[], rules: RulesFile): number {
  if (boundary.length === 0) throw new Error('empty boundary');
  return Math.min(...boundary.map((p) => roadCapAt(p, edges, rules.roadPlane)));
}
