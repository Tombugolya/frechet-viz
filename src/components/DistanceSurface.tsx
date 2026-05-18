import { useMemo } from 'react';
import * as THREE from 'three';
import { buildSurfaceGrid, type Vec2, type Bounds } from '../math/distance';

interface Props {
  vertex: Vec2;
  color: string;
  bounds: Bounds;
  resolution: number;
  opacity: number;
  visible: boolean;
  zScale: number;
}

export function DistanceSurface({
  vertex,
  color,
  bounds,
  resolution,
  opacity,
  visible,
  zScale,
}: Props) {
  const geometry = useMemo(() => {
    const resX = resolution;
    const resY = resolution;
    const grid = buildSurfaceGrid(vertex, bounds, resX, resY);

    const geo = new THREE.PlaneGeometry(
      bounds.xMax - bounds.xMin,
      bounds.yMax - bounds.yMin,
      resX - 1,
      resY - 1
    );

    // PlaneGeometry vertices are in order: for iy=0..resY-1, ix=0..resX-1
    // but PlaneGeometry creates width segments x height segments
    // width = xMax - xMin (along x), height = yMax - yMin (along y)
    // vertices: (widthSegs+1) * (heightSegs+1), row by row
    // row = iy (height direction), col = ix (width direction)
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      // PlaneGeometry default: x goes from -w/2 to w/2, y goes from h/2 to -h/2
      // We need to remap to our bounds and set z from the grid
      const col = i % resX; // ix
      const row = Math.floor(i / resX); // iy (flipped)

      const x = bounds.xMin + (col / (resX - 1)) * (bounds.xMax - bounds.xMin);
      const y = bounds.yMax - (row / (resY - 1)) * (bounds.yMax - bounds.yMin);
      const z = grid[col * resY + (resY - 1 - row)] * zScale;

      pos.setXYZ(i, x, y, z);
    }

    pos.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
  }, [vertex, bounds, resolution, zScale]);

  if (!visible) return null;

  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        color={color}
        transparent
        opacity={opacity}
        side={THREE.DoubleSide}
        depthWrite={false}
      />
    </mesh>
  );
}
