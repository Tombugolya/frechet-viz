import { OrbitControls, GizmoHelper, GizmoViewport, Text } from '@react-three/drei';
import { BOUNDS } from '../data/defaultCurve';

interface SceneProps {
  orbitEnabled?: boolean;
}

export function Scene({ orbitEnabled = true }: SceneProps) {
  const cx = (BOUNDS.xMin + BOUNDS.xMax) / 2;
  const cy = (BOUNDS.yMin + BOUNDS.yMax) / 2;

  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 10, 15]} intensity={1} />
      <directionalLight position={[-5, -5, 10]} intensity={0.3} />
      <OrbitControls
        enabled={orbitEnabled}
        target={[cx, cy, 1]}
        maxPolarAngle={Math.PI / 2}
        minDistance={3}
        maxDistance={40}
      />
      <gridHelper
        args={[12, 12, '#555', '#333']}
        position={[cx, cy, -0.01]}
        rotation={[Math.PI / 2, 0, 0]}
      />
      <GizmoHelper alignment="bottom-right" margin={[60, 60]}>
        <GizmoViewport labelColor="white" axisHeadScale={0.8} />
      </GizmoHelper>
      {/* Axis labels */}
      <Text position={[BOUNDS.xMax + 0.5, cy, 0]} fontSize={0.4} color="#aaa">
        X
      </Text>
      <Text position={[cx, BOUNDS.yMax + 0.5, 0]} fontSize={0.4} color="#aaa">
        Y
      </Text>
      <Text position={[cx - 0.5, cy - 0.5, 5]} fontSize={0.4} color="#aaa" rotation={[0, Math.PI / 2, 0]}>
        dist
      </Text>
    </>
  );
}
