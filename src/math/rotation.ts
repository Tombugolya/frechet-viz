import type { Vec2 } from './distance';

export interface RotationFrame {
  alpha: number;
  cosA: number;
  sinA: number;
  origin: Vec2;
  intercept: number;
}

export function computeRotationFrame(
  a: Vec2,
  b: Vec2,
  center?: Vec2
): RotationFrame {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const alpha = Math.atan2(dy, dx);
  const cosA = Math.cos(alpha);
  const sinA = Math.sin(alpha);
  const slope = dx !== 0 ? dy / dx : Infinity;
  const intercept = isFinite(slope) ? a[1] - slope * a[0] : NaN;
  const origin: Vec2 = center ?? a;
  return { alpha, cosA, sinA, origin, intercept };
}

export function toRotated(p: Vec2, frame: RotationFrame): Vec2 {
  const dx = p[0] - frame.origin[0];
  const dy = p[1] - frame.origin[1];
  return [
    frame.cosA * dx + frame.sinA * dy,
    -frame.sinA * dx + frame.cosA * dy,
  ];
}

export function fromRotated(p: Vec2, frame: RotationFrame): Vec2 {
  return [
    frame.cosA * p[0] - frame.sinA * p[1] + frame.origin[0],
    frame.sinA * p[0] + frame.cosA * p[1] + frame.origin[1],
  ];
}

export function rotateVertices(vertices: Vec2[], frame: RotationFrame): Vec2[] {
  return vertices.map((v) => toRotated(v, frame));
}
