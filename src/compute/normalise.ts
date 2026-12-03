// Plot normalisation and validity (plan req 6, 14). Works in a metric frame (x, y in metres).
export type Pt = [number, number];

export interface NormalisedRing {
  ring: Pt[];          // CCW, closed-open (first point not repeated)
  edgeIds: string[];   // id of each edge, edgeIds[i] is edge from ring[i] to ring[i+1]
}

export function signedArea(ring: Pt[]): number {
  let s = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[(i + 1) % ring.length];
    s += x1 * y2 - x2 * y1;
  }
  return s / 2;
}

function edgeLen(a: Pt, b: Pt): number {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

// Orient CCW, drop vertices that create edges shorter than minEdge (0.5 m, req 6),
// and drop collinear vertices. Edge ids follow the surviving edge that starts at each kept vertex,
// so dragging a vertex does not reassign classes to other edges.
export function normalise(ring: Pt[], edgeIds: string[], minEdge = 0.5): NormalisedRing {
  if (ring.length !== edgeIds.length) throw new Error('normalise: one edge id per edge required');
  let pts = ring.map((p, i) => ({ p, id: edgeIds[i] }));
  if (signedArea(ring) < 0) pts = reverseKeepIds(pts);

  let changed = true;
  while (changed && pts.length > 3) {
    changed = false;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i].p;
      const b = pts[(i + 1) % pts.length].p;
      const c = pts[(i + 2) % pts.length].p;
      const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
      const short = edgeLen(a, b) < minEdge;
      const collinear = Math.abs(cross) < 1e-9;
      if (short || collinear) {
        // remove vertex b; the edge a->b is absorbed, the surviving edge keeps the id of the longer one
        const keepFromA = edgeLen(a, b) >= edgeLen(b, c);
        const ids = pts.map((x) => x.id);
        const idx = (i + 1) % pts.length;
        pts.splice(idx, 1);
        const after = pts.findIndex((x) => x.p === a);
        if (keepFromA) {
          pts[after].id = ids[i];
        } else {
          pts[after].id = ids[(i + 1) % ids.length];
        }
        changed = true;
        break;
      }
    }
  }
  return { ring: pts.map((x) => x.p), edgeIds: pts.map((x) => x.id) };
}

function reverseKeepIds(pts: { p: Pt; id: string }[]) {
  // reversing: edge i (p_i -> p_{i+1}) becomes edge from p_{i+1} -> p_i; keep its id
  const n = pts.length;
  const rev = [];
  for (let i = n - 1; i >= 0; i--) rev.push(pts[i]);
  // after reversal, the edge starting at rev[j] goes to rev[j+1] and is the old edge between them
  const ids = pts.map((x) => x.id);
  return rev.map((x, j) => ({ p: x.p, id: ids[(n - 1 - j - 1 + n * 2) % n] }));
}

export type PlotProblem = 'self-intersecting' | 'too-small' | 'too-few-vertices' | null;

// Validity for req 14. Area threshold is a parameter (default 20 m2, placeholder until verified).
export function checkPlot(ring: Pt[], minArea = 20): PlotProblem {
  if (ring.length < 3) return 'too-few-vertices';
  if (selfIntersects(ring)) return 'self-intersecting';
  if (Math.abs(signedArea(ring)) < minArea) return 'too-small';
  return null;
}

function segInter(p1: Pt, p2: Pt, p3: Pt, p4: Pt): boolean {
  const d = (a: Pt, b: Pt, c: Pt) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const d1 = d(p3, p4, p1), d2 = d(p3, p4, p2), d3 = d(p1, p2, p3), d4 = d(p1, p2, p4);
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
}

function selfIntersects(ring: Pt[]): boolean {
  const n = ring.length;
  for (let i = 0; i < n; i++) {
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      if (segInter(ring[i], ring[(i + 1) % n], ring[j], ring[(j + 1) % n])) return true;
    }
  }
  return false;
}
