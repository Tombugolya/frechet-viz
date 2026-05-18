import { useMemo } from 'react';
import * as THREE from 'three';
import { Line } from '@react-three/drei';
import { BOUNDS, HALFLINE_COLORS } from '../data/defaultCurve';
import type { Vec2, Bounds } from '../math/distance';
import type { Mode } from './ModeSwitcher';

export type VertexRole = 'prefix' | 'suffix' | 'inactive';

interface Props {
  vertices: Vec2[];
  mode: Mode;
  // DB mode only: per-vertex role (same length as `vertices`).
  // Hausdorff ignores this.
  roles?: VertexRole[];
  // Optional override — when DB mode auto-extends to include the true
  // intersection x*, this lets rays reach the extended frame.
  bounds?: Bounds;
}

const RED = '#ff4444';
const BLUE = '#4488ff';
const GREY = '#555555';

function pairColor(a: VertexRole, b: VertexRole): string {
  if (a === 'inactive' && b === 'inactive') return GREY;
  if (a === 'inactive' || b === 'inactive') return GREY;
  if (a === 'prefix' && b === 'prefix') return RED;
  if (a === 'suffix' && b === 'suffix') return BLUE;
  // prefix→suffix transition (the active sub-split point)
  return RED;
}

export function BasePlane({ vertices, mode, roles, bounds }: Props) {
  const isDB = mode === 'backward';
  const b = bounds ?? BOUNDS;

  // Build curve segments (one per adjacent pair) so role transitions get distinct colors.
  const curveSegments = useMemo(() => {
    if (!isDB || !roles) {
      return [
        {
          points: vertices.map(([x, y]) => new THREE.Vector3(x, y, 0.01)),
          color: 'white',
          opacity: 1,
        },
      ];
    }
    const segs: { points: THREE.Vector3[]; color: string; opacity: number }[] = [];
    for (let i = 0; i < vertices.length - 1; i++) {
      const a = vertices[i];
      const b = vertices[i + 1];
      const color = pairColor(roles[i], roles[i + 1]);
      const opacity =
        roles[i] === 'inactive' || roles[i + 1] === 'inactive' ? 0.35 : 1;
      segs.push({
        points: [
          new THREE.Vector3(a[0], a[1], 0.01),
          new THREE.Vector3(b[0], b[1], 0.01),
        ],
        color,
        opacity,
      });
    }
    return segs;
  }, [vertices, isDB, roles]);

  return (
    <group>
      {/* Polygonal curve segments */}
      {curveSegments.map((seg, si) =>
        seg.points.length >= 2 ? (
          <Line
            key={si}
            points={seg.points}
            color={seg.color}
            lineWidth={3}
            transparent={seg.opacity < 1}
            opacity={seg.opacity}
          />
        ) : null
      )}

      {vertices.map(([px, py], i) => {
        const role: VertexRole = isDB && roles ? roles[i] : 'prefix';
        const vertexColor = HALFLINE_COLORS[i % HALFLINE_COLORS.length];

        const showLeftRay = !isDB || role === 'suffix';
        const showRightRay = !isDB || role === 'prefix';

        const leftColor = isDB ? BLUE : vertexColor;
        const rightColor = isDB ? RED : vertexColor;
        const dotColor = isDB
          ? role === 'inactive'
            ? GREY
            : role === 'prefix'
              ? RED
              : BLUE
          : vertexColor;
        const dotOpacity = role === 'inactive' ? 0.45 : 1;

        return (
          <group key={i}>
            {/* Vertex dot */}
            <mesh position={[px, py, 0.02]}>
              <sphereGeometry args={[role === 'inactive' ? 0.08 : 0.12, 16, 16]} />
              <meshStandardMaterial
                color={dotColor}
                transparent={dotOpacity < 1}
                opacity={dotOpacity}
              />
            </mesh>

            {/* Leftward halfline ray ←p */}
            {showLeftRay && (
              <>
                <Line
                  points={[
                    new THREE.Vector3(px, py, 0.01),
                    new THREE.Vector3(b.xMin - 1, py, 0.01),
                  ]}
                  color={leftColor}
                  lineWidth={2}
                  dashed
                  dashSize={0.2}
                  gapSize={0.1}
                />
                <mesh
                  position={[b.xMin - 0.8, py, 0.02]}
                  rotation={[0, 0, Math.PI / 2]}
                >
                  <coneGeometry args={[0.1, 0.3, 8]} />
                  <meshStandardMaterial color={leftColor} />
                </mesh>
              </>
            )}

            {/* Rightward halfline ray →p */}
            {showRightRay && (
              <>
                <Line
                  points={[
                    new THREE.Vector3(px, py, 0.01),
                    new THREE.Vector3(b.xMax + 1, py, 0.01),
                  ]}
                  color={rightColor}
                  lineWidth={isDB ? 2 : 1.5}
                  dashed
                  dashSize={isDB ? 0.2 : 0.12}
                  gapSize={isDB ? 0.1 : 0.18}
                />
                <mesh
                  position={[b.xMax + 0.8, py, 0.02]}
                  rotation={[0, 0, -Math.PI / 2]}
                >
                  <coneGeometry args={[0.1, 0.3, 8]} />
                  <meshStandardMaterial color={rightColor} />
                </mesh>
              </>
            )}
          </group>
        );
      })}
    </group>
  );
}
