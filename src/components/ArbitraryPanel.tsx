import type { Vec2 } from '../math/distance';
import type { ArbitraryHausdorffResult } from '../math/arbitraryHausdorff';
import type { BackwardPairResult } from '../math/arbitraryHausdorff';
import { HALFLINE_COLORS } from '../data/defaultCurve';

interface Props {
  result: ArbitraryHausdorffResult;
  vertices: Vec2[];
  a: Vec2;
  b: Vec2;
  onReset: () => void;
  showRotated: boolean;
  onToggleRotated: () => void;
  backwardPairs: { p: number; q: number; result: BackwardPairResult }[];
  frechetTerms: { dHForward: number; dHBackward: number; dbForward: number; dbBackward: number } | null;
}

export function ArbitraryPanel({
  result,
  vertices,
  a,
  b,
  onReset,
  showRotated,
  onToggleRotated,
  backwardPairs,
  frechetTerms,
}: Props) {
  const fmt = (n: number) => n.toFixed(3);
  const fmtAngle = (rad: number) => `${(rad * 180 / Math.PI).toFixed(1)}°`;

  return (
    <div style={panelStyle}>
      <div style={headerStyle}>Arbitrary Segment Inspector</div>

      {/* Segment info */}
      <div style={sectionStyle}>
        <div style={labelStyle}>Query Segment</div>
        <div style={rowStyle}>
          <span style={{ color: '#ff6b6b' }}>a = ({fmt(a[0])}, {fmt(a[1])})</span>
        </div>
        <div style={rowStyle}>
          <span style={{ color: '#6bcfff' }}>b = ({fmt(b[0])}, {fmt(b[1])})</span>
        </div>
        <div style={{ ...rowStyle, marginTop: 4 }}>
          <span style={{ color: '#aaa' }}>
            &alpha; = {isFinite(result.slope) ? fmt(result.slope) : '∞'}{' '}
            ({fmtAngle(result.frame.alpha)})
          </span>
        </div>
        <div style={rowStyle}>
          <span style={{ color: '#aaa' }}>
            &beta; = {isFinite(result.intercept) ? fmt(result.intercept) : 'N/A'}
          </span>
        </div>
        <div style={rowStyle}>
          <span style={{ color: '#aaa' }}>
            |ab| = {fmt(Math.sqrt((b[0]-a[0])**2 + (b[1]-a[1])**2))}
          </span>
        </div>
      </div>

      <div style={dividerStyle} />

      {/* Convex hull */}
      <div style={sectionStyle}>
        <div style={labelStyle}>Convex Hull</div>
        <div style={{ ...rowStyle, flexWrap: 'wrap', gap: 4 }}>
          {result.hullIndices.map((idx) => (
            <span
              key={idx}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 3,
                background: 'rgba(0,204,204,0.15)',
                borderRadius: 4,
                padding: '1px 6px',
                fontSize: 11,
              }}
            >
              <span style={{ color: HALFLINE_COLORS[idx], fontSize: 8 }}>&#9679;</span>
              p{idx}
            </span>
          ))}
        </div>
      </div>

      <div style={dividerStyle} />

      {/* FPVD queries */}
      <div style={sectionStyle}>
        <div style={labelStyle}>FPVD Queries</div>
        <div style={rowStyle}>
          <span style={{ color: '#aaa', flex: 1 }}>
            FPVD(<span style={{ color: '#ff6b6b' }}>a</span>) → p{result.fpvdAtA.index}
          </span>
          <span style={valueStyle}>{fmt(result.fpvdAtA.distance)}</span>
        </div>
        <div style={rowStyle}>
          <span style={{ color: '#aaa', flex: 1 }}>
            FPVD(<span style={{ color: '#6bcfff' }}>b</span>) → p{result.fpvdAtB.index}
          </span>
          <span style={valueStyle}>{fmt(result.fpvdAtB.distance)}</span>
        </div>
      </div>

      <div style={dividerStyle} />

      {/* Per-vertex distances */}
      <div style={sectionStyle}>
        <div style={labelStyle}>Vertex → Segment Distances</div>
        {vertices.map((v, i) => (
          <div key={i} style={rowStyle}>
            <span style={{ color: HALFLINE_COLORS[i], marginRight: 6, fontSize: 10 }}>&#9679;</span>
            <span style={{ flex: 1, color: '#aaa' }}>p{i}=({v[0].toFixed(1)},{v[1].toFixed(1)})</span>
            <span
              style={{
                ...valueStyle,
                fontWeight: i === result.winningVertexIndex ? 700 : 400,
                color: i === result.winningVertexIndex ? '#ffd700' : '#ccc',
              }}
            >
              {fmt(result.segmentDists[i])}
            </span>
          </div>
        ))}
      </div>

      <div style={dividerStyle} />

      {/* Backward pairs */}
      {backwardPairs.length > 0 && (
        <>
          <div style={sectionStyle}>
            <div style={labelStyle}>Backward Pairs (&delta;<sub style={subStyle}>pq</sub>)</div>
            {backwardPairs.map(({ p, q, result: bpResult }) => (
              <div key={`${p}-${q}`} style={rowStyle}>
                <span style={{ color: '#aaa', flex: 1 }}>
                  <span style={{ color: HALFLINE_COLORS[p], fontSize: 10 }}>&#9679;</span>
                  p{p} ↔{' '}
                  <span style={{ color: HALFLINE_COLORS[q], fontSize: 10 }}>&#9679;</span>
                  p{q}
                </span>
                <span style={valueStyle}>{fmt(bpResult.distance)}</span>
              </div>
            ))}
          </div>
          <div style={dividerStyle} />
        </>
      )}

      {/* Final result */}
      <div style={sectionStyle}>
        <div style={labelStyle}>Directed Hausdorff Distance</div>
        <div style={{ fontSize: 12, color: '#ccc' }}>
          D<sub style={subStyle}>H</sub>(P, ab) = max&#123;vertex-seg dists&#125;
        </div>
        <div style={bigResultStyle}>= {fmt(result.dH)}</div>
        <div style={{ fontSize: 11, color: '#999', marginTop: 4 }}>
          at vertex <span style={{ color: '#ffd700' }}>p{result.winningVertexIndex}</span>
          {' '}({result.winningSide === 'a'
            ? 'closest to a'
            : result.winningSide === 'b'
              ? 'closest to b'
              : 'perpendicular projection'})
        </div>
      </div>

      {/* Fréchet 4-term max */}
      {frechetTerms && (
        <>
          <div style={dividerStyle} />
          <div style={sectionStyle}>
            <div style={labelStyle}>Fréchet Distance (4 terms)</div>
            <div style={rowStyle}>
              <span style={{ color: '#aaa', flex: 1 }}>D<sub style={subStyle}>H</sub> forward</span>
              <span style={{ ...valueStyle, color: frechetTerms.dHForward === Math.max(frechetTerms.dHForward, frechetTerms.dHBackward, frechetTerms.dbForward, frechetTerms.dbBackward) ? '#ffd700' : '#ccc', fontWeight: frechetTerms.dHForward === Math.max(frechetTerms.dHForward, frechetTerms.dHBackward, frechetTerms.dbForward, frechetTerms.dbBackward) ? 700 : 400 }}>
                {fmt(frechetTerms.dHForward)}
              </span>
            </div>
            <div style={rowStyle}>
              <span style={{ color: '#aaa', flex: 1 }}>D<sub style={subStyle}>H</sub> backward</span>
              <span style={{ ...valueStyle, color: frechetTerms.dHBackward === Math.max(frechetTerms.dHForward, frechetTerms.dHBackward, frechetTerms.dbForward, frechetTerms.dbBackward) ? '#ffd700' : '#ccc', fontWeight: frechetTerms.dHBackward === Math.max(frechetTerms.dHForward, frechetTerms.dHBackward, frechetTerms.dbForward, frechetTerms.dbBackward) ? 700 : 400 }}>
                {fmt(frechetTerms.dHBackward)}
              </span>
            </div>
            <div style={rowStyle}>
              <span style={{ color: '#aaa', flex: 1 }}>D<sub style={subStyle}>B</sub> forward</span>
              <span style={{ ...valueStyle, color: frechetTerms.dbForward === Math.max(frechetTerms.dHForward, frechetTerms.dHBackward, frechetTerms.dbForward, frechetTerms.dbBackward) ? '#ffd700' : '#ccc', fontWeight: frechetTerms.dbForward === Math.max(frechetTerms.dHForward, frechetTerms.dHBackward, frechetTerms.dbForward, frechetTerms.dbBackward) ? 700 : 400 }}>
                {fmt(frechetTerms.dbForward)}
              </span>
            </div>
            <div style={rowStyle}>
              <span style={{ color: '#aaa', flex: 1 }}>D<sub style={subStyle}>B</sub> backward</span>
              <span style={{ ...valueStyle, color: frechetTerms.dbBackward === Math.max(frechetTerms.dHForward, frechetTerms.dHBackward, frechetTerms.dbForward, frechetTerms.dbBackward) ? '#ffd700' : '#ccc', fontWeight: frechetTerms.dbBackward === Math.max(frechetTerms.dHForward, frechetTerms.dHBackward, frechetTerms.dbForward, frechetTerms.dbBackward) ? 700 : 400 }}>
                {fmt(frechetTerms.dbBackward)}
              </span>
            </div>
            <div style={bigResultStyle}>
              = {fmt(Math.max(frechetTerms.dHForward, frechetTerms.dHBackward, frechetTerms.dbForward, frechetTerms.dbBackward))}
            </div>
          </div>
        </>
      )}

      <div style={dividerStyle} />

      {/* Controls */}
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={onToggleRotated} style={buttonStyle}>
          {showRotated ? '◉ Rotated View' : '○ Rotated View'}
        </button>
        <button onClick={onReset} style={{ ...buttonStyle, borderColor: 'rgba(255,107,107,0.4)' }}>
          Reset
        </button>
      </div>
    </div>
  );
}

