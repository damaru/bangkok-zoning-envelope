// Two concept designs inside the envelope of their band (plan req 21-22). Prototype geometry.
import type Geometry from 'jsts/org/locationtech/jts/geom/Geometry.js';
import BufferOp from 'jsts/org/locationtech/jts/operation/buffer/BufferOp.js';
import BufferParameters from 'jsts/org/locationtech/jts/operation/buffer/BufferParameters.js';
import type { Design, Tier } from './types';
import type { RulesFile } from './rules';
import { openSpaceBasisFor, tierOfHeight } from './rules';
import { maxGfaFar, openSpace } from './far_osr';

function inset(g: Geometry, d: number): Geometry | null {
  const out = BufferOp.bufferOp(g, -d, new BufferParameters(8));
  return out.getArea() > 0 ? out : null;
}

// Largest footprint of this tier's band: plot basis leaves openSpaceMinShare of the plot open;
// largestFloor basis leaves it open beside the largest floor, which is the footprint (podium or slab).
function footprintLimit(tier: Tier, plotArea: number | undefined, r: RulesFile): number {
  const s = r.openSpaceMinShare;
  if (plotArea === undefined || !(s > 0) || !Number.isFinite(s)) return Infinity;
  return openSpaceBasisFor(tier, r) === 'plot' ? plotArea * (1 - s) : plotArea / (1 + s);
}

// Inset g until its area is in [0.995 x target, target] (secant on the inset distance); null if none found.
function fitArea(g: Geometry, target: number): Geometry | null {
  const A = g.getArea();
  if (A <= target) return g;
  const top = Math.sqrt(A);
  const f = (d: number): [Geometry | null, number] => {
    const c = inset(g, d);
    return [c, c ? c.getArea() - target : -target];
  };
  let d0 = 0;
  let f0 = A - target;
  let d1 = Math.min(top, (A - target) / g.getLength());
  let [c1, f1] = f(d1);
  let best: Geometry | null = null;
  for (let i = 0; i < 10; i++) {
    if (c1 && f1 <= 0) {
      best = c1;
      if (f1 >= -0.005 * target) break;
    }
    const d2 = f1 === f0 ? (d0 + d1) / 2 : Math.min(top, Math.max(0, d1 - f1 * (d1 - d0) / (f1 - f0)));
    d0 = d1;
    f0 = f1;
    d1 = d2;
    [c1, f1] = f(d1);
  }
  return best;
}

// Largest total GFA a design with this ground footprint may have: FAR, and OSR (open space >= osr x GFA).
export function designGfaCap(groundFootprint: number, plotArea: number, r: RulesFile): number {
  const far = maxGfaFar(plotArea, r);
  if (!(r.osr > 0) || !Number.isFinite(r.osr)) return far;
  const cap = Math.min(far, openSpace(plotArea, groundFootprint) / r.osr);
  return Number.isNaN(cap) ? far : cap;
}

export type CapFn = (d: Design) => Design | null;
type Kind = 'slab' | 'tower';

// Design of one kind on the envelope of a tier, with a given floor count; null when it cannot be built.
function build(kind: Kind, tier: Tier, floors: number, envelopes: Record<Tier, Geometry | null>, r: RulesFile,
  plotArea: number | undefined):
  { d: Design; fp: Geometry } | null {
  const env0 = envelopes[tier];
  if (!env0) return null;
  const env = fitArea(env0, footprintLimit(tier, plotArea, r));
  if (!env) return null;
  if (kind === 'slab') {
    const a = env.getArea();
    return {
      d: { id: 'slab-midrise', band: tier, floors, floorHeight: r.floorHeight,
        perFloorArea: Array(floors).fill(a), totalGfa: a * floors, groundFootprint: a, coverage: 0, openSpace: 0 },
      fp: env,
    };
  }
  if (floors <= r.podiumFloors) return null;
  const tower = inset(env, r.towerInset);
  if (!tower) return null;
  const podiumA = env.getArea();
  const towerA = tower.getArea();
  const per: number[] = [];
  for (let i = 0; i < floors; i++) per.push(i < r.podiumFloors ? podiumA : towerA);
  return {
    d: { id: 'tower-on-podium', band: tier, floors, floorHeight: r.floorHeight,
      perFloorArea: per, totalGfa: per.reduce((s, x) => s + x, 0), groundFootprint: podiumA, coverage: 0, openSpace: 0 },
    fp: env,
  };
}

// Cap, then re-band from the real height; if the band drops, rebuild on that tier's (larger) envelope and cap again.
// Band only falls as floors fall, so at most 3 passes reach a fixed point (one per tier).
function settle(kind: Kind, tier: Tier, floors: number, envelopes: Record<Tier, Geometry | null>, r: RulesFile,
  capFn: CapFn, plotArea: number | undefined): { d: Design; fp: Geometry } | 'dropped' | null {
  let t = tier;
  for (let pass = 0; pass < 3; pass++) {
    const b = build(kind, t, floors, envelopes, r, plotArea);
    if (!b) return null;
    const c = capFn(b.d);
    if (!c) return 'dropped';
    const band = tierOfHeight(c.floors * r.floorHeight, r);
    if (band === t) return { d: { ...c, band }, fp: b.fp };
    t = band;
  }
  return null;
}

// slab-midrise: floors of one footprint up to the height cap.
// tower-on-podium: podium floors on the band envelope, tower floors on an inset envelope.
// capFn applies the GFA/FAR/OSR caps per design; returned designs are capped and banded by their real height.
export function buildDesigns(
  envelopes: Record<Tier, Geometry | null>,
  heightCap: number,
  r: RulesFile,
  userMax?: number,
  capFn: CapFn = (d) => d,
  plotArea?: number,
): { designs: Design[]; footprints: Record<string, Geometry>; notes: string[] } {
  const designs: Design[] = [];
  const footprints: Record<string, Geometry> = {};
  const notes: string[] = [];
  const capFloors = Math.floor(heightCap / r.floorHeight);
  const maxFloors = userMax !== undefined && Number.isFinite(userMax) ? Math.min(capFloors, Math.floor(userMax)) : capFloors;
  if (maxFloors < 1) return { designs, footprints, notes };

  const start = tierOfHeight(maxFloors * r.floorHeight, r);
  for (const kind of ['slab', 'tower'] as Kind[]) {
    const s = settle(kind, start, maxFloors, envelopes, r, capFn, plotArea);
    if (s === null) continue;
    const id = kind === 'slab' ? 'slab-midrise' : 'tower-on-podium';
    if (s === 'dropped') {
      notes.push(`${id} dropped: no floor fits the FAR/OSR/size-class GFA cap`);
      continue;
    }
    if (s.d.floors < maxFloors) notes.push(`${id} reduced from ${maxFloors} to ${s.d.floors} floors to meet FAR/OSR`);
    designs.push(s.d);
    footprints[id] = s.fp;
  }
  return { designs, footprints, notes };
}
