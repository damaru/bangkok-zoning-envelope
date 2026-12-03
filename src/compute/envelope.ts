// Envelope per tier: plot minus union of per-edge round-cap buffers (plan req 8).
// JSTS per-file ESM imports: geometry methods are reached through the static operation classes.
import type { Pt } from './normalise';
import GeometryFactory from 'jsts/org/locationtech/jts/geom/GeometryFactory.js';
import Coordinate from 'jsts/org/locationtech/jts/geom/Coordinate.js';
import type Geometry from 'jsts/org/locationtech/jts/geom/Geometry.js';
import BufferOp from 'jsts/org/locationtech/jts/operation/buffer/BufferOp.js';
import BufferParameters from 'jsts/org/locationtech/jts/operation/buffer/BufferParameters.js';
import OverlayOp from 'jsts/org/locationtech/jts/operation/overlay/OverlayOp.js';

export const gf = new GeometryFactory();
const QUAD_SEGS = 8; // req 8: quadrantSegments >= 8
const SLIVER_AREA = 0.5; // m2, req 8

const coord = (p: Pt) => new Coordinate(p[0], p[1]);

export function plotGeometry(ring: Pt[]): Geometry {
  const closed = [...ring, ring[0]].map(coord);
  return gf.createPolygon(gf.createLinearRing(closed), []);
}

export function edgeBuffer(a: Pt, b: Pt, distance: number): Geometry {
  const seg = gf.createLineString([coord(a), coord(b)]);
  const params = new BufferParameters(QUAD_SEGS, BufferParameters.CAP_ROUND);
  return BufferOp.bufferOp(seg, distance, params);
}

// envelope = plot minus union_i buffer(edge_i, d_i); distances[i] belongs to edge ring[i] -> ring[i+1].
export function buildEnvelope(ring: Pt[], distances: number[]): Geometry | null {
  if (distances.length !== ring.length) throw new Error('buildEnvelope: one distance per edge');
  let union: Geometry | null = null;
  for (let i = 0; i < ring.length; i++) {
    const buf = edgeBuffer(ring[i], ring[(i + 1) % ring.length], distances[i]);
    union = union ? OverlayOp.overlayOp(union, buf, OverlayOp.UNION) : buf;
  }
  const env = OverlayOp.overlayOp(plotGeometry(ring), union!, OverlayOp.DIFFERENCE);
  return cleanSlivers(env);
}

function cleanSlivers(g: Geometry): Geometry | null {
  if (g.getNumGeometries() === 0 || g.getArea() === 0) return null;
  const parts: Geometry[] = [];
  for (let i = 0; i < g.getNumGeometries(); i++) {
    const part = g.getGeometryN(i);
    if (part.getArea() >= SLIVER_AREA) parts.push(part);
  }
  if (parts.length === 0) return null;
  if (parts.length === 1) return parts[0];
  return gf.createMultiPolygon(parts as any) as unknown as Geometry;
}

// Helpers for tests and callers.
export function areaOfIntersection(a: Geometry, b: Geometry): number {
  return OverlayOp.overlayOp(a, b, OverlayOp.INTERSECTION).getArea();
}
export function containsGeom(outer: Geometry, inner: Geometry): boolean {
  return Math.abs(areaOfIntersection(outer, inner) - inner.getArea()) < 1e-6;
}
