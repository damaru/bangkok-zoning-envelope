// Two concept designs inside the envelope of their band (plan req 21-22). Prototype geometry.
import type Geometry from 'jsts/org/locationtech/jts/geom/Geometry.js';
import BufferOp from 'jsts/org/locationtech/jts/operation/buffer/BufferOp.js';
import BufferParameters from 'jsts/org/locationtech/jts/operation/buffer/BufferParameters.js';
import type { Design, Footprints, Tier } from './types';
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
  if (!best && c1 && f1 > 0 && f1 <= 1e-9 * target) {
    const c2 = inset(g, d1 + 1e-6);
    if (c2 && c2.getArea() <= target && c2.getArea() >= 0.995 * target) best = c2;
  }
  return best;
}

// Largest total GFA a design with this ground footprint may have: FAR, and OSR (open space >= osr x GFA).
// useFar / useOsr false (user switched the rule off) drop that cap.
export function designGfaCap(groundFootprint: number, plotArea: number, r: RulesFile, useFar = true, useOsr = true): number {
  const far = useFar ? maxGfaFar(plotArea, r) : Infinity;
  if (!useOsr || !(r.osr > 0) || !Number.isFinite(r.osr)) return far;
  const cap = Math.min(far, openSpace(plotArea, groundFootprint) / r.osr);
  return Number.isNaN(cap) ? far : cap;
}

export type CapFn = (d: Design) => Design | null;
type Kind = 'slab' | 'tower';

// Per-call memo of the geometry that depends only on tier (fitted envelope, tower inset), so the floor fallback
// does not redo buffer work for every floor count of the same band.
type Memo = Map<string, Geometry | null>;

function fitted(tier: Tier, envelopes: Record<Tier, Geometry | null>, r: RulesFile, plotArea: number | undefined,
  memo: Memo): Geometry | null {
  const k = `env:${tier}`;
  if (!memo.has(k)) {
    const env0 = envelopes[tier];
    memo.set(k, env0 ? fitArea(env0, footprintLimit(tier, plotArea, r)) : null);
  }
  return memo.get(k) ?? null;
}

function towerOf(tier: Tier, env: Geometry, r: RulesFile, memo: Memo): Geometry | null {
  const k = `tower:${tier}`;
  if (!memo.has(k)) memo.set(k, inset(env, r.towerInset));
  return memo.get(k) ?? null;
}

// Design of one kind on the envelope of a tier, with a given floor count; null when it cannot be built.
// fp: the fitted envelope the design sits on; tower: the inset tower (tower-on-podium only).
type Built = { d: Design; fp: Geometry; tower?: Geometry };
function build(kind: Kind, tier: Tier, floors: number, envelopes: Record<Tier, Geometry | null>, r: RulesFile,
  plotArea: number | undefined, memo: Memo): Built | null {
  const env = fitted(tier, envelopes, r, plotArea, memo);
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
  const tower = towerOf(tier, env, r, memo);
  if (!tower) return null;
  const podiumA = env.getArea();
  const towerA = tower.getArea();
  const per: number[] = [];
  for (let i = 0; i < floors; i++) per.push(i < r.podiumFloors ? podiumA : towerA);
  return {
    d: { id: 'tower-on-podium', band: tier, floors, floorHeight: r.floorHeight,
      perFloorArea: per, totalGfa: per.reduce((s, x) => s + x, 0), groundFootprint: podiumA, coverage: 0, openSpace: 0 },
    fp: env,
    tower,
  };
}

// Cap, then re-band from the real height; if the band drops, rebuild on that tier's (larger) envelope and cap again.
// Band only falls as floors fall, so at most 3 passes reach a fixed point (one per tier).
type Settled = Built | { reason: string; capped: boolean };

