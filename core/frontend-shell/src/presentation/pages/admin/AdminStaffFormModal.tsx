import React from 'react';
import { PkModal, PkSimpleSelect, TenantSummary } from '@platform/ui-sdk';
import type { PlatformRoleItem, PlatformStaffUser } from '../../../domain/adminModels';
import { generateSecurePassword } from '../../../domain/authModels';
import { AdminSwitch } from './AdminSwitch';

interface AdminStaffFormModalProps {
  readonly open: boolean;
  readonly busy: boolean;
  readonly editingStaff: PlatformStaffUser | null;
  readonly roles: readonly PlatformRoleItem[];
  readonly tenants: readonly TenantSummary[];
  readonly staffFullName: string;
  readonly staffEmail: string;
  readonly staffPassword: string;
  readonly staffRoleKey: string;
  readonly staffMfaRequired: boolean;
  readonly staffAllTenants: boolean;
  readonly staffAllowedTenants: readonly string[];
  readonly totpReveal: { email: string; secret: string; otpauthUri: string } | null;
  readonly onChangeFullName: (v: string) => void;
  readonly onChangeEmail: (v: string) => void;
  readonly onChangePassword: (v: string) => void;
  readonly onChangeRoleKey: (v: string) => void;
  readonly onChangeMfaRequired: (v: boolean) => void;
  readonly onChangeAllTenants: (v: boolean) => void;
  readonly onToggleAllowedTenant: (tenantId: string, checked: boolean) => void;
  readonly onSubmit: (e: React.FormEvent) => void;
  readonly onClose: () => void;
  readonly onCloseTotpReveal: () => void;
}

export const AdminStaffFormModal: React.FC<AdminStaffFormModalProps> = ({
  open,
  busy,
  editingStaff,
  roles,
  tenants,
  staffFullName,
  staffEmail,
  staffPassword,
  staffRoleKey,
  staffMfaRequired,
  staffAllTenants,
  staffAllowedTenants,
  totpReveal,
  onChangeFullName,
  onChangeEmail,
  onChangePassword,
  onChangeRoleKey,
  onChangeMfaRequired,
  onChangeAllTenants,
  onToggleAllowedTenant,
  onSubmit,
  onClose,
  onCloseTotpReveal,
}) => (
  <>
    <PkModal
      open={open}
      title={editingStaff ? `Editar Operador: ${editingStaff.fullName}` : 'Crear Nuevo Operador Interno de Plataforma'}
      onClose={onClose}
      maxWidth={660}
    >
      <form onSubmit={onSubmit} className="pk-stack">
        <div className="pk-form-grid cols-2">
          <div className="pk-field">
            <label>Nombre Completo</label>
            <input required value={staffFullName} onChange={(e) => onChangeFullName(e.target.value)} placeholder="Ej. Camila Rojas" />
          </div>
          <div className="pk-field">
            <label>Correo Corporativo</label>
            <input
              type="email"
              required
              disabled={Boolean(editingStaff)}
              value={staffEmail}
              onChange={(e) => onChangeEmail(e.target.value)}
              placeholder="soporte@plataforma.local"
            />
          </div>
          <div className="pk-field">
            <label>
              <span>{editingStaff ? 'Nueva Contraseña (opcional)' : 'Contraseña Inicial'}</span>
              <button
                type="button"
                onClick={() => onChangePassword(generateSecurePassword())}
                style={{ border: 'none', background: 'none', color: 'var(--pk-primary)', fontWeight: 800, fontSize: 11, cursor: 'pointer', padding: 0 }}
              >
                Generar segura
              </button>
            </label>
            <input
              type="text"
              required={!editingStaff}
              value={staffPassword}
              onChange={(e) => onChangePassword(e.target.value)}
              placeholder={editingStaff ? 'Dejar vacío para mantener' : ''}
            />
          </div>
          <PkSimpleSelect
            label="Rol en Plataforma"
            disabled={editingStaff?.userId === 'usr_platform_superadmin'}
            value={staffRoleKey}
            onChange={onChangeRoleKey}
            options={roles.map((r) => ({
              value: r.roleKey,
              label: r.displayName,
              sublabel: r.description,
            }))}
          />
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: 12, borderRadius: 10, background: '#f8fafc', border: '1px solid var(--pk-border)' }}>
          <AdminSwitch
            checked={staffMfaRequired}
            tone="amber"
            onChange={onChangeMfaRequired}
            label="Exigir configuración de 2FA (TOTP) al próximo inicio de sesión"
          />
          <AdminSwitch
            checked={staffAllTenants}
            tone="emerald"
            onChange={onChangeAllTenants}
            label="Alcance Global: Puede atender todas las empresas registradas (*)"
          />
          {!staffAllTenants && (
            <div style={{ maxHeight: 180, overflowY: 'auto', background: '#fff', padding: 10, borderRadius: 8, border: '1px solid var(--pk-border)' }}>
              <div className="pk-label">Selecciona las empresas asignadas a este operador</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 6 }}>
                {tenants.map((t) => (
                  <label key={t.tenantId} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}>
                    <input
                      type="checkbox"
                      checked={staffAllowedTenants.includes(t.tenantId)}
                      onChange={(e) => onToggleAllowedTenant(t.tenantId, e.target.checked)}
                    />
                    <span>{t.companyName}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="pk-form-actions">
          <button type="button" className="pk-btn pk-btn-outline" onClick={onClose}>Cancelar</button>
          <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
            {busy ? 'Guardando...' : editingStaff ? 'Guardar Cambios' : 'Crear Operador'}
          </button>
        </div>
      </form>
    </PkModal>

    <PkModal open={Boolean(totpReveal)} title={`Secreto 2FA Generado: ${totpReveal?.email || ''}`} onClose={onCloseTotpReveal} maxWidth={500}>
      <div className="pk-stack">
        <div style={{ fontSize: 13, color: 'var(--pk-text-secondary)' }}>
          Entrega esta clave Base32 de forma segura al operador para registrarla en su aplicación autenticadora:
        </div>
        <div className="pk-cred-box" style={{ wordBreak: 'break-all' }}>{totpReveal?.secret}</div>
        <div style={{ fontSize: 11.5, color: 'var(--pk-muted)', wordBreak: 'break-all' }}>{totpReveal?.otpauthUri}</div>
        <div className="pk-row-actions" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="pk-btn pk-btn-primary" onClick={onCloseTotpReveal}>Entendido</button>
        </div>
      </div>
    </PkModal>
  </>
);
