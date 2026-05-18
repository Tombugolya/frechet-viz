export type Mode = 'hausdorff' | 'backward' | 'arbitrary';

interface Props {
  mode: Mode;
  onModeChange: (mode: Mode) => void;
}

export function ModeSwitcher({ mode, onModeChange }: Props) {
  return (
    <div style={containerStyle}>
      <button
        style={mode === 'hausdorff' ? activeStyle : tabStyle}
        onClick={() => onModeChange('hausdorff')}
      >
        Hausdorff (D<sub>H</sub>)
      </button>
      <button
        style={mode === 'backward' ? activeStyle : tabStyle}
        onClick={() => onModeChange('backward')}
      >
        Backward Pairs (D<sub>B</sub>)
      </button>
      <button
        style={mode === 'arbitrary' ? activeStyle : tabStyle}
        onClick={() => onModeChange('arbitrary')}
      >
        Arbitrary (&alpha;)
      </button>
    </div>
  );
}

const containerStyle: React.CSSProperties = {
  position: 'absolute',
  top: 56,
  left: '50%',
  transform: 'translateX(-50%)',
  zIndex: 20,
  display: 'flex',
  gap: 2,
  background: 'rgba(0, 0, 0, 0.7)',
  borderRadius: 8,
  padding: 3,
  backdropFilter: 'blur(8px)',
  border: '1px solid rgba(255,255,255,0.1)',
};

const tabStyle: React.CSSProperties = {
  background: 'transparent',
  border: 'none',
  color: '#888',
  padding: '6px 16px',
  fontSize: 12,
  fontFamily: "'SF Mono', 'Fira Code', monospace",
  cursor: 'pointer',
  borderRadius: 6,
  transition: 'all 0.15s',
};

const activeStyle: React.CSSProperties = {
  ...tabStyle,
  background: 'rgba(255, 255, 255, 0.12)',
  color: '#fff',
  fontWeight: 600,
};
