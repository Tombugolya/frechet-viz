import * as THREE from 'three';
import { Line } from '@react-three/drei';
import type { Vec2, HausdorffResult } from '../math/distance';

interface Props {
  result: HausdorffResult;
  a: Vec2;
  b: Vec2;
  zScale: number;
  visible: boolean;
}

export function HausdorffInspector({
  result,
  a,
  b,
  zScale,
  visible,
}: Props) {
  if (!visible) return null;

  const { winningVertex, winningSide, dH } = result;
  const [vx, vy] = winningVertex;

  // Closest point on query segment to the winning vertex
  const segY = a[1];
  const clampedX = Math.max(a[0], Math.min(b[0], vx));

  // The endpoint that produced the winning measurement
  const anchor = winningSide === 'left' ? a : b;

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

      {/* Dashed line: vertex to closest point on query segment (floor) */}
      <Line
        points={[
          new THREE.Vector3(vx, vy, 0.05),
          new THREE.Vector3(clampedX, segY, 0.05),
        ]}
        color="#ffd700"
        lineWidth={1.5}
        dashed
        dashSize={0.2}
        gapSize={0.1}
      />

      {/* Anchor marker at endpoint a or b */}
      <mesh position={[anchor[0], anchor[1], 0.06]}>
        <sphereGeometry args={[0.12, 12, 12]} />
        <meshStandardMaterial
          color={winningSide === 'left' ? '#ff6b6b' : '#6bcfff'}
          emissive={winningSide === 'left' ? '#ff6b6b' : '#6bcfff'}
          emissiveIntensity={0.4}
        />
      </mesh>

      {/* Solid gold line: anchor endpoint to winning vertex (the measured distance) */}
      <Line
        points={[
          new THREE.Vector3(anchor[0], anchor[1], 0.04),
          new THREE.Vector3(vx, vy, 0.04),
        ]}
        color="#ffd700"
        lineWidth={2}
      />
    </group>
  );
}
