import * as THREE from 'three';
import { Line } from '@react-three/drei';
import type { Vec2 } from '../math/distance';

interface Props {
  from: Vec2;
  to: Vec2;
}

export function DragPreviewLine({ from, to }: Props) {
  return (
    <Line
      points={[
        new THREE.Vector3(from[0], from[1], 0.04),
        new THREE.Vector3(to[0], to[1], 0.04),
      ]}
      color="white"
      lineWidth={2}
      dashed
      dashSize={0.2}
      gapSize={0.15}
    />
  );
}
