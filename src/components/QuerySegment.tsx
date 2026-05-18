import { useMemo } from 'react';
import * as THREE from 'three';
import { envelopeSlice, upperEnvelopeValue, type Vec2 } from '../math/distance';

interface Props {
  vertices: Vec2[];
  colors: string[];
  queryY: number;
  xMin: number;
  xMax: number;
  visible: boolean;
  zScale: number;
}

export function QuerySegment({
  vertices,
  colors,
  queryY,
  xMin,
  xMax,
  visible,
  zScale,
}: Props) {
  const sliceResolution = 200;

  const { sliceGeo, floorGeo, dropGeo } = useMemo(() => {
    const { xs, heights, indices } = envelopeSlice(
      vertices,
      queryY,
      xMin,
      xMax,
      sliceResolution
    );

    // 3D slice on the envelope
    const positions: number[] = [];
    const lineColors: number[] = [];
    for (let i = 0; i < sliceResolution; i++) {
      positions.push(xs[i], queryY, heights[i] * zScale);
      const c = new THREE.Color(colors[indices[i] % colors.length]);
      lineColors.push(c.r, c.g, c.b);
    }

    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    sGeo.setAttribute('color', new THREE.Float32BufferAttribute(lineColors, 3));

    // Floor projection
    const floorPositions: number[] = [];
    const floorColors: number[] = [];
    for (let i = 0; i < sliceResolution; i++) {
      floorPositions.push(xs[i], queryY, 0.03);
      const c = new THREE.Color(colors[indices[i] % colors.length]);
      floorColors.push(c.r, c.g, c.b);
    }

    const fGeo = new THREE.BufferGeometry();
    fGeo.setAttribute('position', new THREE.Float32BufferAttribute(floorPositions, 3));
    fGeo.setAttribute('color', new THREE.Float32BufferAttribute(floorColors, 3));

    // Vertical drop lines at endpoints
    const dropPoints: number[] = [];
    for (const x of [xMin, xMax]) {
      const { dist } = upperEnvelopeValue([x, queryY], vertices);
      dropPoints.push(x, queryY, 0.03, x, queryY, dist * zScale);
    }

    const dGeo = new THREE.BufferGeometry();
    dGeo.setAttribute('position', new THREE.Float32BufferAttribute(dropPoints, 3));

    return { sliceGeo: sGeo, floorGeo: fGeo, dropGeo: dGeo };
  }, [vertices, colors, queryY, xMin, xMax, zScale]);

  if (!visible) return null;

  return (
    <group>
      {/* 3D slice line on the envelope */}
      <line geometry={sliceGeo}>
        <lineBasicMaterial vertexColors />
      </line>

      {/* Floor projection of the query segment */}
      <line geometry={floorGeo}>
        <lineBasicMaterial vertexColors />
      </line>

      {/* Vertical drop lines at endpoints */}
      <lineSegments geometry={dropGeo}>
        <lineBasicMaterial color="#ffffff" opacity={0.4} transparent />
      </lineSegments>

      {/* Yellow marker for query Y position */}
      <mesh position={[xMin - 0.5, queryY, 0.1]}>
        <sphereGeometry args={[0.08, 8, 8]} />
        <meshBasicMaterial color="#ffff00" />
      </mesh>
    </group>
  );
}