const panelStyle: React.CSSProperties = {
  position: 'absolute',
  bottom: 16,
  left: 16,
  zIndex: 20,
  background: 'rgba(0, 0, 0, 0.85)',
  border: '1px solid rgba(255, 215, 0, 0.3)',
  borderRadius: 8,
  padding: '12px 16px',
  fontFamily: "'SF Mono', 'Fira Code', monospace",
  fontSize: 12,
  color: '#ddd',
  minWidth: 280,
  maxHeight: 'calc(100vh - 100px)',
  overflowY: 'auto',
  backdropFilter: 'blur(8px)',
};

const headerStyle: React.CSSProperties = {
  fontSize: 14,
  fontWeight: 600,
  color: '#ffd700',
  marginBottom: 10,
  letterSpacing: 0.5,
};

const sectionStyle: React.CSSProperties = {
  marginBottom: 4,
};

const labelStyle: React.CSSProperties = {
  fontSize: 11,
  color: '#999',
  marginBottom: 4,
  textTransform: 'uppercase',
  letterSpacing: 0.8,
};

const subStyle: React.CSSProperties = {
  fontSize: 9,
};

const rowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  padding: '1px 0',
  fontSize: 12,
};

const valueStyle: React.CSSProperties = {
  fontVariantNumeric: 'tabular-nums',
  textAlign: 'right' as const,
  color: '#ccc',
};

const dividerStyle: React.CSSProperties = {
  height: 1,
  background: 'rgba(255, 215, 0, 0.15)',
  margin: '8px 0',
};

const bigResultStyle: React.CSSProperties = {
  fontSize: 20,
  fontWeight: 700,
  color: '#ffd700',
  marginTop: 2,
};

const buttonStyle: React.CSSProperties = {
  background: 'rgba(255, 255, 255, 0.08)',
  border: '1px solid rgba(255, 215, 0, 0.3)',
  borderRadius: 6,
  color: '#ccc',
  padding: '4px 12px',
  fontSize: 11,
  fontFamily: "'SF Mono', 'Fira Code', monospace",
  cursor: 'pointer',
};
