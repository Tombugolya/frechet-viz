import type { Vec2, Bounds } from './distance';

export function fpvdQuery(
  q: Vec2,
  hullVertices: Vec2[]
): { index: number; distance: number } {
  let maxDist = -Infinity;
  let maxIndex = 0;
  for (let i = 0; i < hullVertices.length; i++) {
    const dx = q[0] - hullVertices[i][0];
    const dy = q[1] - hullVertices[i][1];
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d > maxDist) {
      maxDist = d;
      maxIndex = i;
    }
  }
  return { index: maxIndex, distance: maxDist };
}

export function buildFPVDGrid(
  hullVertices: Vec2[],
  bounds: Bounds,
  resX: number,
  resY: number
): { distances: Float32Array; indices: Uint8Array } {
  const distances = new Float32Array(resX * resY);
  const indices = new Uint8Array(resX * resY);
  const dx = (bounds.xMax - bounds.xMin) / (resX - 1);
  const dy = (bounds.yMax - bounds.yMin) / (resY - 1);

  for (let ix = 0; ix < resX; ix++) {
    const x = bounds.xMin + ix * dx;
    for (let iy = 0; iy < resY; iy++) {
      const y = bounds.yMin + iy * dy;
      const { index, distance } = fpvdQuery([x, y], hullVertices);
      const idx = ix * resY + iy;
      distances[idx] = distance;
      indices[idx] = index;
    }
  }

  return { distances, indices };
}
