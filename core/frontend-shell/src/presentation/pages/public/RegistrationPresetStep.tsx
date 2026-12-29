import React from 'react';
import { BusinessPresetSpec, formatCop } from '@platform/ui-sdk';

interface RegistrationPresetStepProps {
  readonly presets: readonly BusinessPresetSpec[];
  readonly selectedPresetKey: string;
  readonly onSelectPreset: (presetKey: string) => void;
  readonly onCustomizePreset: (presetKey: string) => void;
  readonly onSwitchToLogin: () => void;
  readonly onContinue: () => void;
}

export const RegistrationPresetStep: React.FC<RegistrationPresetStepProps> = ({
  presets,
  selectedPresetKey,
  onSelectPreset,
  onCustomizePreset,
  onSwitchToLogin,
  onContinue,
}) => (
  <div className="pk-stack">
    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--pk-text-secondary)' }}>
      Selecciona el giro principal de tu empresa para preconfigurar las herramientas ideales:
    </div>
    <div className="pk-plan-grid">
      {presets.map((p) => {
        const isSelected = p.key === selectedPresetKey;
        return (
          <div
            key={p.key}
            role="button"
            tabIndex={0}
            className={`pk-plan-card ${isSelected ? 'selected' : ''}`}
            style={{ cursor: 'pointer' }}
            onClick={() => onSelectPreset(p.key)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectPreset(p.key);
              }
            }}
          >
            <div>
              <div className="pk-row-between" style={{ marginBottom: 6 }}>
                <span className="pk-badge pk-badge-blue">{p.badge}</span>
                <span
                  style={{
                    fontWeight: 900,
                    fontSize: 14,
                    color: 'var(--pk-navy)',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {formatCop(p.baseMonthlyCop)}/mes
                </span>
              </div>
              <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--pk-navy)', marginBottom: 6 }}>{p.name}</div>
              <p style={{ margin: 0, fontSize: 12.5, color: 'var(--pk-muted)', lineHeight: 1.45 }}>{p.description}</p>
            </div>
            <div className="pk-row-between" style={{ paddingTop: 8, borderTop: '1px solid #f1f5f9' }}>
              <span style={{ fontSize: 11.5, fontWeight: 700, color: isSelected ? 'var(--pk-primary)' : '#64748b' }}>
                {isSelected ? 'Plan Seleccionado ✓' : 'Clic para elegir'}
              </span>
              <button
                type="button"
                className={`pk-btn pk-btn-sm ${isSelected ? 'pk-btn-primary' : 'pk-btn-outline'}`}
                onClick={(ev) => {
                  ev.stopPropagation();
                  onCustomizePreset(p.key);
                }}
              >
                Personalizar →
              </button>
            </div>
          </div>
        );
      })}
    </div>

    <div className="pk-row-between" style={{ marginTop: 8 }}>
      <button type="button" className="pk-btn pk-btn-outline" onClick={onSwitchToLogin}>
        ¿Ya tienes cuenta? Iniciar Sesión
      </button>
      <button type="button" className="pk-btn pk-btn-primary" onClick={onContinue}>
        Continuar al Paso 2: Personalizar Módulos →
      </button>
    </div>
  </div>
);
