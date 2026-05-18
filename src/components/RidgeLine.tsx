import { useMemo } from 'react';
import * as THREE from 'three';
import { Line, Text } from '@react-three/drei';
import {
  buildBothEnvelopesGrid,
  computeDBAtY,
  type Vec2,
  type Bounds,
} from '../math/distance';
import { BOUNDS as DEFAULT_BOUNDS } from '../data/defaultCurve';

interface Props {
  prefix: Vec2[];
  suffix: Vec2[];
  bounds: Bounds;
  resolution: number;
  queryY: number;
  zScale: number;
  visible: boolean;
}

const GOLD = '#ffd700';
const GREEN = '#00ff88';

export function RidgeLine({
  prefix,
  suffix,
  bounds,
  resolution,
  queryY,
  zScale,
  visible,
}: Props) {
  const ridgePoints = useMemo(() => {
    if (prefix.length === 0 || suffix.length === 0) return [];
    const { ridgePoints: pts } = buildBothEnvelopesGrid(
      prefix,
      suffix,
      bounds,
      resolution,
      resolution
    );
    return pts;
  }, [prefix, suffix, bounds, resolution]);

  const dbResult = useMemo(() => {
    if (prefix.length === 0 || suffix.length === 0) {
      return {
        dbValue: 0,
        intersectionX: 0,
        bottleneckStartX: 0,
        bottleneckEndX: 0,
        intersectionExists: false,
        dbX: 0,
      };
    }
    return computeDBAtY(prefix, suffix, queryY, bounds.xMin, bounds.xMax, 400);
  }, [prefix, suffix, queryY, bounds]);

  const ridgeLinePoints = useMemo(() => {
    if (ridgePoints.length < 2) return null;
    return ridgePoints.map(
      ([x, y, z]) => new THREE.Vector3(x, y, z * zScale)
    );
  }, [ridgePoints, zScale]);

  if (!visible) return null;

  const { dbValue, intersectionX, bottleneckStartX, bottleneckEndX } = dbResult;
  const startX = bottleneckStartX;
  const markerZ = dbValue * zScale;
  const plateauWidth = Math.max(0, bottleneckEndX - bottleneckStartX);
  const plateauMidX = (bottleneckStartX + bottleneckEndX) / 2;

  // Off-screen flag: the true intersection lies outside the user's *original*
  // visualization frame (not the auto-extended dbBounds). We render a small
  // chevron + label at the original right edge as a wayfinder.
  const offscreen = intersectionX > DEFAULT_BOUNDS.xMax + 1e-6;

  return (
    <group>
      {/* Ridge line — gold 3D curve where red and blue envelopes intersect */}
      {ridgeLinePoints && ridgeLinePoints.length >= 2 && (
        <Line points={ridgeLinePoints} color={GOLD} lineWidth={3} />
      )}

      {/* Plateau highlight — flat gold bar across the floor showing the
          range over which max(h_S, h_T) is constant at dbValue. */}
      {plateauWidth > 0.01 && (
        <>
          <mesh position={[plateauMidX, queryY, 0.015]}>
            <planeGeometry args={[plateauWidth, 0.18]} />
            <meshBasicMaterial
              color={GOLD}
              transparent
              opacity={0.35}
              depthWrite={false}
            />
          </mesh>
          {/* "Tied leash" — horizontal line at constant height over the plateau */}
          <Line
            points={[
              new THREE.Vector3(bottleneckStartX, queryY, markerZ),
              new THREE.Vector3(bottleneckEndX, queryY, markerZ),
            ]}
            color={GOLD}
            lineWidth={2}
            transparent
            opacity={0.6}
          />
        </>
      )}

      {/* Yellow marker — "Start of Minimum Bottleneck" at bottleneckStartX */}
      <mesh position={[startX, queryY, markerZ]}>
        <sphereGeometry args={[0.15, 16, 16]} />
        <meshStandardMaterial
          color={GOLD}
          emissive={GOLD}
          emissiveIntensity={0.8}
        />
      </mesh>
      <Line
        points={[
          new THREE.Vector3(startX, queryY, 0.02),
          new THREE.Vector3(startX, queryY, markerZ),
        ]}
        color={GOLD}
        lineWidth={1.5}
        dashed
        dashSize={0.15}
        gapSize={0.1}
      />
      <mesh position={[startX, queryY, 0.03]}>
        <sphereGeometry args={[0.08, 8, 8]} />
        <meshBasicMaterial color={GOLD} />
      </mesh>

      {/* Green hollow ring — TRUE geometric intersection at intersectionX
          where h_S(x*) = h_T(x*). This is the algorithmically-correct D_B point. */}
      <mesh position={[intersectionX, queryY, markerZ]}>
        <ringGeometry args={[0.13, 0.2, 32]} />
        <meshBasicMaterial color={GREEN} side={THREE.DoubleSide} />
      </mesh>
      {/* Inner cross-hairs to make the ring read as a target */}
      <mesh position={[intersectionX, queryY, markerZ]}>
        <sphereGeometry args={[0.04, 8, 8]} />
        <meshBasicMaterial color={GREEN} />
      </mesh>
      <Line
        points={[
          new THREE.Vector3(intersectionX, queryY, 0.02),
          new THREE.Vector3(intersectionX, queryY, markerZ),
        ]}
        color={GREEN}
        lineWidth={1.5}
        dashed
        dashSize={0.15}
        gapSize={0.1}
      />
      <mesh position={[intersectionX, queryY, 0.03]}>
        <ringGeometry args={[0.08, 0.12, 16]} />
        <meshBasicMaterial color={GREEN} side={THREE.DoubleSide} />
      </mesh>

      {/* Off-screen indicator: chevron + label at the original right edge,
          pointing outward toward the true intersection. */}
      {offscreen && (
        <group>
          <mesh
            position={[DEFAULT_BOUNDS.xMax - 0.05, queryY, markerZ]}
            rotation={[0, 0, -Math.PI / 2]}
          >
            <coneGeometry args={[0.12, 0.32, 8]} />
            <meshStandardMaterial
              color={GREEN}
              emissive={GREEN}
              emissiveIntensity={0.6}
            />
          </mesh>
          <Text
            position={[DEFAULT_BOUNDS.xMax - 0.4, queryY + 0.4, markerZ]}
            fontSize={0.28}
            color={GREEN}
            anchorX="right"
            anchorY="bottom"
          >
            {`x* = ${intersectionX.toFixed(2)} →`}
          </Text>
        </group>
      )}

      {/* Horizontal query line indicator on floor */}
      <Line
        points={[
          new THREE.Vector3(bounds.xMin, queryY, 0.02),
          new THREE.Vector3(bounds.xMax, queryY, 0.02),
        ]}
        color="#ffffff"
        lineWidth={1}
        dashed
        dashSize={0.3}
        gapSize={0.15}
      />
    </group>
  );
}
