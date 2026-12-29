import React from 'react';

export interface PkTypeCardOption {
  key: string;
  icon: string;
  title: string;
  description: string;
  badge?: string;
}

export const PkTypeCards: React.FC<{
  label?: string;
  options: readonly PkTypeCardOption[];
  value: string;
  onChange: (key: string) => void;
  disabled?: boolean;
}> = ({ label, options, value, onChange, disabled = false }) => (
  <div>
    {label && <div className="pk-label" style={{ marginBottom: 10 }}>{label}</div>}
    <div className="pk-type-grid">
      {options.map((opt) => {
        const isActive = opt.key === value;
        return (
          <button
            key={opt.key}
            type="button"
            disabled={disabled}
            className={`pk-type-card${isActive ? ' active' : ''}`}
            onClick={() => onChange(opt.key)}
          >
            <span className="pk-type-icon">{opt.icon}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                <span className="pk-type-title">{opt.title}</span>
                {opt.badge && <span className="pk-badge pk-badge-blue">{opt.badge}</span>}
              </div>
              <div className="pk-type-desc">{opt.description}</div>
            </div>
          </button>
        );
      })}
    </div>
  </div>
);
