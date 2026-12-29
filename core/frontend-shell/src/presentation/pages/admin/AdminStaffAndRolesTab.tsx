import React, { useCallback, useEffect, useState } from 'react';
import { TenantSummary, useAsyncAction, usePlatform } from '@platform/ui-sdk';
import type { PermissionItem, PlatformRoleItem, PlatformStaffUser } from '../../../domain/adminModels';
import { generateSecurePassword } from '../../../domain/authModels';
import { useShellServices } from '../../context/ShellServicesContext';
import { AdminRolesPanel } from './AdminRolesPanel';
import { AdminStaffDirectoryCard } from './AdminStaffDirectoryCard';
import { AdminStaffFormModal } from './AdminStaffFormModal';

export const AdminStaffAndRolesTab: React.FC<{
  mode: 'roles' | 'staff';
}> = ({ mode }) => {
  const { tenantsList, hasPlatformPermission, toast } = usePlatform();
  const { adminRepo } = useShellServices();
  const { busy, run } = useAsyncAction();

  const [permissions, setPermissions] = useState<PermissionItem[]>([]);
  const [roles, setRoles] = useState<PlatformRoleItem[]>([]);
  const [users, setUsers] = useState<PlatformStaffUser[]>([]);
  const [tenants, setTenants] = useState<TenantSummary[]>(tenantsList || []);

  const [selectedRoleKey, setSelectedRoleKey] = useState<string>('soporte_n1');
  const [draftRole, setDraftRole] = useState<PlatformRoleItem | null>(null);

  const [staffModalOpen, setStaffModalOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<PlatformStaffUser | null>(null);
  const [staffEmail, setStaffEmail] = useState('');
  const [staffFullName, setStaffFullName] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffRoleKey, setStaffRoleKey] = useState('soporte_n1');
  const [staffMfaRequired, setStaffMfaRequired] = useState(false);
  const [staffAllTenants, setStaffAllTenants] = useState(true);
  const [staffAllowedTenants, setStaffAllowedTenants] = useState<string[]>([]);
  const [totpReveal, setTotpReveal] = useState<{ email: string; secret: string; otpauthUri: string } | null>(null);

  const canManageRoles = hasPlatformPermission('plataforma.roles_gestionar');
  const canManageUsers = hasPlatformPermission('plataforma.usuarios_gestionar');

  const load = useCallback(async () => {
    const [permRows, roleRows, userRows, tenantRows] = await Promise.all([
      adminRepo.listPermissions(),
      adminRepo.listRoles(),
      adminRepo.listStaffUsers(),
      hasPlatformPermission('empresas.ver')
        ? adminRepo.listTenants().catch(() => tenantsList || [])
        : Promise.resolve(tenantsList || []),
    ]);
    setPermissions(permRows);
    setRoles(roleRows);
    setUsers(userRows);
    setTenants(tenantRows);
    const found = roleRows.find((r) => r.roleKey === selectedRoleKey) || roleRows[0] || null;
    if (found) {
      setSelectedRoleKey(found.roleKey);
      setDraftRole({ ...found, permissions: [...found.permissions] });
    }
  }, [adminRepo, hasPlatformPermission, selectedRoleKey, tenantsList]);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreateStaffModal = () => {
    setEditingStaff(null);
    setStaffEmail('');
    setStaffFullName('');
    setStaffPassword(generateSecurePassword());
    setStaffRoleKey(roles.find((r) => r.roleKey === 'soporte_n1')?.roleKey || roles[0]?.roleKey || 'soporte_n1');
    setStaffMfaRequired(false);
    setStaffAllTenants(true);
    setStaffAllowedTenants([]);
    setStaffModalOpen(true);
  };

  const openEditStaffModal = (u: PlatformStaffUser) => {
    setEditingStaff(u);
    setStaffEmail(u.email);
    setStaffFullName(u.fullName);
    setStaffPassword('');
    setStaffRoleKey(u.roleKey);
    setStaffMfaRequired(u.mfaRequired);
    const isAll = !u.allowedTenants || u.allowedTenants.length === 0 || u.allowedTenants.includes('*');
    setStaffAllTenants(isAll);
    setStaffAllowedTenants(isAll ? [] : [...u.allowedTenants]);
    setStaffModalOpen(true);
  };

  const handleSaveStaff = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const allowed = staffAllTenants ? ['*'] : staffAllowedTenants;
      if (editingStaff) {
        await adminRepo.updateStaffUser(editingStaff.userId, {
          fullName: staffFullName.trim(),
          password: staffPassword.trim(),
          roleKey: staffRoleKey,
          mfaRequired: staffMfaRequired,
          allowedTenants: allowed,
          status: editingStaff.status,
        });
        toast(`Operador ${staffFullName} actualizado`);
      } else {
        await adminRepo.createStaffUser({
          email: staffEmail.trim(),
          fullName: staffFullName.trim(),
          password: staffPassword,
          roleKey: staffRoleKey,
          mfaRequired: staffMfaRequired,
          allowedTenants: allowed,
        });
        toast(`Operador ${staffEmail} creado`);
      }
      setStaffModalOpen(false);
      await load();
    });
  };

  if (mode === 'roles') {
    return (
      <AdminRolesPanel
        roles={roles}
        permissions={permissions}
        selectedRoleKey={selectedRoleKey}
        draftRole={draftRole}
        canManageRoles={canManageRoles}
        busy={busy}
        onSelectRole={(r) => {
          setSelectedRoleKey(r.roleKey);
          setDraftRole({ ...r, permissions: [...r.permissions] });
        }}
        onUpdateDraftRole={setDraftRole}
        onSaveDraftRole={(role) =>
          void run(async () => {
            await adminRepo.updateRole(role.roleKey, {
              displayName: role.displayName,
              description: role.description,
              requireMfa: role.requireMfa,
              requireDataReason: role.requireDataReason,
              permissions: role.permissions,
            });
            toast(`Switches del rol "${role.displayName}" actualizados`);
            await load();
          })
        }
        onCreateRole={async (payload) => {
          await run(async () => {
            const created = await adminRepo.createRole({
              ...payload,
              requireMfa: false,
              requireDataReason: true,
              permissions: ['empresas.ver'],
            });
            if (created) setSelectedRoleKey(created.roleKey);
            await load();
            toast('Rol personalizado creado. Configura ahora sus switches.');
          });
        }}
        onDeleteRole={async (role) => {
          await run(async () => {
            await adminRepo.deleteRole(role.roleKey);
            setSelectedRoleKey('superadmin');
            await load();
            toast('Rol eliminado');
          });
        }}
      />
    );
  }

  return (
    <div className="pk-stack">
      <AdminStaffDirectoryCard
        users={users}
        roles={roles}
        canManageUsers={canManageUsers}
        onCreateStaff={openCreateStaffModal}
        onEditStaff={openEditStaffModal}
        onEnableTotp={(u) =>
          void run(async () => {
            const totp = await adminRepo.setupStaffTotp(u.userId);
            setTotpReveal({ email: u.email, secret: totp.secret, otpauthUri: totp.otpauthUri });
            await load();
          })
        }
        onDisableTotp={(u) =>
          void run(async () => {
            await adminRepo.disableStaffTotp(u.userId);
            await load();
            toast(`2FA desactivado para ${u.email}`);
          })
        }
        onRevokeSessions={(u) =>
          void adminRepo.revokeStaffSessions(u.userId).then(() => toast(`Sesiones revocadas para ${u.email}`))
        }
        onToggleStatus={(u) =>
          void run(async () => {
            const next = u.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
            await adminRepo.updateStaffUser(u.userId, { status: next });
            await load();
            toast(`Estado actualizado a ${next}`);
          })
        }
      />

      <AdminStaffFormModal
        open={staffModalOpen}
        busy={busy}
        editingStaff={editingStaff}
        roles={roles}
        tenants={tenants}
        staffFullName={staffFullName}
        staffEmail={staffEmail}
        staffPassword={staffPassword}
        staffRoleKey={staffRoleKey}
        staffMfaRequired={staffMfaRequired}
        staffAllTenants={staffAllTenants}
        staffAllowedTenants={staffAllowedTenants}
        totpReveal={totpReveal}
        onChangeFullName={setStaffFullName}
        onChangeEmail={setStaffEmail}
        onChangePassword={setStaffPassword}
        onChangeRoleKey={setStaffRoleKey}
        onChangeMfaRequired={setStaffMfaRequired}
        onChangeAllTenants={setStaffAllTenants}
        onToggleAllowedTenant={(tid, checked) =>
          setStaffAllowedTenants((prev) => (checked ? [...prev, tid] : prev.filter((id) => id !== tid)))
        }
        onSubmit={handleSaveStaff}
        onClose={() => setStaffModalOpen(false)}
        onCloseTotpReveal={() => setTotpReveal(null)}
      />
    </div>
  );
};
