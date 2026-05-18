import { useMemo } from 'react';
import * as THREE from 'three';
import { buildEnvelopeGrid, type Vec2, type Bounds } from '../math/distance';

interface Props {
  vertices: Vec2[];
  colors: string[];
  bounds: Bounds;
  resolution: number;
  visible: boolean;
}

export function FSVDProjection({
  vertices,
  colors,
  bounds,
  resolution,
  visible,
}: Props) {
  const { boundaryGeo, cellMesh } = useMemo(() => {
    const resX = resolution;
    const resY = resolution;
    const { indices } = buildEnvelopeGrid(vertices, bounds, resX, resY);

    const dx = (bounds.xMax - bounds.xMin) / (resX - 1);
    const dy = (bounds.yMax - bounds.yMin) / (resY - 1);

    // Detect boundary segments between cells
    const linePoints: number[] = [];

    for (let ix = 0; ix < resX - 1; ix++) {
      for (let iy = 0; iy < resY - 1; iy++) {
        const idx = ix * resY + iy;
        const current = indices[idx];

        // Check right neighbor
        const rightIdx = (ix + 1) * resY + iy;
        if (indices[rightIdx] !== current) {
          const x = bounds.xMin + (ix + 0.5) * dx;
          const y = bounds.yMin + iy * dy;
          linePoints.push(x, y - dy * 0.5, 0.02, x, y + dy * 0.5, 0.02);
        }

        // Check top neighbor
        const topIdx = ix * resY + (iy + 1);
        if (indices[topIdx] !== current) {
          const x = bounds.xMin + ix * dx;
          const y = bounds.yMin + (iy + 0.5) * dy;
          linePoints.push(x - dx * 0.5, y, 0.02, x + dx * 0.5, y, 0.02);
        }
      }
    }

    // Create boundary line geometry
    const bGeo = new THREE.BufferGeometry();
    if (linePoints.length > 0) {
      bGeo.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(linePoints, 3)
      );
    }

    // Build a colored floor mesh showing cells
    const cellGeo = new THREE.PlaneGeometry(
      bounds.xMax - bounds.xMin,
      bounds.yMax - bounds.yMin,
      resX - 1,
      resY - 1
    );

    const pos = cellGeo.attributes.position;
    const colorAttr = new Float32Array(pos.count * 3);

    for (let i = 0; i < pos.count; i++) {
      const col = i % resX;
      const row = Math.floor(i / resX);

      const x = bounds.xMin + (col / (resX - 1)) * (bounds.xMax - bounds.xMin);
      const y = bounds.yMax - (row / (resY - 1)) * (bounds.yMax - bounds.yMin);
      pos.setXYZ(i, x, y, 0.005);

      const gridIdx = col * resY + (resY - 1 - row);
      const winnerIdx = indices[gridIdx];
      const c = new THREE.Color(colors[winnerIdx % colors.length]);
      colorAttr[i * 3] = c.r;
      colorAttr[i * 3 + 1] = c.g;
      colorAttr[i * 3 + 2] = c.b;
    }

    pos.needsUpdate = true;
    cellGeo.setAttribute('color', new THREE.BufferAttribute(colorAttr, 3));

    return { boundaryGeo: bGeo, cellMesh: cellGeo };
  }, [vertices, colors, bounds, resolution]);

  if (!visible) return null;

  return (
    <group>
      {/* Colored Voronoi cells on floor */}
      <mesh geometry={cellMesh}>
        <meshBasicMaterial
          vertexColors
          transparent
          opacity={0.15}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Boundary lines */}
      <lineSegments geometry={boundaryGeo}>
        <lineBasicMaterial color="white" />
      </lineSegments>
    </group>
  );
}
