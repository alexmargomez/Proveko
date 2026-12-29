import React from 'react';
import { PkConfirmModal, PkKpiRow, PkModal, PkViewSwitcher } from '@platform/ui-sdk';
import { PkIcon } from '../../components/ServiceIcons';
import { CompanyUserFormFields } from './CompanyUserFormFields';
import { useCompanyUsers } from './useCompanyUsers';

export const CompanyUsersPanel: React.FC = () => {
  const s = useCompanyUsers();
  const roleName = (rk: string) => s.templates.find((t) => t.roleKey === rk)?.displayName || rk;
  const serviceName = (sk: string) => s.catalog.find((item) => item.serviceKey === sk)?.displayName || sk;

  const formProps = {
    busy: s.busy,
    demoReadOnly: s.demoReadOnly,
    quotaReached: s.quotaReached,
    maxUsers: s.maxUsers,
    activeCompany: s.activeCompany,
    companyServices: s.companyServices,
    templates: s.templates,
    fullName: s.fullName,
    usernameInput: s.usernameInput,
    passwordInput: s.passwordInput,
    showPass: s.showPass,
    selectedRole: s.selectedRole,
    isAdminCheck: s.isAdminCheck,
    allowedServices: s.allowedServices,
    allowedModules: s.allowedModules,
    onChangeFullName: s.setFullName,
    onChangeUsername: s.setUsernameInput,
    onChangePassword: s.setPasswordInput,
    onToggleShowPass: () => s.setShowPass((v) => !v),
    onShowPass: () => s.setShowPass(true),
    onSelectRole: (rk: string) => s.applyTemplatePermissions(rk),
    onChangeAdminCheck: s.handleAdminCheckChange,
    onToggleService: s.toggleServiceForUser,
    onToggleModule: s.toggleModuleForUser,
    onSubmit: s.handleSaveUser,
  };

  return (
    <div>
      <div className="pk-ws-header">
        <div className="pk-ws-title-row" style={{ paddingBottom: 12 }}>
          <div>
            <h1 className="pk-ws-title">
              <PkIcon name="users" size={22} />
              <span>Usuarios, Roles y Servicios por Empleado</span>
            </h1>
            <div style={{ fontSize: 12.5, color: 'var(--pk-muted)', marginTop: 4 }}>
              Crea las cuentas de tus cajeros, meseros, bodegueros, técnicos o contadores y elige exactamente qué áreas y secciones puede operar cada uno.
            </div>
          </div>
        </div>
      </div>

      <div className="pk-stage pk-stack">
        {s.demoReadOnly && (
          <div
            style={{
              background: '#eff6ff',
              border: '1px solid #bfdbfe',
              borderRadius: 10,
              padding: '10px 14px',
              fontSize: 12.5,
              color: '#1e3a8a',
            }}
          >
            <strong>Modo Demostración:</strong> Para probar cómo se comporta cada puesto de trabajo usa el selector de roles en la barra superior. Al registrar tu empresa podrás crear y personalizar los usuarios reales de tu equipo aquí.
          </div>
        )}

        <PkKpiRow
          items={[
            { label: 'Usuarios Activos / Cupo', value: `${s.activeUsersCount} / ${s.maxUsers}` },
            { label: 'Total Registrados', value: String(s.users.length), color: 'var(--pk-emerald)' },
            { label: 'Administradores de Empresa', value: String(s.users.filter((u) => u.isCompanyAdmin).length) },
            { label: 'Áreas Contratadas por la Empresa', value: String(s.companyServices.length) },
          ]}
        />

        <PkViewSwitcher
          title={`Directorio de Usuarios Internos${s.activeCompany?.companyName ? ` — ${s.activeCompany.companyName}` : ''}`}
          subtitle="Consulta el personal activo o crea una nueva cuenta operativa con servicios asignados."
          mode={s.viewMode}
          onModeChange={(nextMode) => (nextMode === 'create' ? s.openCreateView() : s.setViewMode('list'))}
          listLabel="Usuarios Activos"
          createLabel="+ Crear Nuevo Usuario"
          count={s.users.length}
        />

        {s.viewMode === 'list' ? (
          <div className="pk-card">
            <div className="pk-card-head">
              <div className="pk-card-title">Usuarios Activos de la Empresa ({s.users.length})</div>
            </div>
            <div className="pk-card-body" style={{ padding: 0 }}>
              <div className="pk-table-wrap">
                <table className="pk-table">
                  <thead>
                    <tr>
                      <th>Trabajador</th>
                      <th>Usuario de Acceso</th>
                      <th>Cargo / Rol Base</th>
                      <th>Servicios Asignados</th>
                      <th>Estado</th>
                      <th style={{ textAlign: 'right' }}>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {s.users.map((u) => {
                      const isRoot =
                        u.username.toLowerCase() === s.activeCompany?.adminUsername?.toLowerCase() ||
                        u.userId === `usr_${s.activeCompany?.tenantId}`;
                      const allAccess = u.isCompanyAdmin || u.allowedServices.includes('*');
                      return (
                        <tr key={u.userId}>
                          <td style={{ fontWeight: 700 }}>{u.fullName}</td>
                          <td>{u.username}</td>
                          <td>
                            <span className={`pk-badge ${u.isCompanyAdmin ? 'pk-badge-blue' : 'pk-badge-slate'}`}>
                              {roleName(u.internalRole)}
                            </span>
                          </td>
                          <td>
                            {allAccess ? (
                              <span className="pk-badge pk-badge-emerald">
                                Acceso Total a la Suscripción ({s.companyServices.length} áreas)
                              </span>
                            ) : (
                              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                                {u.allowedServices.map((sk) => (
                                  <span key={sk} className="pk-badge pk-badge-blue">
                                    {serviceName(sk)}
                                  </span>
                                ))}
                              </div>
                            )}
                          </td>
                          <td>
                            <span className={`pk-badge ${u.status === 'SUSPENDED' ? 'pk-badge-rose' : 'pk-badge-emerald'}`}>
                              {u.status === 'SUSPENDED' ? 'Suspendido' : 'Activo'}
                            </span>
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            <div className="pk-row-actions" style={{ justifyContent: 'flex-end' }}>
                              <button
                                type="button"
                                className="pk-btn pk-btn-outline pk-btn-sm"
                                disabled={s.demoReadOnly}
                                onClick={() => s.openEditModal(u)}
                              >
                                Permisos / Clave
                              </button>
                              {!isRoot && (
                                <>
                                  <button
                                    type="button"
                                    className="pk-btn pk-btn-outline pk-btn-sm"
                                    disabled={s.busy || s.demoReadOnly}
                                    onClick={() => s.handleToggleUserStatus(u)}
                                  >
                                    {u.status === 'SUSPENDED' ? 'Reactivar' : 'Suspender'}
                                  </button>
                                  <button
                                    type="button"
                                    className="pk-btn pk-btn-danger pk-btn-sm"
                                    disabled={s.busy || s.demoReadOnly}
                                    onClick={() => s.setPendingDeleteUser(u)}
                                  >
                                    Eliminar
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : (
          <div className="pk-card">
            <div className="pk-card-head">
              <div>
                <div className="pk-card-title">Crear Usuario Operativo y Asignar Servicios</div>
                <div style={{ fontSize: 12, color: 'var(--pk-muted)', marginTop: 2 }}>
                  Define las credenciales de acceso y habilita únicamente las áreas que operará este trabajador.
                </div>
              </div>
            </div>
            <div className="pk-card-body">
              <CompanyUserFormFields {...formProps} isEdit={false} onCancel={() => s.setViewMode('list')} />
            </div>
          </div>
        )}
      </div>

      <PkModal
        open={s.modalOpen && Boolean(s.editingUser)}
        title={s.editingUser ? `Configurar Servicios y Acceso — ${s.editingUser.fullName}` : 'Editar Permisos del Usuario'}
        onClose={() => {
          s.setModalOpen(false);
          s.setEditingUser(null);
        }}
        maxWidth={860}
      >
        <CompanyUserFormFields
          {...formProps}
          isEdit={true}
          onCancel={() => {
            s.setModalOpen(false);
            s.setEditingUser(null);
          }}
        />
      </PkModal>

      <PkConfirmModal
        open={Boolean(s.pendingDeleteUser)}
        title="Confirmar Eliminación de Usuario"
        message={
          s.pendingDeleteUser
            ? `¿Estás seguro de eliminar permanentemente la cuenta de acceso de "${s.pendingDeleteUser.fullName}" (${s.pendingDeleteUser.username})? Su sesión activa será revocada de inmediato.`
            : ''
        }
        confirmLabel="Eliminar Usuario"
        busy={s.busy}
        onCancel={() => s.setPendingDeleteUser(null)}
        onConfirm={s.confirmDeleteUser}
      />
    </div>
  );
};
