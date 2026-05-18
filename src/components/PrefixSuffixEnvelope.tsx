import { useMemo } from 'react';
import * as THREE from 'three';
import {
  buildRightEnvelopeGrid,
  buildEnvelopeGrid,
  type Vec2,
  type Bounds,
} from '../math/distance';

interface Props {
  prefix: Vec2[];
  suffix: Vec2[];
  bounds: Bounds;
  resolution: number;
  opacity: number;
  zScale: number;
  visible: boolean;
}

function buildMesh(
  heights: Float32Array,
  bounds: Bounds,
  resX: number,
  resY: number,
  zScale: number
): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(
    bounds.xMax - bounds.xMin,
    bounds.yMax - bounds.yMin,
    resX - 1,
    resY - 1
  );
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const col = i % resX;
    const row = Math.floor(i / resX);
    const x = bounds.xMin + (col / (resX - 1)) * (bounds.xMax - bounds.xMin);
    const y = bounds.yMax - (row / (resY - 1)) * (bounds.yMax - bounds.yMin);
    const gridIdx = col * resY + (resY - 1 - row);
    pos.setXYZ(i, x, y, heights[gridIdx] * zScale);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

export function PrefixSuffixEnvelope({
  prefix,
  suffix,
  bounds,
  resolution,
  opacity,
  zScale,
  visible,
}: Props) {
  const { redGeo, blueGeo } = useMemo(() => {
    const resX = resolution;
    const resY = resolution;

    // Red: rightward rays from prefix
    const red = buildRightEnvelopeGrid(prefix, bounds, resX, resY);
    const rGeo = buildMesh(red.heights, bounds, resX, resY, zScale);

    // Blue: leftward rays from suffix
    const blue = buildEnvelopeGrid(suffix, bounds, resX, resY);
    const bGeo = buildMesh(blue.heights, bounds, resX, resY, zScale);

    return { redGeo: rGeo, blueGeo: bGeo };
  }, [prefix, suffix, bounds, resolution, zScale]);

  if (!visible) return null;

  return (
    <group>
      {/* Red envelope: prefix rightward rays */}
      <mesh geometry={redGeo}>
        <meshStandardMaterial
          color="#ff4444"
          transparent
          opacity={opacity}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Blue envelope: suffix leftward rays */}
      <mesh geometry={blueGeo}>
        <meshStandardMaterial
          color="#4488ff"
          transparent
          opacity={opacity}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
