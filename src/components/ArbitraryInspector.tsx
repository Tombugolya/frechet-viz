import * as THREE from 'three';
import { Line } from '@react-three/drei';
import type { ArbitraryHausdorffResult } from '../math/arbitraryHausdorff';

interface Props {
  result: ArbitraryHausdorffResult;
  zScale: number;
  visible: boolean;
}

export function ArbitraryInspector({ result, zScale, visible }: Props) {
  if (!visible) return null;

  const { winningVertex, dH, closestPointOnSeg, winningSide } = result;
  const [vx, vy] = winningVertex;
  const [cx, cy] = closestPointOnSeg;

  const anchorColor =
    winningSide === 'a' ? '#ff6b6b' : winningSide === 'b' ? '#6bcfff' : '#ffd700';

  return (
    <group>
      {/* Gold-highlighted winning vertex */}
      <mesh position={[vx, vy, 0.05]}>
        <sphereGeometry args={[0.18, 16, 16]} />
        <meshStandardMaterial
          color="#ffd700"
          emissive="#ffd700"
          emissiveIntensity={0.6}
        />
      </mesh>

      {/* Ring around the winning vertex */}
      <mesh position={[vx, vy, 0.05]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.3, 0.03, 8, 32]} />
        <meshStandardMaterial
          color="#ffd700"
          emissive="#ffd700"
          emissiveIntensity={0.4}
        />
      </mesh>

      {/* Vertical dropper: vertex to envelope height */}
      <Line
        points={[
          new THREE.Vector3(vx, vy, 0.05),
          new THREE.Vector3(vx, vy, dH * zScale),
        ]}
        color="#ffd700"
        lineWidth={2}
        dashed
        dashSize={0.15}
        gapSize={0.1}
      />

      {/* Dashed line: vertex to closest point on segment (floor) */}
      <Line
        points={[
          new THREE.Vector3(vx, vy, 0.05),
          new THREE.Vector3(cx, cy, 0.05),
        ]}
        color="#ffd700"
        lineWidth={1.5}
        dashed
        dashSize={0.2}
        gapSize={0.1}
      />

      {/* Anchor marker at closest point on segment */}
      <mesh position={[cx, cy, 0.06]}>
        <sphereGeometry args={[0.12, 12, 12]} />
        <meshStandardMaterial
          color={anchorColor}
          emissive={anchorColor}
          emissiveIntensity={0.4}
        />
      </mesh>

      {/* Solid gold line: closest point to winning vertex (the measured distance) */}
      <Line
        points={[
          new THREE.Vector3(cx, cy, 0.04),
          new THREE.Vector3(vx, vy, 0.04),
        ]}
        color="#ffd700"
        lineWidth={2}
      />
    </group>
  );
}