// Returns a design only when its band equals the tier whose envelope its footprint was built on:
// proof: a pass returns only if band === t, and fp = build(kind, t) is fitted to limit(t) (footprintLimit(t)),
// so footprint <= limit(band) and band = tierOfHeight(c.floors * floorHeight). A pass that moves the band
// is never kept as a label (that would pair a footprint from one tier with another tier's label), so a
// loop that does not settle returns a reason instead of a design.
function settle(kind: Kind, tier: Tier, floors: number, envelopes: Record<Tier, Geometry | null>, r: RulesFile,
  capFn: CapFn, plotArea: number | undefined, memo: Memo): Settled {
  let t = tier;
  for (let pass = 0; pass < 3; pass++) {
    const b = build(kind, t, floors, envelopes, r, plotArea, memo);
    if (!b) return { reason: `no buildable ${t} envelope for ${floors} floors`, capped: false };
    const c = capFn(b.d);
    if (!c) return { reason: 'no floor fits the FAR/OSR/size-class GFA cap', capped: true };
    const band = tierOfHeight(c.floors * r.floorHeight, r);
    if (band === t) return { d: { ...c, band }, fp: b.fp, tower: b.tower };
    t = band;
  }
  return { reason: 'band did not settle', capped: false };
}

// slab-midrise: floors of one footprint up to the height cap.
// tower-on-podium: podium floors on the band envelope, tower floors on an inset envelope.
// capFn applies the GFA/FAR/OSR caps per design; returned designs are capped and banded by their real height.
// plotArea undefined = no open-space-share footprint cap (used when OSR is switched off).
export function buildDesigns(
  envelopes: Record<Tier, Geometry | null>,
  heightCap: number,
  r: RulesFile,
  userMax?: number,
  capFn: CapFn = (d) => d,
  plotArea?: number,
): { designs: Design[]; footprints: Footprints; notes: string[] } {
  const designs: Design[] = [];
  const footprints: Footprints = {};
  const notes: string[] = [];
  const capFloors = Math.floor(heightCap / r.floorHeight);
  const maxFloors = userMax !== undefined && Number.isFinite(userMax) ? Math.min(capFloors, Math.floor(userMax)) : capFloors;
  if (!Number.isFinite(maxFloors)) {
    notes.push('no design built: no height limit and no maxFloors; set maxFloors');
    return { designs, footprints, notes };
  }
  if (maxFloors < 1) {
    notes.push('no design built: height cap or maxFloors allows no floor');
    return { designs, footprints, notes };
  }

  const towerNote = `Tower-on-podium needs more than ${r.podiumFloors} floors to differ from the slab at this height; shown slab only.`;
  const memo: Memo = new Map();
  for (const kind of ['slab', 'tower'] as Kind[]) {
    const id = kind === 'slab' ? 'slab-midrise' : 'tower-on-podium';
    if (kind === 'tower' && maxFloors <= r.podiumFloors) {
      notes.push(towerNote);
      continue;
    }
    const lo = Math.min(maxFloors, kind === 'slab' ? 1 : r.podiumFloors + 1);
    let first: string | undefined;
    let done = false;
    for (let f = maxFloors; f >= lo && !done; f--) {
      const s = settle(kind, tierOfHeight(f * r.floorHeight, r), f, envelopes, r, capFn, plotArea, memo);
      if ('reason' in s) {
        first ??= s.capped ? `${id} dropped: ${s.reason}` : `${id} not built: ${s.reason}`;
        continue;
      }
      if (kind === 'tower' && s.d.floors <= r.podiumFloors) {
        notes.push(towerNote);
        done = true;
        continue;
      }
      if (s.d.floors < maxFloors) notes.push(`${id} reduced from ${maxFloors} to ${s.d.floors} floors to fit the band`);
      designs.push(s.d);
      if (kind === 'slab') footprints['slab-midrise'] = s.fp;
      else if (s.tower) footprints['tower-on-podium'] = { podium: s.fp, tower: s.tower };
      done = true;
    }
    if (!done) notes.push(first ?? `${id} not built: no floor count fits`);
  }
  if (designs.length === 0 && notes.length === 0) notes.push('no design built: no envelope fits');
  return { designs, footprints, notes };
}
