import React from 'react';
import { ServiceManifest } from '@platform/ui-sdk';
import type { LicensingDraft } from '../../../domain/licensingCascade';
import { PkIcon } from '../../components/ServiceIcons';
import { AdminSwitch } from './AdminSwitch';

interface TenantSubscriptionsSectionProps {
  readonly catalog: readonly ServiceManifest[];
  readonly licensing: LicensingDraft;
  readonly canEdit: boolean;
  readonly busy: boolean;
  readonly onMarkFullSuite: () => void;
  readonly onSave: () => void;
  readonly onToggleService: (serviceKey: string) => void;
  readonly onToggleModule: (serviceKey: string, moduleKey: string) => void;
  readonly onToggleSubmodule: (serviceKey: string, dependsOnModule: string, submoduleKey: string) => void;
  readonly onToggleFeature: (serviceKey: string, dependsOnModule: string, dependsOnSubmodule: string | undefined, featureKey: string) => void;
}

export const TenantSubscriptionsSection: React.FC<TenantSubscriptionsSectionProps> = ({
  catalog,
  licensing,
  canEdit,
  busy,
  onMarkFullSuite,
  onSave,
  onToggleService,
  onToggleModule,
  onToggleSubmodule,
  onToggleFeature,
}) => (
  <div className="pk-stack">
    <div className="pk-row-between" style={{ background: '#f8fafc', padding: '12px 16px', borderRadius: 10, border: '1px solid var(--pk-border)' }}>
      <div style={{ fontSize: 12.5, color: 'var(--pk-text-secondary)' }}>
        <strong>Árbol Jerárquico de 4 Niveles:</strong> 1. Microservicio → 2. Módulo → 3. Submódulo → 4. Funcionalidad.
        Activas ahora: <strong>{licensing.services.length} áreas</strong> · <strong>{licensing.modules.length} módulos</strong> ·{' '}
        <strong>{licensing.features.length} funciones</strong>.
      </div>
      {canEdit && (
        <div className="pk-row-actions">
          <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={onMarkFullSuite}>
            Marcar Suite Completa
          </button>
          <button type="button" className="pk-btn pk-btn-primary" disabled={busy} onClick={onSave}>
            {busy ? 'Guardando...' : 'Guardar Licencias de 4 Niveles'}
          </button>
        </div>
      )}
    </div>

    <div className="pk-plan-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 390px), 1fr))' }}>
      {catalog.map((svc) => {
        const svcOn = licensing.services.includes(svc.serviceKey);
        return (
          <div className="pk-card" key={svc.serviceKey} style={{ opacity: svcOn ? 1 : 0.78 }}>
            <div className="pk-card-head" style={{ background: svcOn ? '#eff6ff' : '#f8fafc' }}>
              <AdminSwitch
                checked={svcOn}
                disabled={!canEdit}
                tone="emerald"
                onChange={() => onToggleService(svc.serviceKey)}
                label={
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontWeight: 800 }}>
                    <PkIcon name={svc.serviceKey} size={17} />
                    <span>1. {svc.displayName}</span>
                  </span>
                }
              />
              <span className={`pk-badge ${svcOn ? 'pk-badge-emerald' : 'pk-badge-slate'}`}>
                {svcOn ? 'Activo' : 'Inactivo'}
              </span>
            </div>

            <div className="pk-card-body" style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 12 }}>
              {svc.modules.map((mod) => {
                const modOn = svcOn && licensing.modules.includes(mod.moduleKey);
                const modSubs = (svc.submodules || []).filter((sm) => sm.dependsOnModule === mod.moduleKey);
                const directFeats = (svc.features || []).filter(
                  (f) => f.dependsOnModule === mod.moduleKey && !f.dependsOnSubmodule
                );
                return (
                  <div
                    key={mod.moduleKey}
                    style={{
                      borderRadius: 8,
                      border: '1px solid var(--pk-border)',
                      background: modOn ? '#ffffff' : '#f8fafc',
                      padding: 9,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                    }}
                  >
                    <div className="pk-row-between">
                      <AdminSwitch
                        checked={modOn}
                        disabled={!canEdit || !svcOn}
                        onChange={() => onToggleModule(svc.serviceKey, mod.moduleKey)}
                        label={<span>{mod.tabIcon} 2. {mod.displayName}</span>}
                      />
                      <span className={`pk-badge ${modOn ? 'pk-badge-blue' : 'pk-badge-slate'}`}>Módulo</span>
                    </div>

                    {modSubs.map((sm) => {
                      const subOn = modOn && licensing.submodules.includes(sm.submoduleKey);
                      const subFeats = (svc.features || []).filter((f) => f.dependsOnSubmodule === sm.submoduleKey);
                      return (
                        <div
                          key={sm.submoduleKey}
                          style={{
                            marginLeft: 14,
                            padding: '6px 9px',
                            borderRadius: 7,
                            borderLeft: subOn ? '3px solid var(--pk-primary)' : '3px solid #cbd5e1',
                            background: '#f8fafc',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 5,
                          }}
                        >
                          <label style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, fontWeight: 700, cursor: modOn && canEdit ? 'pointer' : 'not-allowed' }}>
                            <input
                              type="checkbox"
                              disabled={!canEdit || !modOn}
                              checked={subOn}
                              onChange={() => onToggleSubmodule(svc.serviceKey, mod.moduleKey, sm.submoduleKey)}
                            />
                            <span>3. {sm.displayName}</span>
                          </label>
                          {subFeats.map((feat) => (
                            <label
                              key={feat.featureKey}
                              style={{
                                marginLeft: 16,
                                display: 'flex',
                                alignItems: 'center',
                                gap: 7,
                                fontSize: 11.5,
                                color: 'var(--pk-text-secondary)',
                                cursor: subOn && canEdit ? 'pointer' : 'not-allowed',
                              }}
                            >
                              <input
                                type="checkbox"
                                disabled={!canEdit || !subOn}
                                checked={subOn && licensing.features.includes(feat.featureKey)}
                                onChange={() => onToggleFeature(svc.serviceKey, feat.dependsOnModule, feat.dependsOnSubmodule, feat.featureKey)}
                              />
                              <span>4. {feat.displayName}</span>
                            </label>
                          ))}
                        </div>
                      );
                    })}

                    {directFeats.map((feat) => (
                      <label
                        key={feat.featureKey}
                        style={{
                          marginLeft: 16,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 7,
                          fontSize: 11.5,
                          color: 'var(--pk-text-secondary)',
                          cursor: modOn && canEdit ? 'pointer' : 'not-allowed',
                        }}
                      >
                        <input
                          type="checkbox"
                          disabled={!canEdit || !modOn}
                          checked={modOn && licensing.features.includes(feat.featureKey)}
                          onChange={() => onToggleFeature(svc.serviceKey, feat.dependsOnModule, feat.dependsOnSubmodule, feat.featureKey)}
                        />
                        <span>4. {feat.displayName}</span>
                      </label>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  </div>
);
