import type { Vec2 } from './distance';

function cross(o: Vec2, a: Vec2, b: Vec2): number {
  return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
}

export function convexHullIndices(points: Vec2[]): number[] {
  const n = points.length;
  if (n <= 1) return points.map((_, i) => i);

  const indexed = points.map((p, i) => ({ p, i }));
  indexed.sort((a, b) => a.p[0] - b.p[0] || a.p[1] - b.p[1]);

  const lower: number[] = [];
  for (const { p, i } of indexed) {
    while (lower.length >= 2 && cross(points[lower[lower.length - 2]], points[lower[lower.length - 1]], p) <= 0) {
      lower.pop();
    }
    lower.push(i);
  }

  const upper: number[] = [];
  for (let k = indexed.length - 1; k >= 0; k--) {
    const { p, i } = indexed[k];
    while (upper.length >= 2 && cross(points[upper[upper.length - 2]], points[upper[upper.length - 1]], p) <= 0) {
      upper.pop();
    }
    upper.push(i);
  }

  // Remove last point of each half because it's repeated
  lower.pop();
  upper.pop();

  const result = lower.concat(upper);
  // Deduplicate (handles collinear cases)
  return [...new Set(result)];
}

export function convexHull(points: Vec2[]): Vec2[] {
  return convexHullIndices(points).map((i) => points[i]);
}
