import React from 'react';

export const PkProgressBar: React.FC<{
  label?: string;
  valueLabel?: string;
  pct: number;
  tone?: 'emerald' | 'blue' | 'amber' | 'rose' | 'purple';
}> = ({ label, valueLabel, pct, tone = 'blue' }) => {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(pct) ? pct : 0));
  return (
    <div className="pk-meter-wrap">
      {(label || valueLabel) && (
        <div className="pk-meter-head">
          <span>{label || ''}</span>
          <span>{valueLabel || `${Math.round(clamped)}%`}</span>
        </div>
      )}
      <div className="pk-meter-track">
        <div className={`pk-meter-fill ${tone}`} style={{ width: `${clamped}%` }} />
      </div>
    </div>
  );
};

export const PkDistributionStrip: React.FC<{
  title?: string;
  segments: readonly { label: string; value: number; displayValue: string; color: string }[];
}> = ({ title, segments }) => {
  const total = segments.reduce((acc, s) => acc + Math.max(0, s.value || 0), 0);
  return (
    <div className="pk-dist-card">
      {title && <div style={{ fontSize: 13, fontWeight: 800, color: 'var(--pk-navy)' }}>{title}</div>}
      <div className="pk-dist-bar">
        {total <= 0 ? (
          <div style={{ width: '100%', background: '#e2e8f0' }} />
        ) : (
          segments
            .filter((s) => s.value > 0)
            .map((s) => (
              <div
                key={s.label}
                title={`${s.label}: ${s.displayValue}`}
                style={{ width: `${Math.max(2, (s.value / total) * 100)}%`, background: s.color }}
              />
            ))
        )}
      </div>
      <div className="pk-dist-legend">
        {segments.map((s) => (
          <div className="pk-dist-legend-item" key={s.label}>
            <span className="pk-dist-swatch" style={{ background: s.color }} />
            <span>{s.label}:</span>
            <strong>{s.displayValue}</strong>
          </div>
        ))}
      </div>
    </div>
  );
};
