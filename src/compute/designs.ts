// Two concept designs inside the envelope of their band (plan req 21-22). Prototype geometry.
import type Geometry from 'jsts/org/locationtech/jts/geom/Geometry.js';
import BufferOp from 'jsts/org/locationtech/jts/operation/buffer/BufferOp.js';
import BufferParameters from 'jsts/org/locationtech/jts/operation/buffer/BufferParameters.js';
import type { Design, Tier } from './types';
import type { RulesFile } from './rules';
import { tierOfHeight } from './rules';

function inset(g: Geometry, d: number): Geometry | null {
  const out = BufferOp.bufferOp(g, -d, new BufferParameters(8));
  return out.getArea() > 0 ? out : null;
}

// slab-midrise: floors of one footprint up to the height cap.
// tower-on-podium: podium floors on the band envelope, tower floors on an inset envelope.
export function buildDesigns(
  envelopes: Record<Tier, Geometry | null>,
  heightCap: number,
  r: RulesFile,
): { designs: Design[]; footprints: Record<string, Geometry> } {
  const designs: Design[] = [];
  const footprints: Record<string, Geometry> = {};
  const maxFloors = Math.floor(heightCap / r.floorHeight);
  if (maxFloors < 1) return { designs, footprints };

  // slab
  const slabFloors = maxFloors;
  const slabBand = tierOfHeight(slabFloors * r.floorHeight, r);
  const slabEnv = envelopes[slabBand];
  if (slabEnv) {
    const a = slabEnv.getArea();
    designs.push({
      id: 'slab-midrise', band: slabBand, floors: slabFloors, floorHeight: r.floorHeight,
      perFloorArea: Array(slabFloors).fill(a), totalGfa: a * slabFloors,
      groundFootprint: a, coverage: 0, openSpace: 0,
    });
    footprints['slab-midrise'] = slabEnv;
  }

  // tower-on-podium
  const tBand = tierOfHeight(maxFloors * r.floorHeight, r);
  const tEnv = envelopes[tBand];
  if (tEnv && maxFloors > r.podiumFloors) {
    const tower = inset(tEnv, r.towerInset);
    if (tower) {
      const podiumA = tEnv.getArea();
      const towerA = tower.getArea();
      const per: number[] = [];
      for (let i = 0; i < maxFloors; i++) per.push(i < r.podiumFloors ? podiumA : towerA);
      designs.push({
        id: 'tower-on-podium', band: tBand, floors: maxFloors, floorHeight: r.floorHeight,
        perFloorArea: per, totalGfa: per.reduce((s, x) => s + x, 0),
        groundFootprint: podiumA, coverage: 0, openSpace: 0,
      });
      footprints['tower-on-podium'] = tEnv;
    }
  }
  return { designs, footprints };
}
