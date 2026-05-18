import type { Vec2 } from './distance';
import { computeRotationFrame, toRotated, rotateVertices, type RotationFrame } from './rotation';
import { convexHullIndices } from './convexHull';

export interface ArbitraryHausdorffResult {
  dH: number;

  distToA: number[];
  distToB: number[];
  maxDistToA: number;
  maxDistToAIndex: number;
  maxDistToB: number;
  maxDistToBIndex: number;

  segmentDists: number[];
  maxSegmentDist: number;
  maxSegmentDistIndex: number;

  winningSide: 'a' | 'b' | 'projection';
  winningVertexIndex: number;
  winningVertex: Vec2;
  closestPointOnSeg: Vec2;

  hullIndices: number[];

  fpvdAtA: { index: number; distance: number };
  fpvdAtB: { index: number; distance: number };

  frame: RotationFrame;
  rotatedVertices: Vec2[];
  rotatedA: Vec2;
  rotatedB: Vec2;

  slope: number;
  intercept: number;
}

function distPointToSegment(
  p: Vec2,
  a: Vec2,
  b: Vec2
): { dist: number; closest: Vec2 } {
  const abx = b[0] - a[0];
  const aby = b[1] - a[1];
  const apx = p[0] - a[0];
  const apy = p[1] - a[1];
  const abLenSq = abx * abx + aby * aby;

  if (abLenSq < 1e-14) {
    const dx = p[0] - a[0];
    const dy = p[1] - a[1];
    return { dist: Math.sqrt(dx * dx + dy * dy), closest: a };
  }

  let t = (apx * abx + apy * aby) / abLenSq;
  t = Math.max(0, Math.min(1, t));

  const closest: Vec2 = [a[0] + t * abx, a[1] + t * aby];
  const dx = p[0] - closest[0];
  const dy = p[1] - closest[1];
  return { dist: Math.sqrt(dx * dx + dy * dy), closest };
}

export function computeArbitraryHausdorff(
  vertices: Vec2[],
  a: Vec2,
  b: Vec2
): ArbitraryHausdorffResult {
  // Rotate around origin, then shift so centroids match (keeps geometry on grid)
  const frame = computeRotationFrame(a, b, [0, 0]);
  const rawRotVerts = rotateVertices(vertices, frame);
  const rawRotA = toRotated(a, frame);
  const rawRotB = toRotated(b, frame);

  const allOrig = [...vertices, a, b];
  const origCx = allOrig.reduce((s, p) => s + p[0], 0) / allOrig.length;
  const origCy = allOrig.reduce((s, p) => s + p[1], 0) / allOrig.length;
  const allRot = [...rawRotVerts, rawRotA, rawRotB];
  const rotCx = allRot.reduce((s, p) => s + p[0], 0) / allRot.length;
  const rotCy = allRot.reduce((s, p) => s + p[1], 0) / allRot.length;
  const shiftX = origCx - rotCx;
  const shiftY = origCy - rotCy;

  const shift = (p: Vec2): Vec2 => [p[0] + shiftX, p[1] + shiftY];
  const rotatedVertices = rawRotVerts.map(shift);
  const rotatedA = shift(rawRotA);
  const rotatedB = shift(rawRotB);

  const hullIndices = convexHullIndices(vertices);

  // Per-vertex distances
  const distToA: number[] = [];
  const distToB: number[] = [];
  const segmentDists: number[] = [];
  const closestPoints: Vec2[] = [];

  let maxDistToA = -Infinity;
  let maxDistToAIndex = 0;
  let maxDistToB = -Infinity;
  let maxDistToBIndex = 0;
  let maxSegmentDist = -Infinity;
  let maxSegmentDistIndex = 0;

  for (let i = 0; i < vertices.length; i++) {
    const v = vertices[i];
    const dA = Math.sqrt((v[0] - a[0]) ** 2 + (v[1] - a[1]) ** 2);
    const dB = Math.sqrt((v[0] - b[0]) ** 2 + (v[1] - b[1]) ** 2);
    const { dist: dSeg, closest } = distPointToSegment(v, a, b);

    distToA.push(dA);
    distToB.push(dB);
    segmentDists.push(dSeg);
    closestPoints.push(closest);

    if (dA > maxDistToA) { maxDistToA = dA; maxDistToAIndex = i; }
    if (dB > maxDistToB) { maxDistToB = dB; maxDistToBIndex = i; }
    if (dSeg > maxSegmentDist) { maxSegmentDist = dSeg; maxSegmentDistIndex = i; }
  }

  // DH(P, ab) = max over all vertices of dist(vertex, segment)
  const dH = maxSegmentDist;
  const winningVertexIndex = maxSegmentDistIndex;
  const winningVertex = vertices[winningVertexIndex];
  const closestPointOnSeg = closestPoints[winningVertexIndex];

  // Determine which part of the segment the winner hits
  const rv = rotatedVertices[winningVertexIndex];
  let winningSide: 'a' | 'b' | 'projection';
  if (rv[0] <= rotatedA[0]) {
    winningSide = 'a';
  } else if (rv[0] >= rotatedB[0]) {
    winningSide = 'b';
  } else {
    winningSide = 'projection';
  }

  // FPVD queries: which hull vertex is furthest from a, from b
  const hullVerts = hullIndices.map((i) => vertices[i]);
  const fpvdAtA = fpvdQueryLocal(a, hullVerts, hullIndices);
  const fpvdAtB = fpvdQueryLocal(b, hullVerts, hullIndices);

  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const slope = dx !== 0 ? dy / dx : Infinity;
  const intercept = isFinite(slope) ? a[1] - slope * a[0] : NaN;

  return {
    dH,
    distToA,
    distToB,
    maxDistToA,
    maxDistToAIndex,
    maxDistToB,
    maxDistToBIndex,
    segmentDists,
    maxSegmentDist,
    maxSegmentDistIndex,
    winningSide,
    winningVertexIndex,
    winningVertex,
    closestPointOnSeg,
    hullIndices,
    fpvdAtA,
    fpvdAtB,
    frame,
    rotatedVertices,
    rotatedA,
    rotatedB,
    slope,
    intercept,
  };
}

