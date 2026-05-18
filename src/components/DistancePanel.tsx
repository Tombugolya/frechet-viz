import type { HausdorffResult } from '../math/distance';
import type { Vec2 } from '../math/distance';
import { HALFLINE_COLORS } from '../data/defaultCurve';

interface Props {
  result: HausdorffResult | null;
  vertices: Vec2[];
  a: Vec2;
  b: Vec2;
}

export function DistancePanel({ result, vertices, a, b }: Props) {
  if (!result) return null;

  const fmt = (n: number) => n.toFixed(3);

  return (
    <div style={panelStyle}>
      <div style={headerStyle}>Distance Inspector</div>

      {/* Segment endpoints */}
      <div style={sectionStyle}>
        <div style={labelStyle}>Query Segment</div>
        <div style={rowStyle}>
          <span style={{ color: '#ff6b6b' }}>a = ({fmt(a[0])}, {fmt(a[1])})</span>
        </div>
        <div style={rowStyle}>
          <span style={{ color: '#6bcfff' }}>b = ({fmt(b[0])}, {fmt(b[1])})</span>
        </div>
      </div>

      <div style={dividerStyle} />

      {/* h←S(a) */}
      <div style={sectionStyle}>
        <div style={labelStyle}>
          h<sub style={subStyle}>&#8592;S</sub>(a) &mdash; leftward rays at <span style={{ color: '#ff6b6b' }}>a</span>
        </div>
        {vertices.map((v, i) => (
          <div key={i} style={rowStyle}>
            <span style={{ color: HALFLINE_COLORS[i], marginRight: 6, fontSize: 10 }}>&#9679;</span>
            <span style={vertexLabelStyle}>p{i}=({v[0]},{v[1]})</span>
            <span style={{
              ...valueStyle,
              fontWeight: i === result.hLeftAIndex ? 700 : 400,
              color: i === result.hLeftAIndex ? '#ffd700' : '#ccc',
            }}>
              {fmt(result.leftDists[i])}
            </span>
          </div>
        ))}
        <div style={resultRowStyle}>
          max = <span style={{ color: '#ffd700', fontWeight: 700 }}>{fmt(result.hLeftA)}</span>
          <span style={{ color: HALFLINE_COLORS[result.hLeftAIndex], marginLeft: 6, fontSize: 10 }}>
            (p{result.hLeftAIndex})
          </span>
        </div>
      </div>

      <div style={dividerStyle} />

      {/* h→S(b) */}
      <div style={sectionStyle}>
        <div style={labelStyle}>
          h<sub style={subStyle}>&#8594;S</sub>(b) &mdash; rightward rays at <span style={{ color: '#6bcfff' }}>b</span>
        </div>
        {vertices.map((v, i) => (
          <div key={i} style={rowStyle}>
            <span style={{ color: HALFLINE_COLORS[i], marginRight: 6, fontSize: 10 }}>&#9679;</span>
            <span style={vertexLabelStyle}>p{i}=({v[0]},{v[1]})</span>
            <span style={{
              ...valueStyle,
              fontWeight: i === result.hRightBIndex ? 700 : 400,
              color: i === result.hRightBIndex ? '#ffd700' : '#ccc',
            }}>
              {fmt(result.rightDists[i])}
            </span>
          </div>
        ))}
        <div style={resultRowStyle}>
          max = <span style={{ color: '#ffd700', fontWeight: 700 }}>{fmt(result.hRightB)}</span>
          <span style={{ color: HALFLINE_COLORS[result.hRightBIndex], marginLeft: 6, fontSize: 10 }}>
            (p{result.hRightBIndex})
          </span>
        </div>
      </div>

      <div style={dividerStyle} />

      {/* Final DH result */}
      <div style={sectionStyle}>
        <div style={labelStyle}>Directed Hausdorff Distance</div>
        <div style={finalResultStyle}>
          D<sub style={subStyle}>H</sub>(P, ab) = max&#123;{fmt(result.hLeftA)}, {fmt(result.hRightB)}&#125;
        </div>
        <div style={bigResultStyle}>
          = {fmt(result.dH)}
        </div>
        <div style={{ fontSize: 11, color: '#999', marginTop: 4 }}>
          determined by {result.winningSide === 'left' ? 'h\u2190S(a)' : 'h\u2192S(b)'} at vertex{' '}
          <span style={{ color: '#ffd700' }}>p{result.winningVertexIndex}</span>
        </div>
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

const vertexLabelStyle: React.CSSProperties = {
  flex: 1,
  color: '#aaa',
};

const valueStyle: React.CSSProperties = {
  fontVariantNumeric: 'tabular-nums',
  textAlign: 'right',
};

const resultRowStyle: React.CSSProperties = {
  marginTop: 4,
  paddingTop: 3,
  borderTop: '1px solid rgba(255,255,255,0.1)',
  fontSize: 12,
};

const dividerStyle: React.CSSProperties = {
  height: 1,
  background: 'rgba(255, 215, 0, 0.15)',
  margin: '8px 0',
};

const finalResultStyle: React.CSSProperties = {
  fontSize: 12,
  color: '#ccc',
};

const bigResultStyle: React.CSSProperties = {
  fontSize: 20,
  fontWeight: 700,
  color: '#ffd700',
  marginTop: 2,
};
