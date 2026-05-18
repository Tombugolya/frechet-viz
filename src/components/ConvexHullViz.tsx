import * as THREE from 'three';
import { Line } from '@react-three/drei';
import type { Vec2 } from '../math/distance';

interface Props {
  hullVertices: Vec2[];
  visible: boolean;
}

export function ConvexHullViz({ hullVertices, visible }: Props) {
  if (!visible || hullVertices.length < 2) return null;

  const points = hullVertices.map(
    (v) => new THREE.Vector3(v[0], v[1], 0.015)
  );
  // Close the loop
  points.push(new THREE.Vector3(hullVertices[0][0], hullVertices[0][1], 0.015));

  return (
    <Line
      points={points}
      color="#00cccc"
      lineWidth={2}
      dashed
      dashSize={0.25}
      gapSize={0.12}
    />
  );
}
