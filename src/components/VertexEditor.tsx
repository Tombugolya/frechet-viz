import { HALFLINE_COLORS } from '../data/defaultCurve';
import type { Vec2 } from '../math/distance';

interface Props {
  vertices: Vec2[];
  onChange: (vertices: Vec2[]) => void;
}

export function VertexEditor({ vertices, onChange }: Props) {
  const updateVertex = (i: number, axis: 0 | 1, value: number) => {
    const next = vertices.map((v) => [...v] as Vec2);
    next[i][axis] = value;
    onChange(next);
  };

  const addVertex = () => {
    if (vertices.length >= 5) return;
    // Place new vertex offset from the last one
    const last = vertices[vertices.length - 1];
    onChange([...vertices, [last[0] + 1, last[1] + 1] as Vec2]);
  };

  const removeVertex = (i: number) => {
    if (vertices.length <= 2) return;
    onChange(vertices.filter((_, j) => j !== i));
  };

  return (
    <div style={panelStyle}>
      <div style={headerStyle}>Curve Vertices</div>
      <div style={countStyle}>{vertices.length} / 5 points</div>

      {vertices.map((v, i) => (
        <div key={i} style={rowStyle}>
          <span
            style={{
              ...dotStyle,
              backgroundColor: HALFLINE_COLORS[i % HALFLINE_COLORS.length],
            }}
          />
          <span style={labelStyle}>p{i}</span>

          <label style={inputGroupStyle}>
            x
            <input
              type="range"
              min={-1}
              max={8}
              step={0.1}
              value={v[0]}
              onChange={(e) => updateVertex(i, 0, parseFloat(e.target.value))}
              style={sliderStyle}
            />
            <span style={numStyle}>{v[0].toFixed(1)}</span>
          </label>

          <label style={inputGroupStyle}>
            y
            <input
              type="range"
              min={-0.5}
              max={8}
              step={0.1}
              value={v[1]}
              onChange={(e) => updateVertex(i, 1, parseFloat(e.target.value))}
              style={sliderStyle}
            />
            <span style={numStyle}>{v[1].toFixed(1)}</span>
          </label>

          {vertices.length > 2 && (
            <button
              onClick={() => removeVertex(i)}
              style={removeBtnStyle}
              title="Remove vertex"
            >
              x
            </button>
          )}
        </div>
      ))}

      {vertices.length < 5 && (
        <button onClick={addVertex} style={addBtnStyle}>
          + Add vertex
        </button>
      )}
    </div>
  );
}

const panelStyle: React.CSSProperties = {
  position: 'absolute',
  top: 60,
  left: 16,
  zIndex: 20,
  background: 'rgba(0, 0, 0, 0.85)',
  border: '1px solid rgba(255, 255, 255, 0.15)',
  borderRadius: 8,
  padding: '10px 14px',
  fontFamily: "'SF Mono', 'Fira Code', monospace",
  fontSize: 11,
  color: '#ddd',
  minWidth: 260,
  backdropFilter: 'blur(8px)',
};

const headerStyle: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 600,
  marginBottom: 4,
  color: '#fff',
};

const countStyle: React.CSSProperties = {
  fontSize: 10,
  color: '#777',
  marginBottom: 8,
};

const rowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 6,
  marginBottom: 6,
  padding: '4px 0',
  borderBottom: '1px solid rgba(255,255,255,0.05)',
};

const dotStyle: React.CSSProperties = {
  width: 8,
  height: 8,
  borderRadius: '50%',
  flexShrink: 0,
};

const labelStyle: React.CSSProperties = {
  width: 20,
  color: '#aaa',
  flexShrink: 0,
};

const inputGroupStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 3,
  color: '#888',
  fontSize: 10,
  flex: 1,
};

const sliderStyle: React.CSSProperties = {
  width: 60,
  height: 4,
  accentColor: '#888',
  cursor: 'pointer',
};

const numStyle: React.CSSProperties = {
  width: 28,
  textAlign: 'right',
  color: '#ccc',
  fontVariantNumeric: 'tabular-nums',
  fontSize: 10,
};

const removeBtnStyle: React.CSSProperties = {
  background: 'none',
  border: '1px solid rgba(255,100,100,0.3)',
  color: '#f66',
  borderRadius: 4,
  width: 18,
  height: 18,
  cursor: 'pointer',
  fontSize: 10,
  lineHeight: '16px',
  textAlign: 'center',
  padding: 0,
  flexShrink: 0,
};

const addBtnStyle: React.CSSProperties = {
  background: 'rgba(255,255,255,0.05)',
  border: '1px solid rgba(255,255,255,0.15)',
  color: '#aaa',
  borderRadius: 4,
  padding: '4px 10px',
  cursor: 'pointer',
  fontSize: 11,
  marginTop: 4,
  width: '100%',
};
