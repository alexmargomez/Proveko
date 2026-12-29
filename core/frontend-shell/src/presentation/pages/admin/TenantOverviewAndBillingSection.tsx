import React from 'react';
import { PkSimpleSelect, TenantSummary } from '@platform/ui-sdk';
import type { TenantMeta } from '../../../domain/adminModels';
import { AdminSwitch } from './AdminSwitch';

interface TenantOverviewAndBillingSectionProps {
  readonly selected: TenantSummary;
  readonly busy: boolean;
  readonly quotaMaxUsers: number;
  readonly quotaCustomCop: number;
  readonly paymentStatus: string;
  readonly maintMode: boolean;
  readonly maintMsg: string;
  readonly meta: TenantMeta;
  readonly canEditQuotas: boolean;
  readonly canManageMaintenance: boolean;
  readonly canRevokeSessions: boolean;
  readonly onChangeQuotaMaxUsers: (val: number) => void;
  readonly onChangeQuotaCustomCop: (val: number) => void;
  readonly onChangePaymentStatus: (val: string) => void;
  readonly onChangeMaintMode: (val: boolean) => void;
  readonly onChangeMaintMsg: (val: string) => void;
  readonly onChangeMeta: (next: TenantMeta) => void;
  readonly onSaveQuotasAndBilling: () => void;
  readonly onRevokeAllSessions: () => void;
  readonly onSaveMaintenance: () => void;
  readonly onSaveMetadata: () => void;
}

export const TenantOverviewAndBillingSection: React.FC<TenantOverviewAndBillingSectionProps> = ({
  selected,
  busy,
  quotaMaxUsers,
  quotaCustomCop,
  paymentStatus,
  maintMode,
  maintMsg,
  meta,
  canEditQuotas,
  canManageMaintenance,
  canRevokeSessions,
  onChangeQuotaMaxUsers,
  onChangeQuotaCustomCop,
  onChangePaymentStatus,
  onChangeMaintMode,
  onChangeMaintMsg,
  onChangeMeta,
  onSaveQuotasAndBilling,
  onRevokeAllSessions,
  onSaveMaintenance,
  onSaveMetadata,
}) => (
  <div className="pk-stack">
    <div className="pk-grid-2">
      <div className="pk-card" style={{ boxShadow: 'none' }}>
        <div className="pk-card-head">
          <div className="pk-card-title">Cupos de Usuarios y Facturación Mensual</div>
        </div>
        <div className="pk-card-body pk-stack">
          <div className="pk-form-grid cols-2">
            <div className="pk-field">
              <label>
                <span>Cupo Máximo de Usuarios</span>
                <span style={{ display: 'inline-flex', gap: 4 }}>
                  <button
                    type="button"
                    className="pk-btn pk-btn-outline pk-btn-sm"
                    style={{ padding: '1px 6px' }}
                    onClick={() => onChangeQuotaMaxUsers(Math.max(1, quotaMaxUsers - 5))}
                  >
                    -5
                  </button>
                  <button
                    type="button"
                    className="pk-btn pk-btn-outline pk-btn-sm"
                    style={{ padding: '1px 6px' }}
                    onClick={() => onChangeQuotaMaxUsers(quotaMaxUsers + 5)}
                  >
                    +5
                  </button>
                </span>
              </label>
              <input
                type="number"
                min={1}
                max={5000}
                value={quotaMaxUsers}
                onChange={(e) => onChangeQuotaMaxUsers(Number(e.target.value) || 1)}
              />
            </div>
            <div className="pk-field">
              <label>Tarifa Personalizada COP (0 = Automática)</label>
              <input
                type="number"
                min={0}
                value={quotaCustomCop}
                onChange={(e) => onChangeQuotaCustomCop(Number(e.target.value) || 0)}
              />
            </div>
            <div className="pk-col-span-full">
              <PkSimpleSelect
                label="Estado de Cartera / Pago"
                searchable={false}
                value={paymentStatus}
                onChange={onChangePaymentStatus}
                options={[
                  { value: 'ACTIVA_VERIFICADA', label: 'Activa Verificada' },
                  { value: 'PENDIENTE_PAGO', label: 'Pendiente de Pago' },
                  { value: 'CORTESIA', label: 'Cortesía / Convenio' },
                  { value: 'EN_MORA', label: 'En Mora' },
                ]}
              />
            </div>
          </div>
          {canEditQuotas && (
            <div className="pk-form-actions">
              <button type="button" className="pk-btn pk-btn-primary" disabled={busy} onClick={onSaveQuotasAndBilling}>
                Guardar Cupos y Cartera
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="pk-card" style={{ boxShadow: 'none' }}>
        <div className="pk-card-head">
          <div className="pk-card-title">Ventana de Mantenimiento y Seguridad de Sesiones</div>
        </div>
        <div className="pk-card-body pk-stack">
          <AdminSwitch
            checked={maintMode}
            tone="amber"
            disabled={!canManageMaintenance}
            onChange={onChangeMaintMode}
            label="Modo Mantenimiento Individual (bloquea clientes, permite soporte)"
          />
          <div className="pk-field">
            <label>Mensaje mostrado a los usuarios de la empresa</label>
            <input
              value={maintMsg}
              onChange={(e) => onChangeMaintMsg(e.target.value)}
              placeholder="Estamos aplicando una actualización técnica programada..."
            />
          </div>
          <div className="pk-form-actions" style={{ justifyContent: 'space-between' }}>
            {canRevokeSessions && (
              <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" disabled={busy} onClick={onRevokeAllSessions}>
                Cerrar Todas las Sesiones Activas (v{selected.sessionVersion || 1})
              </button>
            )}
            {canManageMaintenance && (
              <button type="button" className="pk-btn pk-btn-amber" disabled={busy} onClick={onSaveMaintenance}>
                Guardar Mantenimiento
              </button>
            )}
          </div>
        </div>
      </div>
    </div>

    <div className="pk-card" style={{ boxShadow: 'none' }}>
      <div className="pk-card-head">
        <div className="pk-card-title">Ficha Interna de Cuenta y Atención Comercial</div>
      </div>
      <div className="pk-card-body">
        <div className="pk-form-grid cols-2">
          <PkSimpleSelect
            label="Nivel de Soporte SLA"
            searchable={false}
            value={meta.supportTier}
            onChange={(nextTier) => onChangeMeta({ ...meta, supportTier: nextTier })}
            options={[
              { value: 'STANDARD', label: 'Estándar' },
              { value: 'PRIORITY', label: 'Prioritario' },
              { value: 'ENTERPRISE', label: 'Corporativo Dedicado 24/7' },
            ]}
          />
          <div className="pk-field">
            <label>Ejecutivo Comercial / Líder Asignado</label>
            <input
              value={meta.accountManager}
              onChange={(e) => onChangeMeta({ ...meta, accountManager: e.target.value })}
              placeholder="Ej. Dirección Comercial"
            />
          </div>
          <div className="pk-field pk-col-span-full">
            <label>Notas Internas de Facturación y Acuerdos</label>
            <input
              value={meta.billingNotes}
              onChange={(e) => onChangeMeta({ ...meta, billingNotes: e.target.value })}
              placeholder="Contrato anual, descuentos aprobados, observaciones..."
            />
          </div>
          {canEditQuotas && (
            <div className="pk-form-actions">
              <button type="button" className="pk-btn pk-btn-outline" disabled={busy} onClick={onSaveMetadata}>
                Guardar Ficha Interna
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  </div>
);
