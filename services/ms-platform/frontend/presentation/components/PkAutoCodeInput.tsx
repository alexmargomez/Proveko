import React, { useId } from 'react';

export const PkAutoCodeInput: React.FC<{ label: string; value: string }> = ({ label, value }) => {
  const inputId = useId();
  return (
    <div className="pk-field">
      <label htmlFor={inputId}>
        <span>{label}</span>
        <span style={{ color: 'var(--pk-emerald)', fontSize: 10.5 }}>Automático</span>
      </label>
      <input
        id={inputId}
        type="text"
        value={value}
        readOnly
        style={{ background: '#e2e8f0', fontWeight: 800, color: '#0f172a' }}
      />
    </div>
  );
};
