export type Vec2 = [number, number];

export interface Bounds {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

/**
 * Distance from query point q to the leftward halfline ←p.
 * Halfline ←p = { (x, py) : x <= px }
 *
 * If qx <= px: perpendicular distance |qy - py|
 * If qx > px:  Euclidean distance to endpoint p
 */
export function distToHalfline(q: Vec2, p: Vec2): number {
  const [qx, qy] = q;
  const [px, py] = p;

  if (qx <= px) {
    return Math.abs(qy - py);
  }
  return Math.sqrt((qx - px) ** 2 + (qy - py) ** 2);
}

/**
 * Upper envelope value: max distance over all halflines, plus which halfline wins.
 */
export function upperEnvelopeValue(
  q: Vec2,
  vertices: Vec2[]
): { dist: number; index: number } {
  let maxDist = -Infinity;
  let maxIndex = 0;

  for (let i = 0; i < vertices.length; i++) {
    const d = distToHalfline(q, vertices[i]);
    if (d > maxDist) {
      maxDist = d;
      maxIndex = i;
    }
  }

  return { dist: maxDist, index: maxIndex };
}

/**
 * Build a grid of z-values for a single halfline's distance surface.
 * Returns Float32Array of size (resX * resY), row-major (y varies fastest... no, x varies outer).
 * Grid order: for ix in 0..resX, for iy in 0..resY => index = ix * resY + iy
 */
export function buildSurfaceGrid(
  p: Vec2,
  bounds: Bounds,
  resX: number,
  resY: number
): Float32Array {
  const data = new Float32Array(resX * resY);
  const dx = (bounds.xMax - bounds.xMin) / (resX - 1);
  const dy = (bounds.yMax - bounds.yMin) / (resY - 1);

  for (let ix = 0; ix < resX; ix++) {
    const x = bounds.xMin + ix * dx;
    for (let iy = 0; iy < resY; iy++) {
      const y = bounds.yMin + iy * dy;
      data[ix * resY + iy] = distToHalfline([x, y], p);
    }
  }

  return data;
}

/**
 * Build envelope grid: at each point, the max distance and which halfline wins.
 */
export function buildEnvelopeGrid(
  vertices: Vec2[],
  bounds: Bounds,
  resX: number,
  resY: number
): { heights: Float32Array; indices: Uint8Array } {
  const heights = new Float32Array(resX * resY);
  const indices = new Uint8Array(resX * resY);
  const dx = (bounds.xMax - bounds.xMin) / (resX - 1);
  const dy = (bounds.yMax - bounds.yMin) / (resY - 1);

  for (let ix = 0; ix < resX; ix++) {
    const x = bounds.xMin + ix * dx;
    for (let iy = 0; iy < resY; iy++) {
      const y = bounds.yMin + iy * dy;
      const { dist, index } = upperEnvelopeValue([x, y], vertices);
      const idx = ix * resY + iy;
      heights[idx] = dist;
      indices[idx] = index;
    }
  }

  return { heights, indices };
}

/**
 * Compute a 1D slice of the envelope along y = queryY, from xMin to xMax.
 * Returns arrays of x positions, heights, and winning indices.
 */
export function envelopeSlice(
  vertices: Vec2[],
  queryY: number,
  xMin: number,
  xMax: number,
  resolution: number
): { xs: Float32Array; heights: Float32Array; indices: Uint8Array } {
  const xs = new Float32Array(resolution);
  const heights = new Float32Array(resolution);
  const indices = new Uint8Array(resolution);
  const dx = (xMax - xMin) / (resolution - 1);

  for (let i = 0; i < resolution; i++) {
    const x = xMin + i * dx;
    xs[i] = x;
    const { dist, index } = upperEnvelopeValue([x, queryY], vertices);
    heights[i] = dist;
    indices[i] = index;
  }

  return { xs, heights, indices };
}

/**
 * Distance from query point q to the rightward halfline →p.
 * Halfline →p = { (x, py) : x >= px }
 *
 * If qx >= px: perpendicular distance |qy - py|
 * If qx < px:  Euclidean distance to endpoint p
 */
export function distToRightHalfline(q: Vec2, p: Vec2): number {
  const [qx, qy] = q;
  const [px, py] = p;

  if (qx >= px) {
    return Math.abs(qy - py);
  }
  return Math.sqrt((qx - px) ** 2 + (qy - py) ** 2);
}

export interface HausdorffResult {
  // Per-vertex distances to leftward rays evaluated at point a
  leftDists: number[];
  // Per-vertex distances to rightward rays evaluated at point b
  rightDists: number[];
  // h←S(a) = max of leftDists
  hLeftA: number;
  hLeftAIndex: number;
  // h→S(b) = max of rightDists
  hRightB: number;
  hRightBIndex: number;
  // DH(P, ab) = max(hLeftA, hRightB)
  dH: number;
  // Which side produced the max: 'left' (a) or 'right' (b)
  winningSide: 'left' | 'right';
  // The vertex index that produced the overall max
  winningVertexIndex: number;
  // The winning vertex coordinates
  winningVertex: Vec2;
}

/**
 * Compute the directed Hausdorff distance inspector values.
 * a = left endpoint of query segment, b = right endpoint.
 */
export function computeHausdorffInspector(
  vertices: Vec2[],
  a: Vec2,
  b: Vec2
): HausdorffResult {
  const leftDists: number[] = [];
  const rightDists: number[] = [];

  let hLeftA = -Infinity;
  let hLeftAIndex = 0;
  let hRightB = -Infinity;
  let hRightBIndex = 0;

  for (let i = 0; i < vertices.length; i++) {
    // Distance from a to leftward halfline ←p_i
    const ld = distToHalfline(a, vertices[i]);
    leftDists.push(ld);
    if (ld > hLeftA) {
      hLeftA = ld;
      hLeftAIndex = i;
    }

    // Distance from b to rightward halfline →p_i
    const rd = distToRightHalfline(b, vertices[i]);
    rightDists.push(rd);
    if (rd > hRightB) {
      hRightB = rd;
      hRightBIndex = i;
    }
  }

  const winningSide = hLeftA >= hRightB ? 'left' : 'right';
  const winningVertexIndex = winningSide === 'left' ? hLeftAIndex : hRightBIndex;

  return {
    leftDists,
    rightDists,
    hLeftA,
    hLeftAIndex,
    hRightB,
    hRightBIndex,
    dH: Math.max(hLeftA, hRightB),
    winningSide,
    winningVertexIndex,
    winningVertex: vertices[winningVertexIndex],
  };
}

// ─── Backward Pairs (DB) Mode ──────────────────────────────────────

/**
 * Upper envelope of rightward rays →p for a set of vertices (prefix S).
 * At each grid point, max distance over all rightward halflines.
 */
export function buildRightEnvelopeGrid(
  vertices: Vec2[],
  bounds: Bounds,
  resX: number,
  resY: number
): { heights: Float32Array; indices: Uint8Array } {
  const heights = new Float32Array(resX * resY);
  const indices = new Uint8Array(resX * resY);
  const dx = (bounds.xMax - bounds.xMin) / (resX - 1);
  const dy = (bounds.yMax - bounds.yMin) / (resY - 1);

  for (let ix = 0; ix < resX; ix++) {
    const x = bounds.xMin + ix * dx;
    for (let iy = 0; iy < resY; iy++) {
      const y = bounds.yMin + iy * dy;
      let maxD = -Infinity;
      let maxI = 0;
      for (let k = 0; k < vertices.length; k++) {
        const d = distToRightHalfline([x, y], vertices[k]);
        if (d > maxD) {
          maxD = d;
          maxI = k;
        }
      }
      const idx = ix * resY + iy;
      heights[idx] = maxD;
      indices[idx] = maxI;
    }
  }

  return { heights, indices };
}

export type Vec3 = [number, number, number];

/**
 * Build both prefix (rightward) and suffix (leftward) envelope grids,
 * and detect the ridge line where they intersect.
 *
 * Ridge detection: for each row (fixed iy), scan along x for sign changes
 * of (red - blue) and interpolate the crossing point.
 */
export function buildBothEnvelopesGrid(
  prefix: Vec2[],
  suffix: Vec2[],
  bounds: Bounds,
  resX: number,
  resY: number
): {
  redHeights: Float32Array;
  blueHeights: Float32Array;
  ridgePoints: Vec3[];
} {
  const redHeights = new Float32Array(resX * resY);
  const blueHeights = new Float32Array(resX * resY);
  const dx = (bounds.xMax - bounds.xMin) / (resX - 1);
  const dy = (bounds.yMax - bounds.yMin) / (resY - 1);

  // Fill both grids
  for (let ix = 0; ix < resX; ix++) {
    const x = bounds.xMin + ix * dx;
    for (let iy = 0; iy < resY; iy++) {
      const y = bounds.yMin + iy * dy;
      const idx = ix * resY + iy;

      // Red: rightward rays from prefix
      let maxR = -Infinity;
      for (let k = 0; k < prefix.length; k++) {
        const d = distToRightHalfline([x, y], prefix[k]);
        if (d > maxR) maxR = d;
      }
      redHeights[idx] = maxR;

      // Blue: leftward rays from suffix
      let maxB = -Infinity;
      for (let k = 0; k < suffix.length; k++) {
        const d = distToHalfline([x, y], suffix[k]);
        if (d > maxB) maxB = d;
      }
      blueHeights[idx] = maxB;
    }
  }

  // Detect ridge: scan each row for sign changes of (red - blue)
  const ridgePoints: Vec3[] = [];
  for (let iy = 0; iy < resY; iy++) {
    const y = bounds.yMin + iy * dy;
    for (let ix = 0; ix < resX - 1; ix++) {
      const idx0 = ix * resY + iy;
      const idx1 = (ix + 1) * resY + iy;
      const diff0 = redHeights[idx0] - blueHeights[idx0];
      const diff1 = redHeights[idx1] - blueHeights[idx1];

      if (diff0 * diff1 < 0) {
        // Sign change — interpolate x
        const t = diff0 / (diff0 - diff1);
        const x0 = bounds.xMin + ix * dx;
        const xCross = x0 + t * dx;
        // Interpolate height (they're equal at the crossing)
        const zCross = redHeights[idx0] + t * (redHeights[idx1] - redHeights[idx0]);
        ridgePoints.push([xCross, y, zCross]);
      } else if (diff0 === 0) {
        const x0 = bounds.xMin + ix * dx;
        ridgePoints.push([x0, y, redHeights[idx0]]);
      }
    }
  }

  // Sort ridge points by y for a continuous line
  ridgePoints.sort((a, b) => a[1] - b[1]);

  return { redHeights, blueHeights, ridgePoints };
}

export interface DBResult {
  dbValue: number;             // h_S(x*) = h_T(x*) — the true bottleneck height
  intersectionX: number;       // x* where h_S = h_T (the geometric crossing)
  bottleneckStartX: number;    // left edge of the plateau where max(h_S,h_T) = dbValue
  bottleneckEndX: number;      // right edge of the plateau (= intersectionX in non-degenerate cases)
  intersectionExists: boolean; // false ⇒ asymptotic case (asymptotes collapse, no strict crossing)
  // Legacy alias kept for existing callers — semantically the "start of the bottleneck".
  dbX: number;
}

/**
 * Bisect on a non-increasing function g, finding x where g crosses zero.
 * Assumes g(lo) > 0 and g(hi) < 0. ~60 iterations → machine precision.
 */
function bisectMonotone(
  g: (x: number) => number,
  lo: number,
  hi: number,
  iters = 60
): number {
  for (let i = 0; i < iters; i++) {
    const mid = (lo + hi) / 2;
    if (g(mid) > 0) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/**
 * Compute D_B(y) — the value of the Backward-Pairs distance at query height y.
 *
 * Mathematically, D_B(y) is determined by the geometric intersection
 *   x*  such that  h_S(x*) = h_T(x*)
 * where
 *   h_S(x) = max over prefix p of dist((x,y), →p)   — non-increasing in x
 *   h_T(x) = max over suffix q of dist((x,y), ←q)   — non-decreasing in x
 *
 * f(x) = h_S(x) − h_T(x) is therefore non-increasing and crosses zero at most
 * once. We bracket the root from the vertex-x extents (decoupled from the
 * visual rendering bounds), expanding outward exponentially until the predicate
 * flips, then bisect.
 *
 * Plateau edges: when one envelope is flat at the level dbValue over an
 * interval, max(h_S, h_T) = dbValue throughout that interval. We binary-search
 * the edges so the visualizer can highlight the "tied leash" range.
 *
 * The unused `xMin/xMax/resolution` parameters are kept for backwards-compat
 * with existing callers; the algorithm no longer depends on them.
 */
export function computeDBAtY(
  prefix: Vec2[],
  suffix: Vec2[],
  y: number,
  _xMin: number,
  _xMax: number,
  _resolution: number
): DBResult {
  const hS = (x: number): number => {
    let m = -Infinity;
    for (let k = 0; k < prefix.length; k++) {
      const d = distToRightHalfline([x, y], prefix[k]);
      if (d > m) m = d;
    }
    return m;
  };
  const hT = (x: number): number => {
    let m = -Infinity;
    for (let k = 0; k < suffix.length; k++) {
      const d = distToHalfline([x, y], suffix[k]);
      if (d > m) m = d;
    }
    return m;
  };
  const f = (x: number): number => hS(x) - hT(x);

  // Step 1: Bracket from vertex-x extents.
  const allXs: number[] = [];
  for (let i = 0; i < prefix.length; i++) allXs.push(prefix[i][0]);
  for (let i = 0; i < suffix.length; i++) allXs.push(suffix[i][0]);
  let lo = allXs.length > 0 ? Math.min(...allXs) : -1;
  let hi = allXs.length > 0 ? Math.max(...allXs) : 1;

  // Exponential expansion until predicate flips.
  let guard = 0;
  while (f(lo) <= 0 && guard++ < 50) lo -= 10;
  guard = 0;
  while (f(hi) >= 0 && guard++ < 50) hi += 10;

  const intersectionExists = f(lo) > 0 && f(hi) < 0;

  // Step 2: Bisect for x*.
  const intersectionX = intersectionExists
    ? bisectMonotone(f, lo, hi)
    : (lo + hi) / 2; // asymptotic fallback — return the asymptote value
  const dbValue = Math.max(hS(intersectionX), hT(intersectionX));

  // Step 3: Plateau edges.
  //   bottleneckStartX = smallest x with h_S(x) ≤ dbValue + ε
  //   bottleneckEndX   = largest  x with h_T(x) ≤ dbValue + ε
  // Both h_S and h_T touch dbValue at intersectionX, so intersectionX is a valid
  // bracket endpoint for each search. Expand the outer endpoints until the
  // monotone function strictly crosses dbValue ± ε.
  const eps = dbValue * 1e-6 + 1e-9;

  let startLo = lo;
  let startGuard = 0;
  while (hS(startLo) <= dbValue + eps && startGuard++ < 50) startLo -= 10;
  const bottleneckStartX =
    hS(startLo) > dbValue + eps
      ? bisectMonotone((x) => hS(x) - dbValue - eps, startLo, intersectionX)
      : intersectionX; // pathological: h_S flat at dbValue everywhere we searched

  let endHi = hi;
  let endGuard = 0;
  while (hT(endHi) <= dbValue + eps && endGuard++ < 50) endHi += 10;
  const bottleneckEndX =
    hT(endHi) > dbValue + eps
      ? bisectMonotone((x) => dbValue + eps - hT(x), intersectionX, endHi)
      : intersectionX;

  return {
    dbValue,
    intersectionX,
    bottleneckStartX,
    bottleneckEndX,
    intersectionExists,
    dbX: bottleneckStartX,
  };
}
