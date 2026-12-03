// U1: the map draws tower-on-podium as podium + engine tower above it; slab as one extrusion.
import { describe, it, expect } from 'vitest';
import GeometryFactory from 'jsts/org/locationtech/jts/geom/GeometryFactory.js';
import Coordinate from 'jsts/org/locationtech/jts/geom/Coordinate.js';
import BufferOp from 'jsts/org/locationtech/jts/operation/buffer/BufferOp.js';
import BufferParameters from 'jsts/org/locationtech/jts/operation/buffer/BufferParameters.js';
import { designVolumes } from '../src/compute/volumes';
import { compute } from '../src/compute';
import rules from './fixtures/rules-y4.json';
import type { RulesFile } from '../src/compute/rules';
import type { Design, Input } from '../src/compute/types';

const gf = new GeometryFactory();
const sq = (w: number) => gf.createPolygon(gf.createLinearRing([
  new Coordinate(0, 0), new Coordinate(w, 0), new Coordinate(w, w), new Coordinate(0, w), new Coordinate(0, 0),
]), []);
const R = { podiumFloors: 3, towerInset: 3 };

describe('design volumes (U1)', () => {
  it('tower-on-podium above the podium gives two parts: podium then tower on top', () => {
    const vs = designVolumes(sq(30), sq(24), { id: 'tower-on-podium', floors: 10, floorHeight: 3 }, R);
    expect(vs.map((v) => v.part)).toEqual(['podium', 'tower']);
    expect(vs[0]).toMatchObject({ base: 0, top: 9 });
    expect(vs[1].base).toBe(9);
    expect(vs[1].top).toBe(30);
    expect(vs[1].geom.getArea()).toBeCloseTo(24 * 24, 6);
    expect(vs[0].geom.getArea()).toBeCloseTo(30 * 30, 6);
  });

  it('tower-on-podium at or below the podium height gives one part', () => {
    const vs = designVolumes(sq(30), sq(24), { id: 'tower-on-podium', floors: 3, floorHeight: 3 }, R);
    expect(vs).toHaveLength(1);
    expect(vs[0]).toMatchObject({ base: 0, top: 9 });
  });

  it('slab-midrise gives one part extruded to floors x floorHeight', () => {
    const vs = designVolumes(sq(30), null, { id: 'slab-midrise', floors: 7, floorHeight: 3 }, R);
    expect(vs).toHaveLength(1);
    expect(vs[0]).toMatchObject({ part: 'slab', base: 0, top: 21 });
  });
});

const plotInput = (w: number, d: number, extra: Partial<Input> = {}): Input => ({
  plot: [[0, 0], [w, 0], [w, d], [0, d]],
  edges: [
    { id: 'r', class: 'road', openings: true },
    { id: 's1', class: 'side', openings: true },
    { id: 'b', class: 'rear', openings: true },
    { id: 's2', class: 'side', openings: true },
  ],
  roadWidth: { value: 10, source: 'user' },
  buildingType: 'condo',
  toggles: {},
  ...extra,
});

describe('engine tower footprint (U1 review)', () => {
  const RR = rules as unknown as RulesFile;

  it('tower polygon from compute is the engine inset: smaller than podium, equals upper-floor area', () => {
    const res = compute(plotInput(14, 80, { maxFloors: 4 }), RR);
    const tower = res.designs.find((x: Design) => x.id === 'tower-on-podium');
    const fp = res.footprints?.['tower-on-podium'];
    expect(tower).toBeDefined();
    expect(fp).toBeDefined();
    const podA = fp!.podium.getArea();
    const towerA = fp!.tower.getArea();
    expect(towerA).toBeLessThan(podA);
    expect(podA).toBeCloseTo(tower!.perFloorArea[0], 6);
    expect(towerA).toBeCloseTo(tower!.perFloorArea[tower!.floors - 1], 6);
    expect(towerA).toBeCloseTo(tower!.perFloorArea[RR.podiumFloors], 6);
    const engineInset = BufferOp.bufferOp(fp!.podium, -RR.towerInset, new BufferParameters(8)).getArea();
    expect(towerA).toBeCloseTo(engineInset, 6);
  });
});
