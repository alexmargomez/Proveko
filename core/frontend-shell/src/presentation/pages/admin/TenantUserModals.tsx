import React from 'react';
import {
  PkConfirmModal,
  PkModal,
  PkSimpleSelect,
  RoleTemplateSpec,
  ServiceManifest,
  TenantSummary,
  TenantUserRecord,
} from '@platform/ui-sdk';
import { generateSecurePassword } from '../../../domain/authModels';
import { AdminSwitch } from './AdminSwitch';

interface TenantUserModalsProps {
  readonly selected: TenantSummary;
  readonly activeCompanyCatalog: readonly ServiceManifest[];
  readonly roleTemplates: readonly RoleTemplateSpec[];
  readonly busy: boolean;
  readonly userModalOpen: boolean;
  readonly editingUser: TenantUserRecord | null;
  readonly userFullName: string;
  readonly userUsername: string;
  readonly userPassword: string;
  readonly userRole: string;
  readonly userIsAdmin: boolean;
  readonly userServices: readonly string[];
  readonly userModules: readonly string[];
  readonly resetPassTarget: TenantUserRecord | null;
  readonly resetPassValue: string;
  readonly deleteUserTarget: TenantUserRecord | null;
  readonly onChangeFullName: (v: string) => void;
  readonly onChangeUsername: (v: string) => void;
  readonly onChangePassword: (v: string) => void;
  readonly onSelectRole: (rk: string) => void;
  readonly onChangeIsAdmin: (v: boolean) => void;
  readonly onToggleService: (serviceKey: string, enabledMods: string[], checked: boolean) => void;
  readonly onToggleModule: (moduleKey: string, checked: boolean) => void;
  readonly onSaveUser: (e: React.FormEvent) => void;
  readonly onCloseUserModal: () => void;
  readonly onChangeResetPassValue: (v: string) => void;
  readonly onCloseResetPass: () => void;
  readonly onConfirmResetPass: () => void;
  readonly onCloseDeleteUser: () => void;
  readonly onConfirmDeleteUser: () => void;
}

