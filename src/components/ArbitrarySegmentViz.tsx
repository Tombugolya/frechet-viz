import * as THREE from 'three';
import { Line } from '@react-three/drei';
import type { Vec2 } from '../math/distance';

interface Props {
  a: Vec2;
  b: Vec2;
  visible: boolean;
}

export function ArbitrarySegmentViz({ a, b, visible }: Props) {
  if (!visible) return null;

  // Normal direction (perpendicular to ab)
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.sqrt(dx * dx + dy * dy);
  const nx = len > 0 ? -dy / len : 0;
  const ny = len > 0 ? dx / len : 1;
  const normalLen = 0.8;

  return (
    <group>
      {/* Segment line */}
      <Line
        points={[
          new THREE.Vector3(a[0], a[1], 0.04),
          new THREE.Vector3(b[0], b[1], 0.04),
        ]}
        color="#ffd700"
        lineWidth={3}
      />

      {/* Endpoint a (red) */}
      <mesh position={[a[0], a[1], 0.06]}>
        <sphereGeometry args={[0.14, 16, 16]} />
        <meshStandardMaterial color="#ff6b6b" emissive="#ff6b6b" emissiveIntensity={0.4} />
      </mesh>

      {/* Endpoint b (cyan) */}
      <mesh position={[b[0], b[1], 0.06]}>
        <sphereGeometry args={[0.14, 16, 16]} />
        <meshStandardMaterial color="#6bcfff" emissive="#6bcfff" emissiveIntensity={0.4} />
      </mesh>

      {/* Normal line at a */}
      <Line
        points={[
          new THREE.Vector3(a[0] - nx * normalLen, a[1] - ny * normalLen, 0.03),
          new THREE.Vector3(a[0] + nx * normalLen, a[1] + ny * normalLen, 0.03),
        ]}
        color="#ff6b6b"
        lineWidth={1}
        dashed
        dashSize={0.12}
        gapSize={0.08}
      />

      {/* Normal line at b */}
      <Line
        points={[
          new THREE.Vector3(b[0] - nx * normalLen, b[1] - ny * normalLen, 0.03),
          new THREE.Vector3(b[0] + nx * normalLen, b[1] + ny * normalLen, 0.03),
        ]}
        color="#6bcfff"
        lineWidth={1}
        dashed
        dashSize={0.12}
        gapSize={0.08}
      />
    </group>
  );
}
