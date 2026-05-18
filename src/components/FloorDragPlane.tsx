import { useRef, useCallback } from 'react';
import type { ThreeEvent } from '@react-three/fiber';
import type { Mesh } from 'three';
import type { Vec2, Bounds } from '../math/distance';

interface Props {
  bounds: Bounds;
  onDragStart: (point: Vec2) => void;
  onDragMove: (point: Vec2) => void;
  onDragEnd: (point: Vec2) => void;
  active: boolean;
}

export function FloorDragPlane({ bounds, onDragStart, onDragMove, onDragEnd, active }: Props) {
  const meshRef = useRef<Mesh>(null);
  const dragging = useRef(false);

  const extractPoint = (e: ThreeEvent<PointerEvent>): Vec2 => [e.point.x, e.point.y];

  const handlePointerDown = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      if (!active) return;
      e.stopPropagation();
      dragging.current = true;
      (e.target as HTMLElement).setPointerCapture?.(e.nativeEvent.pointerId);
      onDragStart(extractPoint(e));
    },
    [active, onDragStart]
  );

  const handlePointerMove = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      if (!dragging.current) return;
      e.stopPropagation();
      onDragMove(extractPoint(e));
    },
    [onDragMove]
  );

  const handlePointerUp = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      if (!dragging.current) return;
      dragging.current = false;
      onDragEnd(extractPoint(e));
    },
    [onDragEnd]
  );

  if (!active) return null;

  const cx = (bounds.xMin + bounds.xMax) / 2;
  const cy = (bounds.yMin + bounds.yMax) / 2;
  const w = bounds.xMax - bounds.xMin;
  const h = bounds.yMax - bounds.yMin;

  return (
    <mesh
      ref={meshRef}
      position={[cx, cy, 0.001]}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
    >
      <planeGeometry args={[w, h]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  );
}
