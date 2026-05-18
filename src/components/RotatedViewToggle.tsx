interface Props {
  show: boolean;
  onToggle: () => void;
  disabled: boolean;
}

export function RotatedViewToggle({ show, onToggle, disabled }: Props) {
  return (
    <div style={containerStyle}>
      <button
        style={show ? activeStyle : tabStyle}
        onClick={onToggle}
        disabled={disabled}
        title={disabled ? 'Draw a segment first' : 'Toggle rotated view where ab is horizontal'}
      >
        {show ? '◉' : '○'} Rotated View
      </button>
    </div>
  );
}

const containerStyle: React.CSSProperties = {
  position: 'absolute',
  top: 100,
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
  background: 'rgba(255, 215, 0, 0.15)',
  color: '#ffd700',
  fontWeight: 600,
};
