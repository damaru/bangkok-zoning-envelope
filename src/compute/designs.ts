// Two concept designs inside the envelope of their band (plan req 21-22). Prototype geometry.
import type Geometry from 'jsts/org/locationtech/jts/geom/Geometry.js';
import BufferOp from 'jsts/org/locationtech/jts/operation/buffer/BufferOp.js';
import BufferParameters from 'jsts/org/locationtech/jts/operation/buffer/BufferParameters.js';
import type { Design, Tier } from './types';
import type { RulesFile } from './rules';
import { tierOfHeight } from './rules';
import { maxGfaFar, openSpace } from './far_osr';

function inset(g: Geometry, d: number): Geometry | null {
  const out = BufferOp.bufferOp(g, -d, new BufferParameters(8));
  return out.getArea() > 0 ? out : null;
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
function build(kind: Kind, tier: Tier, floors: number, envelopes: Record<Tier, Geometry | null>, r: RulesFile):
  { d: Design; fp: Geometry } | null {
  const env = envelopes[tier];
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
  capFn: CapFn): { d: Design; fp: Geometry } | 'dropped' | null {
  let t = tier;
  for (let pass = 0; pass < 3; pass++) {
    const b = build(kind, t, floors, envelopes, r);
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
): { designs: Design[]; footprints: Record<string, Geometry>; notes: string[] } {
  const designs: Design[] = [];
  const footprints: Record<string, Geometry> = {};
  const notes: string[] = [];
  const capFloors = Math.floor(heightCap / r.floorHeight);
  const maxFloors = userMax !== undefined && Number.isFinite(userMax) ? Math.min(capFloors, Math.floor(userMax)) : capFloors;
  if (maxFloors < 1) return { designs, footprints, notes };

  const start = tierOfHeight(maxFloors * r.floorHeight, r);
  for (const kind of ['slab', 'tower'] as Kind[]) {
    const s = settle(kind, start, maxFloors, envelopes, r, capFn);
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
