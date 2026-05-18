import { useMemo } from 'react';
import * as THREE from 'three';
import { buildBothEnvelopesGrid, type Vec2, type Bounds } from '../math/distance';

interface Props {
  prefix: Vec2[];
  suffix: Vec2[];
  bounds: Bounds;
  resolution: number;
  visible: boolean;
}

const RED = new THREE.Color('#ff4444');
const BLUE = new THREE.Color('#4488ff');

export function DBFloorProjection({
  prefix,
  suffix,
  bounds,
  resolution,
  visible,
}: Props) {
  const { boundaryGeo, cellMesh } = useMemo(() => {
    const resX = resolution;
    const resY = resolution;
    const { redHeights, blueHeights } = buildBothEnvelopesGrid(
      prefix,
      suffix,
      bounds,
      resX,
      resY
    );

    const dx = (bounds.xMax - bounds.xMin) / (resX - 1);
    const dy = (bounds.yMax - bounds.yMin) / (resY - 1);

    // Both envelopes are defined everywhere (perpendicular branch on-side,
    // Euclidean-to-endpoint off-side), so the winner is meaningful at every cell.
    // 0 = red (prefix) wins, 1 = blue (suffix) wins.
    const winner = new Uint8Array(resX * resY);
    for (let i = 0; i < winner.length; i++) {
      winner[i] = redHeights[i] >= blueHeights[i] ? 0 : 1;
    }

    // Boundary segments between cells of differing winners — this is the
    // ridge line projected to the floor. Gold to match the 3D ridge above.
    const linePoints: number[] = [];
    for (let ix = 0; ix < resX - 1; ix++) {
      for (let iy = 0; iy < resY - 1; iy++) {
        const idx = ix * resY + iy;
        const cur = winner[idx];

        if (winner[(ix + 1) * resY + iy] !== cur) {
          const x = bounds.xMin + (ix + 0.5) * dx;
          const y = bounds.yMin + iy * dy;
          linePoints.push(x, y - dy * 0.5, 0.02, x, y + dy * 0.5, 0.02);
        }

        if (winner[ix * resY + (iy + 1)] !== cur) {
          const x = bounds.xMin + ix * dx;
          const y = bounds.yMin + (iy + 0.5) * dy;
          linePoints.push(x - dx * 0.5, y, 0.02, x + dx * 0.5, y, 0.02);
        }
      }
    }

    const bGeo = new THREE.BufferGeometry();
    if (linePoints.length > 0) {
      bGeo.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(linePoints, 3)
      );
    }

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
      const c = winner[gridIdx] === 0 ? RED : BLUE;
      colorAttr[i * 3] = c.r;
      colorAttr[i * 3 + 1] = c.g;
      colorAttr[i * 3 + 2] = c.b;
    }

    pos.needsUpdate = true;
    cellGeo.setAttribute('color', new THREE.BufferAttribute(colorAttr, 3));

    return { boundaryGeo: bGeo, cellMesh: cellGeo };
  }, [prefix, suffix, bounds, resolution]);

  if (!visible) return null;

  return (
    <group>
      <mesh geometry={cellMesh}>
        <meshBasicMaterial
          vertexColors
          transparent
          opacity={0.18}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      <lineSegments geometry={boundaryGeo}>
        <lineBasicMaterial color="#ffd700" />
      </lineSegments>
    </group>
  );
}
