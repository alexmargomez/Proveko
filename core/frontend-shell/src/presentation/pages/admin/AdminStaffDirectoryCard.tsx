import React from 'react';
import type { PlatformRoleItem, PlatformStaffUser } from '../../../domain/adminModels';

interface AdminStaffDirectoryCardProps {
  readonly users: readonly PlatformStaffUser[];
  readonly roles: readonly PlatformRoleItem[];
  readonly canManageUsers: boolean;
  readonly onCreateStaff: () => void;
  readonly onEditStaff: (user: PlatformStaffUser) => void;
  readonly onEnableTotp: (user: PlatformStaffUser) => void;
  readonly onDisableTotp: (user: PlatformStaffUser) => void;
  readonly onRevokeSessions: (user: PlatformStaffUser) => void;
  readonly onToggleStatus: (user: PlatformStaffUser) => void;
}

export const AdminStaffDirectoryCard: React.FC<AdminStaffDirectoryCardProps> = ({
  users,
  roles,
  canManageUsers,
  onCreateStaff,
  onEditStaff,
  onEnableTotp,
  onDisableTotp,
  onRevokeSessions,
  onToggleStatus,
}) => (
  <div className="pk-card">
    <div className="pk-card-head">
      <div>
        <div className="pk-card-title">Directorio de Personal Interno de Plataforma ({users.length})</div>
        <div style={{ fontSize: 12, color: 'var(--pk-muted)', marginTop: 2 }}>
          Cuentas corporativas independientes de las empresas clientes (SuperAdmin, Operaciones, Soporte, Desarrollo, Comercial y Auditoría).
        </div>
      </div>
      {canManageUsers && (
        <button type="button" className="pk-btn pk-btn-primary" onClick={onCreateStaff}>
          + Crear Operador Interno
        </button>
      )}
    </div>

    <div className="pk-table-wrap">
      <table className="pk-table">
        <thead>
          <tr>
            <th>Operador</th>
            <th>Rol Asignado</th>
            <th>Seguridad 2FA TOTP</th>
            <th>Alcance de Empresas</th>
            <th>Último Acceso</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => {
            const roleTitle = roles.find((r) => r.roleKey === u.roleKey)?.displayName || u.roleKey;
            return (
              <tr key={u.userId}>
                <td>
                  <strong>{u.fullName}</strong>
                  <div style={{ fontSize: 11.5, color: 'var(--pk-muted)' }}>{u.email}</div>
                </td>
                <td><span className="pk-badge pk-badge-blue">{roleTitle}</span></td>
                <td>
                  <span className={`pk-badge ${u.mfaEnabled ? 'pk-badge-emerald' : u.mfaRequired ? 'pk-badge-amber' : 'pk-badge-slate'}`}>
                    {u.mfaEnabled ? '2FA Activo' : u.mfaRequired ? 'Exigido al entrar' : 'Opcional'}
                  </span>
                </td>
                <td>
                  {!u.allowedTenants || u.allowedTenants.includes('*')
                    ? 'Todas las empresas (*)'
                    : `${u.allowedTenants.length} empresa(s) asignadas`}
                </td>
                <td style={{ fontSize: 12, color: 'var(--pk-muted)' }}>
                  {u.lastLoginAt ? u.lastLoginAt.slice(0, 19).replace('T', ' ') : 'Sin ingresos'}
                </td>
                <td>
                  <span className={`pk-badge ${u.status === 'SUSPENDED' ? 'pk-badge-rose' : 'pk-badge-emerald'}`}>
                    {u.status === 'SUSPENDED' ? 'Suspendido' : 'Activo'}
                  </span>
                </td>
                <td>
                  {canManageUsers && (
                    <div className="pk-row-actions">
                      <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={() => onEditStaff(u)}>
                        Editar
                      </button>
                      {!u.mfaEnabled ? (
                        <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={() => onEnableTotp(u)}>
                          Activar 2FA
                        </button>
                      ) : (
                        <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={() => onDisableTotp(u)}>
                          Quitar 2FA
                        </button>
                      )}
                      <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={() => onRevokeSessions(u)}>
                        Cerrar Sesiones
                      </button>
                      {u.userId !== 'usr_platform_superadmin' && (
                        <button
                          type="button"
                          className={`pk-btn pk-btn-sm ${u.status === 'SUSPENDED' ? 'pk-btn-emerald' : 'pk-btn-danger'}`}
                          onClick={() => onToggleStatus(u)}
                        >
                          {u.status === 'SUSPENDED' ? 'Reactivar' : 'Suspender'}
                        </button>
                      )}
                    </div>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  </div>
);