function fpvdQueryLocal(
  q: Vec2,
  hullVerts: Vec2[],
  hullOriginalIndices: number[]
): { index: number; distance: number } {
  let maxDist = -Infinity;
  let maxIndex = 0;
  for (let i = 0; i < hullVerts.length; i++) {
    const dx = q[0] - hullVerts[i][0];
    const dy = q[1] - hullVerts[i][1];
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d > maxDist) {
      maxDist = d;
      maxIndex = hullOriginalIndices[i];
    }
  }
  return { index: maxIndex, distance: maxDist };
}

export interface BackwardPairResult {
  distance: number;
  optimalX: number;
}

export function computeBackwardPairDistance(
  p: Vec2,
  q: Vec2,
  alpha: number,
  beta: number
): BackwardPairResult {
  // Line L: y = alpha*x + beta, parameterized by x.
  // Point on line: (x, alpha*x + beta)
  // dist^2 to p: (x - px)^2 + (alpha*x + beta - py)^2
  // dist^2 to q: (x - qx)^2 + (alpha*x + beta - qy)^2
  //
  // We want min_x max(dist(L(x), p), dist(L(x), q))
  // Both distance functions are convex (parabolas in x).
  // The optimal x is where dist(L(x), p) = dist(L(x), q), or at the minimum
  // of the max envelope.

  const distSqToP = (x: number): number => {
    const dy = alpha * x + beta - p[1];
    return (x - p[0]) ** 2 + dy * dy;
  };
  const distSqToQ = (x: number): number => {
    const dy = alpha * x + beta - q[1];
    return (x - q[0]) ** 2 + dy * dy;
  };

  // f(x) = distSq(L(x), p) - distSq(L(x), q)
  // Expanding:
  // = (x - px)^2 + (alpha*x + beta - py)^2 - (x - qx)^2 - (alpha*x + beta - qy)^2
  // = x^2 - 2*px*x + px^2 - x^2 + 2*qx*x - qx^2
  //   + (alpha*x+beta)^2 - 2*py*(alpha*x+beta) + py^2
  //   - (alpha*x+beta)^2 + 2*qy*(alpha*x+beta) - qy^2
  // = 2*(qx - px)*x + (px^2 - qx^2) + 2*(qy - py)*(alpha*x + beta) + (py^2 - qy^2)
  // This is LINEAR in x, so f(x) = Ax + B
  // where A = 2*(qx - px) + 2*alpha*(qy - py)
  //       B = (px^2 - qx^2) + 2*beta*(qy - py) + (py^2 - qy^2)

  const A = 2 * (q[0] - p[0]) + 2 * alpha * (q[1] - p[1]);
  const B = (p[0] ** 2 - q[0] ** 2) + 2 * beta * (q[1] - p[1]) + (p[1] ** 2 - q[1] ** 2);

  let optimalX: number;

  if (Math.abs(A) < 1e-12) {
    // Parallel case: distances are always equal (or one always dominates).
    // Minimize the dominant one. Both are parabolas; minimize the larger at its vertex.
    // Vertex of distSq to p: d/dx [(1+alpha^2)x^2 - 2(px + alpha*(py-beta))x + ...] = 0
    // x_p = (px + alpha*(py - beta)) / (1 + alpha^2)
    const c = 1 + alpha * alpha;
    const xP = (p[0] + alpha * (p[1] - beta)) / c;
    const xQ = (q[0] + alpha * (q[1] - beta)) / c;
    optimalX = (xP + xQ) / 2;
  } else {
    // Crossing at x = -B/A
    optimalX = -B / A;
  }

  const distance = Math.sqrt(Math.max(distSqToP(optimalX), distSqToQ(optimalX)));
  return { distance, optimalX };
}
