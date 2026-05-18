import type { Vec2, DBResult } from '../math/distance';
import { HALFLINE_COLORS } from '../data/defaultCurve';

interface Props {
  prefix: Vec2[];
  suffix: Vec2[];
  prefixGlobalIndices: number[];
  suffixGlobalIndices: number[];
  partitionLabel: string;
  queryY: number;
  dbResult: DBResult;
}

export function DBPanel({
  prefix,
  suffix,
  prefixGlobalIndices,
  suffixGlobalIndices,
  partitionLabel,
  queryY,
  dbResult,
}: Props) {
  const fmt = (n: number) => n.toFixed(3);

  return (
    <div style={panelStyle}>
      <div style={headerStyle}>Backward Pairs Inspector</div>

      {/* Split info */}
      <div style={sectionStyle}>
        <div style={labelStyle}>{partitionLabel}</div>

        <div style={{ marginBottom: 6 }}>
          <span style={{ color: '#ff6666', fontWeight: 600, fontSize: 11 }}>
            S (prefix) — rightward rays →
          </span>
          <div style={vertexListStyle}>
            {prefix.map((v, i) => {
              const gi = prefixGlobalIndices[i];
              return (
                <span key={i} style={vertexChipStyle('#ff4444', HALFLINE_COLORS[gi % HALFLINE_COLORS.length])}>
                  p{gi}=({v[0].toFixed(1)},{v[1].toFixed(1)})
                </span>
              );
            })}
          </div>
        </div>

        <div>
          <span style={{ color: '#6699ff', fontWeight: 600, fontSize: 11 }}>
            T (suffix) — leftward rays ←
          </span>
          <div style={vertexListStyle}>
            {suffix.map((v, j) => {
              const gi = suffixGlobalIndices[j];
              return (
                <span key={j} style={vertexChipStyle('#4488ff', HALFLINE_COLORS[gi % HALFLINE_COLORS.length])}>
                  p{gi}=({v[0].toFixed(1)},{v[1].toFixed(1)})
                </span>
              );
            })}
          </div>
        </div>
      </div>

      <div style={dividerStyle} />

      {/* DB result */}
      <div style={sectionStyle}>
        <div style={labelStyle}>
          D<sub style={{ fontSize: 9 }}>B</sub> at y = {fmt(queryY)}
        </div>
        <div style={{ fontSize: 11, color: '#ccc', marginBottom: 4 }}>
          h<sub style={{ fontSize: 8 }}>→S</sub>(x*) = h<sub style={{ fontSize: 8 }}>←T</sub>(x*)
        </div>
        <div style={bigResultStyle}>
          = {fmt(dbResult.dbValue)}
        </div>

        {/* True intersection */}
        <div style={{ marginTop: 8, fontSize: 11 }}>
          <span style={{ color: '#00ff88', fontWeight: 600 }}>● true x*</span>{' '}
          <span style={{ color: '#ddd' }}>= {fmt(dbResult.intersectionX)}</span>
          <span style={{ color: '#666', fontSize: 10, marginLeft: 4 }}>
            (h<sub style={{ fontSize: 7 }}>S</sub> = h<sub style={{ fontSize: 7 }}>T</sub>)
          </span>
        </div>

        {/* Bottleneck start */}
        <div style={{ marginTop: 4, fontSize: 11 }}>
          <span style={{ color: '#ffd700', fontWeight: 600 }}>● bottleneck start</span>{' '}
          <span style={{ color: '#ddd' }}>= {fmt(dbResult.bottleneckStartX)}</span>
        </div>

        {/* Plateau range */}
        <div style={{ marginTop: 4, fontSize: 10, color: '#999' }}>
          plateau range = [{fmt(dbResult.bottleneckStartX)}, {fmt(dbResult.bottleneckEndX)}]
          <span style={{ color: '#666', marginLeft: 4 }}>
            ({fmt(Math.max(0, dbResult.bottleneckEndX - dbResult.bottleneckStartX))} wide)
          </span>
        </div>

        {!dbResult.intersectionExists && (
          <div style={{ marginTop: 4, fontSize: 10, color: '#ff8866' }}>
            asymptotic case — h<sub style={{ fontSize: 7 }}>S</sub> and h<sub style={{ fontSize: 7 }}>T</sub> do not strictly cross
          </div>
        )}
      </div>

      <div style={dividerStyle} />

      {/* Explanation */}
      <div style={{ fontSize: 10, color: '#666', lineHeight: 1.5 }}>
        <span style={{ color: '#00ff88' }}>Green ring</span> = true geometric
        intersection x* (h<sub style={{ fontSize: 7 }}>S</sub> = h<sub style={{ fontSize: 7 }}>T</sub>),
        the algorithmic D<sub style={{ fontSize: 7 }}>B</sub> point.{' '}
        <span style={{ color: '#ffd700' }}>Yellow dot</span> = where the
        bottleneck plateau starts. The shaded gold strip shows the range over
        which the leash length is tied.
      </div>
    </div>
  );
}

function vertexChipStyle(bgColor: string, dotColor: string): React.CSSProperties {
  return {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 3,
    fontSize: 10,
    color: '#ccc',
    background: `${bgColor}22`,
    border: `1px solid ${bgColor}44`,
    borderRadius: 3,
    padding: '1px 5px',
    marginRight: 4,
    marginTop: 2,
  };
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
  width: 260,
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

const vertexListStyle: React.CSSProperties = {
  marginTop: 3,
  display: 'flex',
  flexWrap: 'wrap',
};
