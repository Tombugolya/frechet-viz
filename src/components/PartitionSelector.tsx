export type Partition = 'full' | 'firstHalf' | 'secondHalf';

interface Props {
  partition: Partition;
  onChange: (p: Partition) => void;
  // Disable a sub-partition when the corresponding top-level group is too small to split (size < 2).
  firstHalfDisabled?: boolean;
  secondHalfDisabled?: boolean;
}

export function PartitionSelector({
  partition,
  onChange,
  firstHalfDisabled,
  secondHalfDisabled,
}: Props) {
  return (
    <div style={containerStyle}>
      <span style={labelStyle}>Active Partition</span>
      <button
        style={partition === 'full' ? activeStyle : tabStyle}
        onClick={() => onChange('full')}
      >
        Full Curve (P × P)
      </button>
      <button
        style={
          firstHalfDisabled
            ? disabledStyle
            : partition === 'firstHalf'
              ? activeStyle
              : tabStyle
        }
        onClick={() => !firstHalfDisabled && onChange('firstHalf')}
        disabled={firstHalfDisabled}
        title={firstHalfDisabled ? 'Need at least 2 points in S to split' : ''}
      >
        First Half (S × S)
      </button>
      <button
        style={
          secondHalfDisabled
            ? disabledStyle
            : partition === 'secondHalf'
              ? activeStyle
              : tabStyle
        }
        onClick={() => !secondHalfDisabled && onChange('secondHalf')}
        disabled={secondHalfDisabled}
        title={secondHalfDisabled ? 'Need at least 2 points in T to split' : ''}
      >
        Second Half (T × T)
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
  alignItems: 'center',
  gap: 4,
  background: 'rgba(0, 0, 0, 0.7)',
  borderRadius: 8,
  padding: '4px 8px',
  backdropFilter: 'blur(8px)',
  border: '1px solid rgba(255, 215, 0, 0.25)',
};

const labelStyle: React.CSSProperties = {
  color: '#ffd700',
  fontSize: 10,
  fontFamily: "'SF Mono', 'Fira Code', monospace",
  textTransform: 'uppercase',
  letterSpacing: 0.6,
  marginRight: 4,
};

const tabStyle: React.CSSProperties = {
  background: 'transparent',
  border: 'none',
  color: '#888',
  padding: '5px 12px',
  fontSize: 11,
  fontFamily: "'SF Mono', 'Fira Code', monospace",
  cursor: 'pointer',
  borderRadius: 6,
  transition: 'all 0.15s',
};

const activeStyle: React.CSSProperties = {
  ...tabStyle,
  background: 'rgba(255, 215, 0, 0.18)',
  color: '#ffd700',
  fontWeight: 600,
};

const disabledStyle: React.CSSProperties = {
  ...tabStyle,
  color: '#444',
  cursor: 'not-allowed',
};
