import { useMemo } from 'react';
import * as THREE from 'three';
import { buildEnvelopeGrid, type Vec2, type Bounds } from '../math/distance';

interface Props {
  vertices: Vec2[];
  colors: string[];
  bounds: Bounds;
  resolution: number;
  opacity: number;
  visible: boolean;
  zScale: number;
}

export function UpperEnvelope({
  vertices,
  colors,
  bounds,
  resolution,
  opacity,
  visible,
  zScale,
}: Props) {
  const geometry = useMemo(() => {
    const resX = resolution;
    const resY = resolution;
    const { heights, indices } = buildEnvelopeGrid(vertices, bounds, resX, resY);

    const geo = new THREE.PlaneGeometry(
      bounds.xMax - bounds.xMin,
      bounds.yMax - bounds.yMin,
      resX - 1,
      resY - 1
    );

    const pos = geo.attributes.position;
    const colorAttr = new Float32Array(pos.count * 3);

    for (let i = 0; i < pos.count; i++) {
      const col = i % resX;
      const row = Math.floor(i / resX);

      const x = bounds.xMin + (col / (resX - 1)) * (bounds.xMax - bounds.xMin);
      const y = bounds.yMax - (row / (resY - 1)) * (bounds.yMax - bounds.yMin);
      const gridIdx = col * resY + (resY - 1 - row);
      const z = heights[gridIdx] * zScale;

      pos.setXYZ(i, x, y, z);

      // Color by winning halfline
      const winnerIdx = indices[gridIdx];
      const c = new THREE.Color(colors[winnerIdx % colors.length]);
      colorAttr[i * 3] = c.r;
      colorAttr[i * 3 + 1] = c.g;
      colorAttr[i * 3 + 2] = c.b;
    }

    pos.needsUpdate = true;
    geo.setAttribute('color', new THREE.BufferAttribute(colorAttr, 3));
    geo.computeVertexNormals();
    return geo;
  }, [vertices, colors, bounds, resolution, zScale]);

  if (!visible) return null;

  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        vertexColors
        transparent
        opacity={opacity}
        side={THREE.DoubleSide}
        depthWrite={false}
        wireframe={false}
      />
    </mesh>
  );
}
