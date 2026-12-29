import React from 'react';
import { formatCop } from '@platform/ui-sdk';
import { generateSecurePassword } from '../../../domain/authModels';
import { PkIcon } from '../../components/ServiceIcons';
import { TenantCreateModal } from './TenantCreateModal';
import { TenantExportsSection, TenantSupportSection } from './TenantExportsSection';
import { TenantOverviewAndBillingSection } from './TenantOverviewAndBillingSection';
import { TenantSubscriptionsSection } from './TenantSubscriptionsSection';
import { TenantUsersSection } from './TenantUsersSection';
import { useAdminTenants360 } from './useAdminTenants360';

interface Props {
  focusTenantId?: string;
  createModalRequested?: boolean;
  onConsumeCreateModal?: () => void;
  onStartSupport: (tenantId: string, mode: 'readonly' | 'readwrite', reason: string, durationMinutes: number) => Promise<void>;
}

export const AdminTenants360Tab: React.FC<Props> = ({
  focusTenantId,
  createModalRequested,
  onConsumeCreateModal,
  onStartSupport,
}) => {
  const s = useAdminTenants360({ focusTenantId, createModalRequested, onConsumeCreateModal });

  return (
    <div className="pk-split-layout">
      <div className="pk-card">
        <div className="pk-card-head">
          <div className="pk-card-title">Empresas ({s.filteredTenants.length})</div>
          {s.hasPlatformPermission('empresas.crear') && (
            <button
              type="button"
              className="pk-btn pk-btn-emerald pk-btn-sm"
              onClick={() => {
                s.setCreateForm((prev) => ({ ...prev, password: generateSecurePassword() }));
                s.setShowCreateModal(true);
              }}
            >
              + Aprovisionar
            </button>
          )}
        </div>
        <div className="pk-card-body" style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="pk-field">
            <input placeholder="Buscar razón social, NIT o correo..." value={s.search} onChange={(e) => s.setSearch(e.target.value)} />
          </div>
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {(
              [
                ['ALL', 'Todas'],
                ['ACTIVE', 'Activas'],
                ['SUSPENDED', 'Suspendidas'],
                ['MAINT', 'Mantenimiento'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={`pk-tab-pill ${s.statusFilter === key ? 'active' : ''}`}
                style={{ padding: '4px 9px', fontSize: 11 }}
                onClick={() => s.setStatusFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <div style={{ maxHeight: 'calc(100vh - 285px)', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 7 }}>
            {s.filteredTenants.map((t) => (
              <button
                key={t.tenantId}
                type="button"
                className={`pk-entity-item ${s.selectedId === t.tenantId ? 'active' : ''}`}
                onClick={() => s.setSelectedId(t.tenantId)}
              >
                <div className="pk-row-between" style={{ gap: 6 }}>
                  <strong style={{ fontSize: 13, color: 'var(--pk-navy)' }}>{t.companyName}</strong>
                  <span className={`pk-badge ${t.status === 'SUSPENDED' ? 'pk-badge-rose' : 'pk-badge-emerald'}`}>
                    {t.status === 'SUSPENDED' ? 'Suspendida' : 'Activa'}
                  </span>
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--pk-muted)', marginTop: 4 }}>
                  NIT {t.nit} · {t.activeServices.length} áreas · {t.maxUsersAllowed || 15} cupos
                </div>
                {(t.maintenanceMode || t.isDemo) && (
                  <div style={{ display: 'flex', gap: 6, marginTop: 5 }}>
                    {t.isDemo && <span className="pk-badge pk-badge-blue">DEMO</span>}
                    {t.maintenanceMode && <span className="pk-badge pk-badge-amber">MANTENIMIENTO</span>}
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {s.selected ? (
        <div className="pk-card">
          <div className="pk-ws-header" style={{ paddingTop: 16 }}>
            <div className="pk-ws-title-row">
              <div>
                <h2 className="pk-ws-title" style={{ fontSize: 18 }}>
                  <PkIcon name="building" size={20} />
                  <span>{s.selected.companyName}</span>
                  <span className={`pk-badge ${s.selected.status === 'SUSPENDED' ? 'pk-badge-rose' : 'pk-badge-emerald'}`}>
                    {s.selected.status === 'SUSPENDED' ? 'SUSPENDIDA' : 'ACTIVA'}
                  </span>
                </h2>
                <div style={{ fontSize: 12, color: 'var(--pk-muted)', marginTop: 4 }}>
                  NIT <strong>{s.selected.nit}</strong> · ID <code>{s.selected.tenantId}</code> · Base <code>{s.selected.dbName}</code> · Mensualidad:{' '}
                  <strong style={{ color: 'var(--pk-primary)' }}>
                    {formatCop(s.selected.customMonthlyCop || s.selected.monthlyCop || 0)} COP
                  </strong>
                </div>
              </div>
              <div className="pk-row-actions">
                {s.hasPlatformPermission('datos_negocio.ver') && s.selected.status !== 'SUSPENDED' && (
                  <button type="button" className="pk-btn pk-btn-primary pk-btn-sm" onClick={() => s.setDetailTab('support')}>
                    Abrir Soporte Cliente
                  </button>
                )}
                {s.hasPlatformPermission('empresas.suspender') && (
                  <button
                    type="button"
                    className={`pk-btn pk-btn-sm ${s.selected.status === 'SUSPENDED' ? 'pk-btn-emerald' : 'pk-btn-danger'}`}
                    disabled={s.busy}
                    onClick={s.handleToggleTenantStatus}
                  >
                    {s.selected.status === 'SUSPENDED' ? 'Reactivar Empresa' : 'Suspender Empresa'}
                  </button>
                )}
              </div>
            </div>

            <div className="pk-folder-tabs">
              <button type="button" className={`pk-folder-tab ${s.detailTab === 'general' ? 'active' : ''}`} onClick={() => s.setDetailTab('general')}>
                Ficha, Cartera y Cuotas
              </button>
              <button type="button" className={`pk-folder-tab ${s.detailTab === 'licenses' ? 'active' : ''}`} onClick={() => s.setDetailTab('licenses')}>
                Licenciamiento 4 Niveles ({s.licensing.services.length})
              </button>
              <button type="button" className={`pk-folder-tab ${s.detailTab === 'users' ? 'active' : ''}`} onClick={() => s.setDetailTab('users')}>
                Usuarios del Cliente ({s.tenantUsers.length})
              </button>
              <button type="button" className={`pk-folder-tab ${s.detailTab === 'support' ? 'active' : ''}`} onClick={() => s.setDetailTab('support')}>
                Soporte e Impersonación
              </button>
              <button type="button" className={`pk-folder-tab ${s.detailTab === 'exports' ? 'active' : ''}`} onClick={() => s.setDetailTab('exports')}>
                Exportación CSV ({s.exportJobs.length})
              </button>
            </div>
          </div>

          <div className="pk-card-body">
            {s.detailTab === 'general' && (
              <TenantOverviewAndBillingSection
                selected={s.selected}
                busy={s.busy}
                quotaMaxUsers={s.quotaMaxUsers}
                quotaCustomCop={s.quotaCustomCop}
                paymentStatus={s.paymentStatus}
                maintMode={s.maintMode}
                maintMsg={s.maintMsg}
                meta={s.meta}
                canEditQuotas={s.hasPlatformPermission('empresas.editar_cuotas')}
                canManageMaintenance={s.hasPlatformPermission('empresas.mantenimiento')}
                canRevokeSessions={s.hasPlatformPermission('usuarios_cliente.revocar_sesiones')}
                onChangeQuotaMaxUsers={s.setQuotaMaxUsers}
                onChangeQuotaCustomCop={s.setQuotaCustomCop}
                onChangePaymentStatus={s.setPaymentStatus}
                onChangeMaintMode={s.setMaintMode}
                onChangeMaintMsg={s.setMaintMsg}
                onChangeMeta={s.setMeta}
                onSaveQuotasAndBilling={s.handleSaveQuotasAndBilling}
                onRevokeAllSessions={s.handleRevokeAllSessions}
                onSaveMaintenance={s.handleSaveMaintenance}
                onSaveMetadata={s.handleSaveMetadata}
              />
            )}

            {s.detailTab === 'licenses' && (
              <TenantSubscriptionsSection
                catalog={s.catalog}
                licensing={s.licensing}
                canEdit={s.hasPlatformPermission('empresas.editar_suscripcion')}
                busy={s.busy}
                onMarkFullSuite={s.markFullSuite}
                onSave={s.handleSaveSubscriptions}
                onToggleService={s.toggleService}
                onToggleModule={s.toggleModule}
                onToggleSubmodule={s.toggleSubmodule}
                onToggleFeature={s.toggleFeature}
              />
            )}

            {s.detailTab === 'users' && (
              <TenantUsersSection
                selected={s.selected}
                catalog={s.catalog}
                roleTemplates={s.roleTemplates}
                tenantUsers={s.tenantUsers}
                busy={s.busy}
                run={s.run}
                hasPlatformPermission={s.hasPlatformPermission}
                onReloadDetails={() => s.loadTenantDetails(s.selected!)}
                toast={s.toast}
              />
            )}

            {s.detailTab === 'support' && (
              <TenantSupportSection
                selected={s.selected}
                requireDataReason={s.requireDataReason}
                canViewData={s.hasPlatformPermission('datos_negocio.ver')}
                canWriteImpersonate={s.hasPlatformPermission('soporte.impersonar_escritura')}
                onStartSupport={onStartSupport}
              />
            )}

            {s.detailTab === 'exports' && (
              <TenantExportsSection
                selected={s.selected}
                exportJobs={s.exportJobs}
                requireDataReason={s.requireDataReason}
                canExportCsv={s.hasPlatformPermission('datos_negocio.exportar_csv')}
                busy={s.busy}
                run={s.run}
                onReloadDetails={() => s.loadTenantDetails(s.selected!)}
                toast={s.toast}
              />
            )}
          </div>
        </div>
      ) : (
        <div className="pk-card">
          <div className="pk-card-body" style={{ color: 'var(--pk-muted)' }}>Selecciona una empresa del listado izquierdo.</div>
        </div>
      )}

      <TenantCreateModal
        open={s.showCreateModal}
        busy={s.busy}
        form={s.createForm}
        onChangeForm={s.setCreateForm}
        onSubmit={s.handleCreateTenant}
        onClose={() => s.setShowCreateModal(false)}
      />
    </div>
  );
};
