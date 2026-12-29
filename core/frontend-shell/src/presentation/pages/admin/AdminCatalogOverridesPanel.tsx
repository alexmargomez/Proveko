import React from 'react';
import { BusinessPresetSpec, PricingMatrixCOP, ServiceManifest, formatCop } from '@platform/ui-sdk';
import type { CatalogOverrides, PresetOverride, ServiceOverride } from '../../../domain/adminModels';
import { PkIcon } from '../../components/ServiceIcons';
import { AdminSwitch } from './AdminSwitch';

interface AdminCatalogOverridesPanelProps {
  readonly services: readonly ServiceManifest[];
  readonly presets: readonly BusinessPresetSpec[];
  readonly overrides: CatalogOverrides;
  readonly pricing: PricingMatrixCOP;
  readonly canEditCatalog: boolean;
  readonly busy: boolean;
  readonly onChangePricing: (next: PricingMatrixCOP) => void;
  readonly onUpdateServiceOverride: (serviceKey: string, patch: Partial<ServiceOverride>) => void;
  readonly onUpdatePresetOverride: (presetKey: string, patch: Partial<PresetOverride>) => void;
  readonly onPublishCatalog: () => void;
}

export const AdminCatalogOverridesPanel: React.FC<AdminCatalogOverridesPanelProps> = ({
  services,
  presets,
  overrides,
  pricing,
  canEditCatalog,
  busy,
  onChangePricing,
  onUpdateServiceOverride,
  onUpdatePresetOverride,
  onPublishCatalog,
}) => (
  <div className="pk-stack">
    <div className="pk-card">
      <div className="pk-card-head">
        <div>
          <div className="pk-card-title">Tarifas Unitarias de Ampliación de Plan (COP)</div>
          <div style={{ fontSize: 12, color: 'var(--pk-muted)', marginTop: 2 }}>
            Valores aplicados cuando un cliente activa servicios, módulos o funciones adicionales desde su estación o registro público.
          </div>
        </div>
        {canEditCatalog && (
          <button type="button" className="pk-btn pk-btn-primary" disabled={busy} onClick={onPublishCatalog}>
            {busy ? 'Guardando...' : 'Publicar Cambios del Catálogo'}
          </button>
        )}
      </div>
      <div className="pk-card-body">
        <div className="pk-form-grid cols-2">
          <div className="pk-field">
            <label>Microservicio Adicional (COP / mes)</label>
            <input
              type="number"
              disabled={!canEditCatalog}
              value={pricing.extraServiceCop}
              onChange={(e) => onChangePricing({ ...pricing, extraServiceCop: Number(e.target.value) || 0 })}
            />
          </div>
          <div className="pk-field">
            <label>Módulo Adicional (COP / mes)</label>
            <input
              type="number"
              disabled={!canEditCatalog}
              value={pricing.extraModuleCop}
              onChange={(e) => onChangePricing({ ...pricing, extraModuleCop: Number(e.target.value) || 0 })}
            />
          </div>
          <div className="pk-field">
            <label>Submódulo Adicional (COP / mes)</label>
            <input
              type="number"
              disabled={!canEditCatalog}
              value={pricing.extraSubmoduleCop}
              onChange={(e) => onChangePricing({ ...pricing, extraSubmoduleCop: Number(e.target.value) || 0 })}
            />
          </div>
          <div className="pk-field">
            <label>Funcionalidad Adicional (COP / mes)</label>
            <input
              type="number"
              disabled={!canEditCatalog}
              value={pricing.extraFeatureCop}
              onChange={(e) => onChangePricing({ ...pricing, extraFeatureCop: Number(e.target.value) || 0 })}
            />
          </div>
        </div>
      </div>
    </div>

    <div className="pk-card">
      <div className="pk-card-head">
        <div className="pk-card-title">Visibilidad Comercial por Microservicio ({services.length})</div>
      </div>
      <div className="pk-table-wrap">
        <table className="pk-table">
          <thead>
            <tr>
              <th>Microservicio</th>
              <th>Nombre Comercial Mostrado</th>
              <th>Categoría / Capacidad</th>
              <th>Visible en Tienda</th>
              <th>Venta Pública Autoservicio</th>
            </tr>
          </thead>
          <tbody>
            {services.map((svc) => {
              const ov = overrides.services[svc.serviceKey] || {
                serviceKey: svc.serviceKey,
                visibleInStore: true,
                publiclySellable: true,
                customDisplayName: '',
              };
              return (
                <tr key={svc.serviceKey}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <PkIcon name={svc.serviceKey} size={18} />
                      <div>
                        <strong>{svc.displayName}</strong>
                        <div><code style={{ fontSize: 11 }}>{svc.serviceKey}</code></div>
                      </div>
                    </div>
                  </td>
                  <td style={{ minWidth: 210 }}>
                    <div className="pk-field">
                      <input
                        disabled={!canEditCatalog}
                        value={ov.customDisplayName || ''}
                        placeholder={svc.displayName}
                        onChange={(e) => onUpdateServiceOverride(svc.serviceKey, { customDisplayName: e.target.value })}
                      />
                    </div>
                  </td>
                  <td>
                    <span className="pk-badge pk-badge-slate">{svc.category}</span>
                    <div style={{ fontSize: 11, color: 'var(--pk-muted)', marginTop: 2 }}>
                      {svc.modules.length} módulos · {(svc.features || []).length} funciones
                    </div>
                  </td>
                  <td>
                    <AdminSwitch
                      checked={ov.visibleInStore}
                      disabled={!canEditCatalog}
                      tone="emerald"
                      onChange={(next) => onUpdateServiceOverride(svc.serviceKey, { visibleInStore: next })}
                      label={ov.visibleInStore ? 'Visible' : 'Oculto'}
                    />
                  </td>
                  <td>
                    <AdminSwitch
                      checked={ov.publiclySellable}
                      disabled={!canEditCatalog}
                      onChange={(next) => onUpdateServiceOverride(svc.serviceKey, { publiclySellable: next })}
                      label={ov.publiclySellable ? 'Habilitada' : 'Solo SuperAdmin'}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>

    <div className="pk-card">
      <div className="pk-card-head">
        <div className="pk-card-title">Paquetes Comerciales por Giro de Negocio ({presets.length})</div>
      </div>
      <div className="pk-table-wrap">
        <table className="pk-table">
          <thead>
            <tr>
              <th>Paquete Empresarial</th>
              <th className="pk-num">Tarifa Base Oficial</th>
              <th>Tarifa Personalizada (COP)</th>
              <th>Visible en Registro</th>
            </tr>
          </thead>
          <tbody>
            {presets.map((pr) => {
              const ov = overrides.presets[pr.key] || { presetKey: pr.key, visibleInStore: true, customMonthlyCop: 0 };
              return (
                <tr key={pr.key}>
                  <td>
                    <strong>{pr.name}</strong> <span className="pk-badge pk-badge-blue">{pr.badge}</span>
                    <div style={{ fontSize: 11.5, color: 'var(--pk-muted)', marginTop: 2 }}>{pr.description}</div>
                  </td>
                  <td className="pk-num">{formatCop(pr.baseMonthlyCop)}</td>
                  <td style={{ maxWidth: 190 }}>
                    <div className="pk-field">
                      <input
                        type="number"
                        disabled={!canEditCatalog}
                        value={ov.customMonthlyCop || ''}
                        placeholder={String(pr.baseMonthlyCop)}
                        onChange={(e) => onUpdatePresetOverride(pr.key, { customMonthlyCop: Number(e.target.value) || 0 })}
                      />
                    </div>
                  </td>
                  <td>
                    <AdminSwitch
                      checked={ov.visibleInStore}
                      disabled={!canEditCatalog}
                      tone="emerald"
                      onChange={(next) => onUpdatePresetOverride(pr.key, { visibleInStore: next })}
                      label={ov.visibleInStore ? 'Publicado' : 'Oculto'}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  </div>
);
