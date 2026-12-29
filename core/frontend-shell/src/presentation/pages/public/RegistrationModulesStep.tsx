import React from 'react';
import { BusinessPresetSpec, formatCop, ServiceManifest } from '@platform/ui-sdk';
import { PkIcon } from '../../components/ServiceIcons';

interface RegistrationModulesStepProps {
  readonly activePreset: BusinessPresetSpec | undefined;
  readonly catalog: readonly ServiceManifest[];
  readonly selectedServices: readonly string[];
  readonly selectedModules: readonly string[];
  readonly extraSvcCop: number;
  readonly onToggleService: (serviceKey: string, checked: boolean) => void;
  readonly onToggleModule: (serviceKey: string, moduleKey: string, checked: boolean) => void;
  readonly onBack: () => void;
  readonly onContinue: () => void;
}

export const RegistrationModulesStep: React.FC<RegistrationModulesStepProps> = ({
  activePreset,
  catalog,
  selectedServices,
  selectedModules,
  extraSvcCop,
  onToggleService,
  onToggleModule,
  onBack,
  onContinue,
}) => (
  <div className="pk-stack">
    <div
      style={{
        background: '#f8fafc',
        border: '1px solid var(--pk-border)',
        borderRadius: 10,
        padding: '12px 16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: 10,
      }}
    >
      <div>
        <div style={{ fontWeight: 800, fontSize: 13.5, color: 'var(--pk-navy)' }}>
          Plan Base: {activePreset?.name} ({formatCop(activePreset?.baseMonthlyCop || 169000)}/mes)
        </div>
        <div style={{ fontSize: 12, color: 'var(--pk-muted)' }}>
          Las áreas de tu giro ya están marcadas. Puedes activar o quitar áreas y secciones según necesites.
        </div>
      </div>
      <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={onBack}>
        Cambiar Giro
      </button>
    </div>

    <div className="pk-plan-grid">
      {catalog
        .filter((s) => s.serviceKey !== 'ms-impresiones')
        .map((svc) => {
          const checked = selectedServices.includes(svc.serviceKey);
          const includedInBase =
            activePreset?.key === 'full' || Boolean(activePreset?.includedServices.includes(svc.serviceKey));
          return (
            <div key={svc.serviceKey} className={`pk-plan-card ${checked ? 'selected' : ''}`}>
              <div>
                <div className="pk-row-between" style={{ marginBottom: 8 }}>
                  <label
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 9,
                      fontWeight: 800,
                      fontSize: 14,
                      color: 'var(--pk-navy)',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => onToggleService(svc.serviceKey, e.target.checked)}
                      style={{ width: 16, height: 16 }}
                    />
                    <PkIcon name={svc.serviceKey} size={18} />
                    <span>{svc.displayName}</span>
                  </label>
                  {includedInBase ? (
                    <span className="pk-badge pk-badge-emerald">Incluido</span>
                  ) : (
                    <span className="pk-badge pk-badge-blue">+{formatCop(extraSvcCop)}</span>
                  )}
                </div>
                <p style={{ margin: '0 0 8px', fontSize: 12, color: 'var(--pk-muted)' }}>{svc.summary}</p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  {(svc.modules || []).map((mod) => (
                    <label
                      key={mod.moduleKey}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 7,
                        fontSize: 12,
                        color: '#334155',
                        background: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: 7,
                        padding: '5px 9px',
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked && selectedModules.includes(mod.moduleKey)}
                        onChange={(e) => onToggleModule(svc.serviceKey, mod.moduleKey, e.target.checked)}
                      />
                      <span style={{ textTransform: 'none' }}>{mod.displayName}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
    </div>

    <div className="pk-row-between" style={{ marginTop: 8 }}>
      <button type="button" className="pk-btn pk-btn-outline" onClick={onBack}>
        ← Volver al Paso 1
      </button>
      <button type="button" className="pk-btn pk-btn-primary" onClick={onContinue}>
        Continuar al Paso 3: Datos de tu Empresa →
      </button>
    </div>
  </div>
);
