// Critical-path tests (plan tests 31 and 46). Fixture-only: distances are given directly, no production rules.
import { describe, it, expect } from 'vitest';
import GeometryFactory from 'jsts/org/locationtech/jts/geom/GeometryFactory.js';
import Coordinate from 'jsts/org/locationtech/jts/geom/Coordinate.js';
import DistanceOp from 'jsts/org/locationtech/jts/operation/distance/DistanceOp.js';
import { buildEnvelope, plotGeometry, containsGeom } from '../src/compute/envelope';
import { checkPlot, normalise, signedArea } from '../src/compute/normalise';
import type { Pt } from '../src/compute/normalise';

const gf = new GeometryFactory();
const c = (p: Pt) => new Coordinate(p[0], p[1]);
const seg = (a: Pt, b: Pt) => gf.createLineString([c(a), c(b)]);
const pt = (p: Pt) => gf.createPoint(c(p));

// L-shaped plot, 20 m x 20 m with a 10 m x 10 m notch cut from the top-right corner.
const L: Pt[] = [[0, 0], [20, 0], [20, 10], [10, 10], [10, 20], [0, 20]];
const D = 2; // fixture distance for every edge

describe('envelope (test 31): L-shape', () => {
  const env = buildEnvelope(L, L.map(() => D))!;

  it('keeps both arms of the L (interior points stay inside)', () => {
    expect(containsGeom(env, pt([16, 5]))).toBe(true); // bottom arm
    expect(containsGeom(env, pt([5, 16]))).toBe(true); // left arm
  });

  it('keeps at least d - 0.1 m from every plot edge', () => {
    for (let i = 0; i < L.length; i++) {
      const dist = DistanceOp.distance(env, seg(L[i], L[(i + 1) % L.length]));
      expect(dist).toBeGreaterThanOrEqual(D - 0.1);
    }
  });

  it('keeps d - 0.1 m from the reflex vertex (10,10)', () => {
    expect(DistanceOp.distance(env, pt([10, 10]))).toBeGreaterThanOrEqual(D - 0.1);
  });

  it('lies inside the plot', () => {
    expect(containsGeom(plotGeometry(L), env)).toBe(true);
  });
});

describe('plot validity (test 46)', () => {
  it('flags a self-intersecting plot', () => {
    expect(checkPlot([[0, 0], [10, 10], [10, 0], [0, 10]])).toBe('self-intersecting');
  });
  it('flags a tiny plot', () => {
    expect(checkPlot([[0, 0], [2, 0], [2, 2], [0, 2]])).toBe('too-small');
  });
  it('accepts the L-shape', () => {
    expect(checkPlot(L)).toBeNull();
  });
});

describe('normalise', () => {
  it('orients the ring counter-clockwise', () => {
    const cw = [...L].reverse();
    const n = normalise(cw, cw.map((_, i) => `e${i}`));
    expect(signedArea(n.ring)).toBeGreaterThan(0);
  });
  it('drops collinear vertices and keeps one id per edge', () => {
    const ring: Pt[] = [[0, 0], [5, 0], [10, 0], [10, 10], [0, 10]];
    const n = normalise(ring, ['a', 'b', 'c', 'd', 'e']);
    expect(n.ring.length).toBe(4);
    expect(n.edgeIds.length).toBe(4);
  });
});
