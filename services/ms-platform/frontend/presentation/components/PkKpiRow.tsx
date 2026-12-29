import React from 'react';

export const PkKpiRow: React.FC<{
  items: readonly { label: string; value: string; color?: string }[];
}> = ({ items }) => (
  <div className="pk-kpi-row">
    {items.map((it) => (
      <div className="pk-kpi-card" key={it.label}>
        <div className="pk-kpi-label">{it.label}</div>
        <div className="pk-kpi-value pk-num" style={it.color ? { color: it.color } : undefined}>
          {it.value}
        </div>
      </div>
    ))}
  </div>
);
