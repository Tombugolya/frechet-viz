import { useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { useControls } from 'leva';
import { Scene } from './components/Scene';
import { BasePlane } from './components/BasePlane';
import { DistanceSurface } from './components/DistanceSurface';
import { UpperEnvelope } from './components/UpperEnvelope';
import { FSVDProjection } from './components/FSVDProjection';
import { QuerySegment } from './components/QuerySegment';
import { HausdorffInspector } from './components/HausdorffInspector';
import { DistancePanel } from './components/DistancePanel';
import { VertexEditor } from './components/VertexEditor';
import { ModeSwitcher, type Mode } from './components/ModeSwitcher';
import { PartitionSelector, type Partition } from './components/PartitionSelector';
import { PrefixSuffixEnvelope } from './components/PrefixSuffixEnvelope';
import { RidgeLine } from './components/RidgeLine';
import { DBFloorProjection } from './components/DBFloorProjection';
import { DBPanel } from './components/DBPanel';
import type { VertexRole } from './components/BasePlane';
import { defaultVertices, HALFLINE_COLORS, BOUNDS } from './data/defaultCurve';
import { computeHausdorffInspector, computeDBAtY } from './math/distance';
import { computeArbitraryHausdorff, computeBackwardPairDistance } from './math/arbitraryHausdorff';
import type { Vec2 } from './math/distance';
import { FloorDragPlane } from './components/FloorDragPlane';
import { DragPreviewLine } from './components/DragPreviewLine';
import { ArbitrarySegmentViz } from './components/ArbitrarySegmentViz';
import { ConvexHullViz } from './components/ConvexHullViz';
import { FPVDProjection } from './components/FPVDProjection';
import { ArbitraryInspector } from './components/ArbitraryInspector';
import { ArbitraryPanel } from './components/ArbitraryPanel';
import { RotatedViewToggle } from './components/RotatedViewToggle';
import './App.css';

const RESOLUTION = 80;

/**
 * Split a vertex list in half: prefix gets ceil(n/2), suffix gets the rest.
 * Returns global indices alongside the slices so consumers can preserve
 * per-vertex coloring/labels across recursive partitions.
 */
function splitInHalf(
  vertices: Vec2[],
  globalIndices: number[]
): {
  prefix: Vec2[];
  suffix: Vec2[];
  prefixIndices: number[];
  suffixIndices: number[];
} {
  const cut = Math.ceil(vertices.length / 2);
  return {
    prefix: vertices.slice(0, cut),
    suffix: vertices.slice(cut),
    prefixIndices: globalIndices.slice(0, cut),
    suffixIndices: globalIndices.slice(cut),
  };
}

function App() {
  const [vertices, setVertices] = useState<Vec2[]>(defaultVertices);
  const [mode, setMode] = useState<Mode>('hausdorff');
  const [partition, setPartition] = useState<Partition>('full');

  // Arbitrary segment mode state
  const [arbSegA, setArbSegA] = useState<Vec2 | null>(null);
  const [arbSegB, setArbSegB] = useState<Vec2 | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [currentDragPoint, setCurrentDragPoint] = useState<Vec2 | null>(null);
  const [showRotatedView, setShowRotatedView] = useState(false);

  const colors = HALFLINE_COLORS.slice(0, vertices.length);

  const { queryY, zScale } = useControls('Query', {
    queryY: { value: 3.5, min: BOUNDS.yMin, max: BOUNDS.yMax, step: 0.1, label: 'Y position' },
    zScale: { value: 0.5, min: 0.1, max: 1.5, step: 0.05, label: 'Z Scale' },
  });

  // Hausdorff-specific controls
  const { aX, bX } = useControls('Hausdorff Segment', {
    aX: { value: 0, min: BOUNDS.xMin, max: BOUNDS.xMax, step: 0.1, label: 'a (left X)' },
    bX: { value: 7, min: BOUNDS.xMin, max: BOUNDS.xMax, step: 0.1, label: 'b (right X)' },
  });

  const visibility = useControls('Visibility', {
    showSurfaces: { value: true, label: 'Surfaces / Envelopes' },
    showFSVD: { value: true, label: 'Floor Projection' },
    showInspector: { value: true, label: 'Inspector Panel' },
  });

  const { surfaceOpacity, envelopeOpacity } = useControls('Appearance', {
    surfaceOpacity: { value: 0.25, min: 0.05, max: 0.8, step: 0.05, label: 'Surface Opacity' },
    envelopeOpacity: { value: 0.5, min: 0.1, max: 0.9, step: 0.05, label: 'Envelope Opacity' },
  });

  // Arbitrary segment Leva controls
  const arbControls = useControls('Arbitrary Segment', {
    arbAX: { value: 1, min: BOUNDS.xMin, max: BOUNDS.xMax, step: 0.1, label: 'a X' },
    arbAY: { value: 2, min: BOUNDS.yMin, max: BOUNDS.yMax, step: 0.1, label: 'a Y' },
    arbBX: { value: 6, min: BOUNDS.xMin, max: BOUNDS.xMax, step: 0.1, label: 'b X' },
    arbBY: { value: 5, min: BOUNDS.yMin, max: BOUNDS.yMax, step: 0.1, label: 'b Y' },
  });

  const isHausdorff = mode === 'hausdorff';
  const isDB = mode === 'backward';
  const isArbitrary = mode === 'arbitrary';

  // Sync Leva sliders → segment state (when not drag-defined)
  const effectiveArbA: Vec2 | null = isArbitrary
    ? (arbSegA ?? [arbControls.arbAX, arbControls.arbAY])
    : null;
  const effectiveArbB: Vec2 | null = isArbitrary
    ? (arbSegB ?? [arbControls.arbBX, arbControls.arbBY])
    : null;

  // Drag handlers
  const handleDragStart = (point: Vec2) => {
    setIsDragging(true);
    setArbSegA(point);
    setArbSegB(null);
    setCurrentDragPoint(point);
  };
  const handleDragMove = (point: Vec2) => {
    setCurrentDragPoint(point);
  };
  const handleDragEnd = (point: Vec2) => {
    setIsDragging(false);
    setArbSegB(point);
    setCurrentDragPoint(null);
  };
  const handleResetSegment = () => {
    setArbSegA(null);
    setArbSegB(null);
    setCurrentDragPoint(null);
    setShowRotatedView(false);
  };

  // Hausdorff computed values
  const segA: Vec2 = [Math.min(aX, bX), queryY];
  const segB: Vec2 = [Math.max(aX, bX), queryY];

  const hausdorffResult = useMemo(
    () => (isHausdorff ? computeHausdorffInspector(vertices, segA, segB) : null),
    [isHausdorff, vertices, segA[0], segA[1], segB[0], segB[1]]
  );

  // Arbitrary Hausdorff computation
  const arbResult = useMemo(
    () =>
      isArbitrary && effectiveArbA && effectiveArbB
        ? computeArbitraryHausdorff(vertices, effectiveArbA, effectiveArbB)
        : null,
    [isArbitrary, vertices, effectiveArbA?.[0], effectiveArbA?.[1], effectiveArbB?.[0], effectiveArbB?.[1]]
  );

  // Convex hull for visualization
  const arbHullVertices = useMemo(
    () => (arbResult ? arbResult.hullIndices.map((i) => vertices[i]) : []),
    [arbResult, vertices]
  );

  // Backward pairs computation
  const arbBackwardPairs = useMemo(() => {
    if (!arbResult || !effectiveArbA || !effectiveArbB) return [];
    const { rotatedVertices, slope, intercept } = arbResult;
    const pairs: { p: number; q: number; result: ReturnType<typeof computeBackwardPairDistance> }[] = [];
    for (let i = 0; i < rotatedVertices.length; i++) {
      for (let j = i + 1; j < rotatedVertices.length; j++) {
        if (rotatedVertices[j][0] <= rotatedVertices[i][0]) {
          pairs.push({
            p: i,
            q: j,
            result: computeBackwardPairDistance(vertices[i], vertices[j], slope, intercept),
          });
        }
        if (rotatedVertices[i][0] <= rotatedVertices[j][0]) {
          pairs.push({
            p: j,
            q: i,
            result: computeBackwardPairDistance(vertices[j], vertices[i], slope, intercept),
          });
        }
      }
    }
    return pairs;
  }, [arbResult, vertices, effectiveArbA, effectiveArbB]);

  // Fréchet 4-term computation
  const frechetTerms = useMemo(() => {
    if (!arbResult || !effectiveArbA || !effectiveArbB) return null;
    const dHForward = arbResult.dH;
    const dHBackward = computeArbitraryHausdorff(vertices, effectiveArbB, effectiveArbA).dH;
    const maxBP = arbBackwardPairs.length > 0
      ? Math.max(...arbBackwardPairs.map((bp) => bp.result.distance))
      : 0;
    return {
      dHForward,
      dHBackward,
      dbForward: maxBP,
      dbBackward: maxBP,
    };
  }, [arbResult, vertices, effectiveArbA, effectiveArbB, arbBackwardPairs]);

  // Display coordinates (rotated view)
  const displayVertices = useMemo(
    () =>
      showRotatedView && arbResult
        ? arbResult.rotatedVertices
        : vertices,
    [showRotatedView, arbResult, vertices]
  );
  const displayArbA = showRotatedView && arbResult ? arbResult.rotatedA : effectiveArbA;
  const displayArbB = showRotatedView && arbResult ? arbResult.rotatedB : effectiveArbB;

  const displayHullVertices = useMemo(
    () =>
      showRotatedView && arbResult
        ? arbResult.hullIndices.map((i) => arbResult.rotatedVertices[i])
        : arbHullVertices,
    [showRotatedView, arbResult, arbHullVertices]
  );

  // Compute bounds that fit the rotated geometry
  const arbBounds = useMemo(() => {
    if (!showRotatedView || !arbResult) return BOUNDS;
    const allPts = [
      ...arbResult.rotatedVertices,
      arbResult.rotatedA,
      arbResult.rotatedB,
    ];
    const margin = 2;
    return {
      xMin: Math.min(...allPts.map((p) => p[0])) - margin,
      xMax: Math.max(...allPts.map((p) => p[0])) + margin,
      yMin: Math.min(...allPts.map((p) => p[1])) - margin,
      yMax: Math.max(...allPts.map((p) => p[1])) + margin,
    };
  }, [showRotatedView, arbResult]);

  // ── Backward-Pairs partitioning ─────────────────────────────────────
  // Top-level split of the full curve P into S (top) and T (top).
  const allIndices = useMemo(() => vertices.map((_, i) => i), [vertices]);
  const top = useMemo(() => splitInHalf(vertices, allIndices), [vertices, allIndices]);

  // Resolve the requested partition; fall back to 'full' if a sub-partition
  // would have <2 points (can't recursively split a singleton).
  const effectivePartition: Partition =
    (partition === 'firstHalf' && top.prefix.length < 2) ||
    (partition === 'secondHalf' && top.suffix.length < 2)
      ? 'full'
      : partition;

  // Active set = the points the recursive call operates on.
  const { activeVertices, activeIndices } = useMemo(() => {
    if (effectivePartition === 'firstHalf') {
      return { activeVertices: top.prefix, activeIndices: top.prefixIndices };
    }
    if (effectivePartition === 'secondHalf') {
      return { activeVertices: top.suffix, activeIndices: top.suffixIndices };
    }
    return { activeVertices: vertices, activeIndices: allIndices };
  }, [effectivePartition, top, vertices, allIndices]);

  // Apply the same S × T split to the active set.
  const active = useMemo(
    () => splitInHalf(activeVertices, activeIndices),
    [activeVertices, activeIndices]
  );
  const prefix = active.prefix;
  const suffix = active.suffix;

  // Per-vertex roles for BasePlane (lines up with the full `vertices` array).
  const roles: VertexRole[] = useMemo(() => {
    const prefixSet = new Set(active.prefixIndices);
    const suffixSet = new Set(active.suffixIndices);
    return vertices.map((_, i) =>
      prefixSet.has(i) ? 'prefix' : suffixSet.has(i) ? 'suffix' : 'inactive'
    );
  }, [vertices, active.prefixIndices, active.suffixIndices]);

  const partitionLabel =
    effectivePartition === 'firstHalf'
      ? 'Recursing into S × S (first half)'
      : effectivePartition === 'secondHalf'
        ? 'Recursing into T × T (second half)'
        : 'Top level: P × P';

  const dbResult = useMemo(
    () =>
      isDB && prefix.length > 0 && suffix.length > 0
        ? computeDBAtY(prefix, suffix, queryY, BOUNDS.xMin, BOUNDS.xMax, 400)
        : {
            dbValue: 0,
            intersectionX: 0,
            bottleneckStartX: 0,
            bottleneckEndX: 0,
            intersectionExists: false,
            dbX: 0,
          },
    [isDB, prefix, suffix, queryY]
  );

  // Auto-extend the visualization frame in DB mode so the floor coloring,
  // ridge sampling, and ray endpoints all reach the true intersection x*
  // (which can land outside the default BOUNDS for plateau-heavy configs).
  const dbBounds = useMemo(() => {
    if (!isDB) return BOUNDS;
    const margin = 0.5;
    return {
      ...BOUNDS,
      xMin: Math.min(BOUNDS.xMin, dbResult.bottleneckStartX - margin),
      xMax: Math.max(BOUNDS.xMax, dbResult.intersectionX + margin),
    };
  }, [isDB, dbResult]);

  return (
    <div className="app">
      <div className="title-bar">
        <h1>Frechet Distance Geometry Visualization</h1>
        <div className="legend">
          {vertices.map(([px, py], i) => (
            <span key={i} className="legend-item">
              <span
                className="legend-dot"
                style={{ backgroundColor: HALFLINE_COLORS[i % HALFLINE_COLORS.length] }}
              />
              p{i}=({px.toFixed(1)},{py.toFixed(1)})
            </span>
          ))}
        </div>
      </div>

      {/* Mode switcher */}
      <ModeSwitcher mode={mode} onModeChange={setMode} />

      {/* Partition selector (DB mode only) */}
      {isDB && (
        <PartitionSelector
          partition={effectivePartition}
          onChange={setPartition}
          firstHalfDisabled={top.prefix.length < 2}
          secondHalfDisabled={top.suffix.length < 2}
        />
      )}

      {/* Vertex editor */}
      <VertexEditor vertices={vertices} onChange={setVertices} />

      {/* Hausdorff panel */}
      {isHausdorff && visibility.showInspector && hausdorffResult && (
        <DistancePanel
          result={hausdorffResult}
          vertices={vertices}
          a={segA}
          b={segB}
        />
      )}

      {/* Rotated view toggle (arbitrary mode only) */}
      {isArbitrary && (
        <RotatedViewToggle
          show={showRotatedView}
          onToggle={() => setShowRotatedView((v) => !v)}
          disabled={!effectiveArbA || !effectiveArbB}
        />
      )}

      {/* Arbitrary panel */}
      {isArbitrary && arbResult && effectiveArbA && effectiveArbB && visibility.showInspector && (
        <ArbitraryPanel
          result={arbResult}
          vertices={vertices}
          a={effectiveArbA}
          b={effectiveArbB}
          onReset={handleResetSegment}
          showRotated={showRotatedView}
          onToggleRotated={() => setShowRotatedView((v) => !v)}
          backwardPairs={arbBackwardPairs}
          frechetTerms={frechetTerms}
        />
      )}

      {/* DB panel */}
      {isDB && visibility.showInspector && (
        <DBPanel
          prefix={prefix}
          suffix={suffix}
          prefixGlobalIndices={active.prefixIndices}
          suffixGlobalIndices={active.suffixIndices}
          partitionLabel={partitionLabel}
          queryY={queryY}
          dbResult={dbResult}
        />
      )}

      <Canvas
        camera={{
          position: [12, -6, 10],
          fov: 45,
          near: 0.1,
          far: 100,
        }}
        className="canvas"
      >
        <Scene orbitEnabled={!(isDragging && isArbitrary)} />
        <BasePlane
          vertices={isArbitrary ? displayVertices : vertices}
          mode={isArbitrary ? 'hausdorff' : mode}
          roles={isDB ? roles : undefined}
          bounds={isDB ? dbBounds : isArbitrary ? arbBounds : undefined}
        />

        {/* ──── Hausdorff Mode ──── */}
        {isHausdorff && (
          <>
            {/* Individual distance surfaces */}
            {vertices.map((v, i) => (
              <DistanceSurface
                key={i}
                vertex={v}
                color={HALFLINE_COLORS[i % HALFLINE_COLORS.length]}
                bounds={BOUNDS}
                resolution={RESOLUTION}
                opacity={surfaceOpacity}
                visible={visibility.showSurfaces}
                zScale={zScale}
              />
            ))}

            {/* Upper envelope */}
            <UpperEnvelope
              vertices={vertices}
              colors={colors}
              bounds={BOUNDS}
              resolution={RESOLUTION}
              opacity={envelopeOpacity}
              visible={visibility.showSurfaces}
              zScale={zScale}
            />

            {/* FSVD projection on floor */}
            <FSVDProjection
              vertices={vertices}
              colors={colors}
              bounds={BOUNDS}
              resolution={RESOLUTION}
              visible={visibility.showFSVD}
            />

            {/* Query segment */}
            <QuerySegment
              vertices={vertices}
              colors={colors}
              queryY={queryY}
              xMin={segA[0]}
              xMax={segB[0]}
              visible={true}
              zScale={zScale}
            />

            {/* Hausdorff inspector */}
            {hausdorffResult && (
              <HausdorffInspector
                result={hausdorffResult}
                a={segA}
                b={segB}
                zScale={zScale}
                visible={visibility.showInspector}
              />
            )}
          </>
        )}

        {/* ──── Backward Pairs (DB) Mode ──── */}
        {isDB && prefix.length > 0 && suffix.length > 0 && (
          <>
            {/* Red + Blue envelopes */}
            <PrefixSuffixEnvelope
              prefix={prefix}
              suffix={suffix}
              bounds={dbBounds}
              resolution={RESOLUTION}
              opacity={envelopeOpacity}
              zScale={zScale}
              visible={visibility.showSurfaces}
            />

            {/* Floor projection: red/blue winner regions + ridge boundary */}
            <DBFloorProjection
              prefix={prefix}
              suffix={suffix}
              bounds={dbBounds}
              resolution={RESOLUTION}
              visible={visibility.showFSVD}
            />

            {/* Ridge line + DB marker */}
            <RidgeLine
              prefix={prefix}
              suffix={suffix}
              bounds={dbBounds}
              resolution={RESOLUTION}
              queryY={queryY}
              zScale={zScale}
              visible={true}
            />
          </>
        )}

        {/* ──── Arbitrary Segment Mode ──── */}
        {isArbitrary && (
          <>
            <FloorDragPlane
              bounds={BOUNDS}
              onDragStart={handleDragStart}
              onDragMove={handleDragMove}
              onDragEnd={handleDragEnd}
              active={isArbitrary}
            />

            {isDragging && arbSegA && currentDragPoint && (
              <DragPreviewLine from={arbSegA} to={currentDragPoint} />
            )}

            {displayArbA && displayArbB && (
              <>
                <ArbitrarySegmentViz
                  a={displayArbA}
                  b={displayArbB}
                  visible={true}
                />

                <ConvexHullViz
                  hullVertices={displayHullVertices}
                  visible={visibility.showFSVD}
                />

                {arbResult && (
                  <FPVDProjection
                    hullVertices={showRotatedView
                      ? arbResult.hullIndices.map((i) => arbResult.rotatedVertices[i])
                      : arbHullVertices}
                    hullIndices={arbResult.hullIndices}
                    colors={colors}
                    bounds={arbBounds}
                    resolution={RESOLUTION}
                    visible={visibility.showFSVD}
                  />
                )}

                {arbResult && (
                  <ArbitraryInspector
                    result={arbResult}
                    zScale={zScale}
                    visible={visibility.showInspector}
                  />
                )}
              </>
            )}
          </>
        )}
      </Canvas>
    </div>
  );
}

export default App;
