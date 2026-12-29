import React, { useMemo, useState } from 'react';
import { RoleTemplateSpec, ServiceManifest, TenantSummary, TenantUserRecord } from '@platform/ui-sdk';
import { generateSecurePassword } from '../../../domain/authModels';
import { resolveTemplatePermissionsForCompany } from '../../../domain/companyModels';
import { useShellServices } from '../../context/ShellServicesContext';
import { TenantUserModals } from './TenantUserModals';

interface TenantUsersSectionProps {
  readonly selected: TenantSummary;
  readonly catalog: readonly ServiceManifest[];
  readonly roleTemplates: readonly RoleTemplateSpec[];
  readonly tenantUsers: readonly TenantUserRecord[];
  readonly busy: boolean;
  readonly run: (fn: () => Promise<void>) => Promise<void>;
  readonly hasPlatformPermission: (perm: string) => boolean;
  readonly onReloadDetails: () => Promise<void>;
  readonly toast: (msg: string) => void;
}

export const TenantUsersSection: React.FC<TenantUsersSectionProps> = ({
  selected,
  catalog,
  roleTemplates,
  tenantUsers,
  busy,
  run,
  hasPlatformPermission,
  onReloadDetails,
  toast,
}) => {
  const { adminRepo } = useShellServices();
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<TenantUserRecord | null>(null);
  const [userFullName, setUserFullName] = useState('');
  const [userUsername, setUserUsername] = useState('');
  const [userPassword, setUserPassword] = useState('');
  const [userRole, setUserRole] = useState('cajero');
  const [userIsAdmin, setUserIsAdmin] = useState(false);
  const [userServices, setUserServices] = useState<string[]>([]);
  const [userModules, setUserModules] = useState<string[]>([]);
  const [resetPassTarget, setResetPassTarget] = useState<TenantUserRecord | null>(null);
  const [resetPassValue, setResetPassValue] = useState('');
  const [deleteUserTarget, setDeleteUserTarget] = useState<TenantUserRecord | null>(null);

  const activeCompanyCatalog = useMemo(
    () => catalog.filter((s) => selected.activeServices.includes(s.serviceKey) && s.serviceKey !== 'ms-impresiones'),
    [catalog, selected]
  );

  const applyUserTemplate = (roleKey: string) => {
    setUserRole(roleKey);
    const resolved = resolveTemplatePermissionsForCompany(roleKey, roleTemplates, selected, activeCompanyCatalog);
    setUserIsAdmin(resolved.isAdmin);
    setUserServices(resolved.services);
    setUserModules(resolved.modules);
  };

  const openCreateClientUser = () => {
    setEditingUser(null);
    setUserFullName('');
    setUserUsername('');
    setUserPassword(generateSecurePassword());
    applyUserTemplate('cajero');
    setUserModalOpen(true);
  };

  const openEditClientUser = (u: TenantUserRecord) => {
    setEditingUser(u);
    setUserFullName(u.fullName);
    setUserUsername(u.username);
    setUserPassword('');
    setUserRole(u.internalRole);
    setUserIsAdmin(u.isCompanyAdmin);
    setUserServices(u.isCompanyAdmin || u.allowedServices.includes('*') ? [...selected.activeServices] : [...u.allowedServices]);
    setUserModules(u.isCompanyAdmin || u.allowedModules.includes('*') ? [...selected.activeModules] : [...u.allowedModules]);
    setUserModalOpen(true);
  };

  const handleSaveClientUser = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      if (editingUser) {
        await adminRepo.updateTenantUser(selected.tenantId, editingUser.userId, {
          fullName: userFullName,
          email: userUsername,
          password: userPassword,
          internalRole: userRole,
          isCompanyAdmin: userIsAdmin,
          allowedServices: userIsAdmin ? ['*'] : userServices,
          allowedModules: userIsAdmin ? ['*'] : userModules,
          status: editingUser.status,
        });
        toast(`Usuario ${userFullName} actualizado`);
      } else {
        await adminRepo.createTenantUser(selected.tenantId, {
          fullName: userFullName,
          username: userUsername,
          email: userUsername,
          password: userPassword,
          internalRole: userRole,
          isCompanyAdmin: userIsAdmin,
          allowedServices: userIsAdmin ? ['*'] : userServices,
          allowedModules: userIsAdmin ? ['*'] : userModules,
        });
        toast(`Usuario ${userUsername} creado en ${selected.companyName}`);
      }
      setUserModalOpen(false);
      await onReloadDetails();
    });
  };

  return (
    <div className="pk-stack">
      <div className="pk-row-between">
        <div style={{ fontSize: 13, color: 'var(--pk-muted)' }}>
          Usuarios activos: <strong>{tenantUsers.filter((u) => u.status !== 'SUSPENDED').length}</strong> de{' '}
          <strong>{selected.maxUsersAllowed || 15}</strong> permitidos en el plan.
        </div>
        {hasPlatformPermission('usuarios_cliente.crear') && (
          <button type="button" className="pk-btn pk-btn-primary" onClick={openCreateClientUser}>
            + Crear Usuario en esta Empresa
          </button>
        )}
      </div>

      <div className="pk-table-wrap">
        <table className="pk-table">
          <thead>
            <tr>
              <th>Empleado</th>
              <th>Rol Operativo</th>
              <th>Áreas Asignadas</th>
              <th>Estado</th>
              <th>Acciones Administrativas</th>
            </tr>
          </thead>
          <tbody>
            {tenantUsers.map((u) => (
              <tr key={u.userId}>
                <td>
                  <strong>{u.fullName}</strong>
                  <div style={{ fontSize: 11.5, color: 'var(--pk-muted)' }}>{u.username}</div>
                </td>
                <td>
                  <span className={`pk-badge ${u.isCompanyAdmin ? 'pk-badge-blue' : 'pk-badge-slate'}`}>{u.internalRole}</span>
                </td>
                <td>
                  {u.isCompanyAdmin || u.allowedServices.includes('*')
                    ? 'Todas las contratadas'
                    : `${u.allowedServices.length} servicios · ${u.allowedModules.length} módulos`}
                </td>
                <td>
                  <span className={`pk-badge ${u.status === 'SUSPENDED' ? 'pk-badge-rose' : 'pk-badge-emerald'}`}>
                    {u.status === 'SUSPENDED' ? 'Suspendido' : 'Activo'}
                  </span>
                </td>
                <td>
                  <div className="pk-row-actions">
                    {hasPlatformPermission('usuarios_cliente.editar') && (
                      <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={() => openEditClientUser(u)}>
                        Editar / Módulos
                      </button>
                    )}
                    {hasPlatformPermission('usuarios_cliente.reset_password') && (
                      <button
                        type="button"
                        className="pk-btn pk-btn-outline pk-btn-sm"
                        onClick={() => {
                          setResetPassTarget(u);
                          setResetPassValue(generateSecurePassword());
                        }}
                      >
                        Cambiar Clave
                      </button>
                    )}
                    {hasPlatformPermission('usuarios_cliente.revocar_sesiones') && (
                      <button
                        type="button"
                        className="pk-btn pk-btn-outline pk-btn-sm"
                        onClick={() =>
                          void adminRepo.revokeTenantUserSessions(selected.tenantId, u.userId).then(() => toast(`Sesiones cerradas para ${u.username}`))
                        }
                      >
                        Cerrar Sesiones
                      </button>
                    )}
                    {hasPlatformPermission('usuarios_cliente.editar') && u.userId !== `usr_${selected.tenantId}` && (
                      <>
                        <button
                          type="button"
                          className="pk-btn pk-btn-outline pk-btn-sm"
                          onClick={() =>
                            void run(async () => {
                              const next = u.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
                              await adminRepo.updateTenantUser(selected.tenantId, u.userId, {
                                fullName: u.fullName,
                                email: u.email,
                                internalRole: u.internalRole,
                                status: next,
                              });
                              await onReloadDetails();
                              toast(next === 'SUSPENDED' ? 'Usuario suspendido' : 'Usuario reactivado');
                            })
                          }
                        >
                          {u.status === 'SUSPENDED' ? 'Reactivar' : 'Suspender'}
                        </button>
                        <button type="button" className="pk-btn pk-btn-danger pk-btn-sm" onClick={() => setDeleteUserTarget(u)}>
                          Eliminar
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <TenantUserModals
        selected={selected}
        activeCompanyCatalog={activeCompanyCatalog}
        roleTemplates={roleTemplates}
        busy={busy}
        userModalOpen={userModalOpen}
        editingUser={editingUser}
        userFullName={userFullName}
        userUsername={userUsername}
        userPassword={userPassword}
        userRole={userRole}
        userIsAdmin={userIsAdmin}
        userServices={userServices}
        userModules={userModules}
        resetPassTarget={resetPassTarget}
        resetPassValue={resetPassValue}
        deleteUserTarget={deleteUserTarget}
        onChangeFullName={setUserFullName}
        onChangeUsername={setUserUsername}
        onChangePassword={setUserPassword}
        onSelectRole={applyUserTemplate}
        onChangeIsAdmin={setUserIsAdmin}
        onToggleService={(serviceKey, enabledMods, checked) => {
          if (checked) {
            setUserServices((prev) => Array.from(new Set([...prev, serviceKey])));
            setUserModules((prev) => Array.from(new Set([...prev, ...enabledMods])));
          } else {
            setUserServices((prev) => prev.filter((k) => k !== serviceKey));
            setUserModules((prev) => prev.filter((mk) => !enabledMods.includes(mk)));
          }
        }}
        onToggleModule={(moduleKey, checked) =>
          setUserModules((prev) => (checked ? [...prev, moduleKey] : prev.filter((k) => k !== moduleKey)))
        }
        onSaveUser={handleSaveClientUser}
        onCloseUserModal={() => setUserModalOpen(false)}
        onChangeResetPassValue={setResetPassValue}
        onCloseResetPass={() => setResetPassTarget(null)}
        onConfirmResetPass={() => {
          if (!resetPassTarget) return;
          void run(async () => {
            await adminRepo.resetTenantUserPassword(selected.tenantId, resetPassTarget.userId, resetPassValue.trim());
            setResetPassTarget(null);
            toast('Contraseña actualizada y sesiones anteriores revocadas');
          });
        }}
        onCloseDeleteUser={() => setDeleteUserTarget(null)}
        onConfirmDeleteUser={() => {
          if (!deleteUserTarget) return;
          void run(async () => {
            await adminRepo.deleteTenantUser(selected.tenantId, deleteUserTarget.userId);
            setDeleteUserTarget(null);
            await onReloadDetails();
            toast('Usuario eliminado de la empresa');
          });
        }}
      />
    </div>
  );
};