export const TenantUserModals: React.FC<TenantUserModalsProps> = ({
  selected,
  activeCompanyCatalog,
  roleTemplates,
  busy,
  userModalOpen,
  editingUser,
  userFullName,
  userUsername,
  userPassword,
  userRole,
  userIsAdmin,
  userServices,
  userModules,
  resetPassTarget,
  resetPassValue,
  deleteUserTarget,
  onChangeFullName,
  onChangeUsername,
  onChangePassword,
  onSelectRole,
  onChangeIsAdmin,
  onToggleService,
  onToggleModule,
  onSaveUser,
  onCloseUserModal,
  onChangeResetPassValue,
  onCloseResetPass,
  onConfirmResetPass,
  onCloseDeleteUser,
  onConfirmDeleteUser,
}) => (
  <>
    <PkModal
      open={userModalOpen}
      title={editingUser ? `Editar Empleado: ${editingUser.fullName}` : `Crear Empleado en ${selected.companyName}`}
      onClose={onCloseUserModal}
      maxWidth={720}
    >
      <form onSubmit={onSaveUser} className="pk-stack">
        <div className="pk-form-grid cols-2">
          <div className="pk-field">
            <label>Nombre Completo</label>
            <input required value={userFullName} onChange={(e) => onChangeFullName(e.target.value)} placeholder="Nombre del empleado" />
          </div>
          <div className="pk-field">
            <label>Usuario / Correo</label>
            <input required disabled={Boolean(editingUser)} value={userUsername} onChange={(e) => onChangeUsername(e.target.value)} placeholder="empleado@empresa.co" />
          </div>
          <div className="pk-field">
            <label>
              <span>{editingUser ? 'Nueva Contraseña (opcional)' : 'Contraseña Inicial'}</span>
              <button
                type="button"
                onClick={() => onChangePassword(generateSecurePassword())}
                style={{ border: 'none', background: 'none', color: 'var(--pk-primary)', fontWeight: 800, fontSize: 11, cursor: 'pointer', padding: 0 }}
              >
                Generar clave
              </button>
            </label>
            <input type="text" required={!editingUser} value={userPassword} onChange={(e) => onChangePassword(e.target.value)} placeholder={editingUser ? 'Dejar vacío para conservar' : ''} />
          </div>
          <PkSimpleSelect
            label="Plantilla de Puesto"
            value={userRole}
            onChange={onSelectRole}
            options={roleTemplates.map((tpl) => ({ value: tpl.roleKey, label: tpl.displayName, sublabel: tpl.description }))}
          />
        </div>

        <AdminSwitch checked={userIsAdmin} onChange={onChangeIsAdmin} label="Administrador de la Empresa (acceso total a todos los servicios contratados)" />

        {!userIsAdmin && (
          <div style={{ maxHeight: 280, overflowY: 'auto', border: '1px solid var(--pk-border)', borderRadius: 10, padding: 12 }} className="pk-stack">
            <div className="pk-label">Servicios y Módulos Permitidos para este Empleado</div>
            {activeCompanyCatalog.map((svc) => {
              const svcChecked = userServices.includes(svc.serviceKey);
              const enabledMods = svc.modules.filter((m) => selected.activeModules.includes(m.moduleKey));
              return (
                <div key={svc.serviceKey} style={{ padding: 8, borderRadius: 8, background: svcChecked ? '#eff6ff' : '#f8fafc', border: '1px solid var(--pk-border)' }}>
                  <AdminSwitch
                    checked={svcChecked}
                    onChange={(checked) => onToggleService(svc.serviceKey, enabledMods.map((m) => m.moduleKey), checked)}
                    label={<strong>{svc.displayName}</strong>}
                  />
                  {svcChecked && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 8, paddingLeft: 48 }}>
                      {enabledMods.map((m) => (
                        <label key={m.moduleKey} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12 }}>
                          <input type="checkbox" checked={userModules.includes(m.moduleKey)} onChange={(e) => onToggleModule(m.moduleKey, e.target.checked)} />
                          <span>{m.displayName}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="pk-form-actions">
          <button type="button" className="pk-btn pk-btn-outline" onClick={onCloseUserModal}>Cancelar</button>
          <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
            {busy ? 'Guardando...' : editingUser ? 'Guardar Cambios' : 'Crear Empleado'}
          </button>
        </div>
      </form>
    </PkModal>

    <PkModal open={Boolean(resetPassTarget)} title={`Restablecer Contraseña: ${resetPassTarget?.username || ''}`} onClose={onCloseResetPass} maxWidth={440}>
      <div className="pk-stack">
        <div className="pk-field">
          <label>
            <span>Nueva Contraseña Segura</span>
            <button
              type="button"
              onClick={() => onChangeResetPassValue(generateSecurePassword())}
              style={{ border: 'none', background: 'none', color: 'var(--pk-primary)', fontWeight: 800, fontSize: 11, cursor: 'pointer', padding: 0 }}
            >
              Regenerar
            </button>
          </label>
          <input value={resetPassValue} onChange={(e) => onChangeResetPassValue(e.target.value)} />
        </div>
        <div className="pk-form-actions">
          <button type="button" className="pk-btn pk-btn-outline" onClick={onCloseResetPass}>Cancelar</button>
          <button type="button" className="pk-btn pk-btn-primary" disabled={busy || resetPassValue.trim().length < 8} onClick={onConfirmResetPass}>
            Aplicar Nueva Contraseña
          </button>
        </div>
      </div>
    </PkModal>

    <PkConfirmModal
      open={Boolean(deleteUserTarget)}
      title="Eliminar Usuario de Empresa"
      message={`¿Confirmas eliminar permanentemente la cuenta "${deleteUserTarget?.username || ''}" de ${selected.companyName}?`}
      confirmLabel="Eliminar Usuario"
      busy={busy}
      onCancel={onCloseDeleteUser}
      onConfirm={onConfirmDeleteUser}
    />
  </>
);
