import React from 'react';
import { PkSimpleSelect, RoleTemplateSpec, ServiceManifest, TenantSummary } from '@platform/ui-sdk';
import { generateSecurePassword } from '../../../domain/authModels';

interface CompanyUserFormFieldsProps {
  readonly isEdit: boolean;
  readonly busy: boolean;
  readonly demoReadOnly: boolean;
  readonly quotaReached: boolean;
  readonly maxUsers: number;
  readonly activeCompany: TenantSummary | null;
  readonly companyServices: readonly ServiceManifest[];
  readonly templates: readonly RoleTemplateSpec[];
  readonly fullName: string;
  readonly usernameInput: string;
  readonly passwordInput: string;
  readonly showPass: boolean;
  readonly selectedRole: string;
  readonly isAdminCheck: boolean;
  readonly allowedServices: readonly string[];
  readonly allowedModules: readonly string[];
  readonly onChangeFullName: (val: string) => void;
  readonly onChangeUsername: (val: string) => void;
  readonly onChangePassword: (val: string) => void;
  readonly onToggleShowPass: () => void;
  readonly onShowPass: () => void;
  readonly onSelectRole: (roleKey: string) => void;
  readonly onChangeAdminCheck: (checked: boolean) => void;
  readonly onToggleService: (serviceKey: string, checked: boolean) => void;
  readonly onToggleModule: (serviceKey: string, moduleKey: string, checked: boolean) => void;
  readonly onSubmit: (e: React.FormEvent) => void;
  readonly onCancel: () => void;
}

export const CompanyUserFormFields: React.FC<CompanyUserFormFieldsProps> = ({
  isEdit,
  busy,
  demoReadOnly,
  quotaReached,
  maxUsers,
  activeCompany,
  companyServices,
  templates,
  fullName,
  usernameInput,
  passwordInput,
  showPass,
  selectedRole,
  isAdminCheck,
  allowedServices,
  allowedModules,
  onChangeFullName,
  onChangeUsername,
  onChangePassword,
  onToggleShowPass,
  onShowPass,
  onSelectRole,
  onChangeAdminCheck,
  onToggleService,
  onToggleModule,
  onSubmit,
  onCancel,
}) => {
  const createBlocked = !isEdit && (demoReadOnly || quotaReached);
  const companyDomainSlug =
    (activeCompany?.companyName || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 28) || 'empresa';

  return (
    <form onSubmit={onSubmit} className="pk-stack">
      {createBlocked && (
        <div
          style={{
            background: '#fffbeb',
            border: '1px solid #fde68a',
            borderRadius: 10,
            padding: '10px 14px',
            fontSize: 12.5,
            color: '#92400e',
          }}
        >
          {demoReadOnly
            ? 'Modo Demostración: Registra tu propia empresa para crear empleados reales.'
            : `Has alcanzado el cupo máximo de ${maxUsers} usuarios activos en tu plan actual.`}
        </div>
      )}

      <div className="pk-form-grid cols-2">
        <div className="pk-field">
          <label htmlFor={isEdit ? 'usr-fullname-edit' : 'usr-fullname'}>Nombre Completo del Trabajador *</label>
          <input
            id={isEdit ? 'usr-fullname-edit' : 'usr-fullname'}
            required
            disabled={createBlocked}
            value={fullName}
            onChange={(e) => onChangeFullName(e.target.value)}
            placeholder="Ej. Laura Gómez — Cajera Principal"
          />
        </div>

        <div className="pk-field">
          <label htmlFor={isEdit ? 'usr-username-edit' : 'usr-username'}>Correo o Usuario para Iniciar Sesión *</label>
          <input
            id={isEdit ? 'usr-username-edit' : 'usr-username'}
            required
            disabled={isEdit || createBlocked}
            value={usernameInput}
            onChange={(e) => onChangeUsername(e.target.value)}
            placeholder="Ej. caja1@miempresa.co"
          />
          {!isEdit && usernameInput.trim() !== '' && !usernameInput.includes('@') && (
            <div style={{ fontSize: 11.5, color: 'var(--pk-primary)', fontWeight: 600, marginTop: 3 }}>
              Iniciará sesión como: <strong>{usernameInput.trim().toLowerCase()}@{companyDomainSlug}.co</strong>
            </div>
          )}
        </div>

        <PkSimpleSelect
          label="Plantilla de Cargo / Rol Operativo *"
          disabled={createBlocked}
          value={selectedRole}
          onChange={onSelectRole}
          options={templates.map((tpl) => ({
            value: tpl.roleKey,
            label: tpl.displayName,
            sublabel: tpl.description,
          }))}
        />

        <div className="pk-field">
          <label htmlFor={isEdit ? 'usr-pass-edit' : 'usr-pass'}>
            <span>{isEdit ? 'Nueva Contraseña (Opcional)' : 'Contraseña de Acceso *'}</span>
            <span style={{ display: 'inline-flex', gap: 8 }}>
              <button
                type="button"
                disabled={createBlocked}
                onClick={onToggleShowPass}
                style={{ border: 'none', background: 'none', color: '#64748b', fontSize: 11, fontWeight: 700, cursor: 'pointer', padding: 0 }}
              >
                {showPass ? 'Ocultar' : 'Mostrar'}
              </button>
              <button
                type="button"
                disabled={createBlocked}
                onClick={() => {
                  onChangePassword(generateSecurePassword());
                  onShowPass();
                }}
                style={{ border: 'none', background: 'none', color: 'var(--pk-primary)', fontSize: 11, fontWeight: 800, cursor: 'pointer', padding: 0 }}
              >
                Generar clave
              </button>
            </span>
          </label>
          <input
            id={isEdit ? 'usr-pass-edit' : 'usr-pass'}
            type={showPass ? 'text' : 'password'}
            minLength={isEdit ? undefined : 8}
            required={!isEdit}
            disabled={createBlocked}
            value={passwordInput}
            onChange={(e) => onChangePassword(e.target.value)}
            placeholder={isEdit ? 'Dejar vacío para conservar actual' : 'Mínimo 8 caracteres'}
          />
        </div>
      </div>

      <div
        style={{
          background: '#f8fafc',
          border: '1px solid var(--pk-border)',
          borderRadius: 10,
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div>
          <div style={{ fontWeight: 800, fontSize: 13, color: 'var(--pk-navy)' }}>
            Permisos de Administrador de Empresa
          </div>
          <div style={{ fontSize: 12, color: 'var(--pk-muted)' }}>
            Si se activa, el usuario tendrá acceso a todas las áreas contratadas y podrá gestionar empleados.
          </div>
        </div>
        <input
          type="checkbox"
          disabled={createBlocked}
          checked={isAdminCheck}
          onChange={(e) => onChangeAdminCheck(e.target.checked)}
          style={{ width: 18, height: 18 }}
        />
      </div>

      {!isAdminCheck && (
        <div>
          <div style={{ fontWeight: 800, fontSize: 13.5, color: 'var(--pk-navy)', marginBottom: 8 }}>
            Selecciona exactamente qué Servicios y Secciones puede ver y operar este usuario:
          </div>
          <div
            className="pk-grid-2"
            style={{ maxHeight: isEdit ? 340 : undefined, overflowY: isEdit ? 'auto' : undefined, paddingRight: isEdit ? 4 : 0 }}
          >
            {companyServices
              .filter((s) => s.serviceKey !== 'ms-impresiones')
              .map((svc) => {
                const svcChecked = allowedServices.includes(svc.serviceKey);
                const availableMods = svc.modules.filter((m) => activeCompany?.activeModules.includes(m.moduleKey));
                return (
                  <div
                    key={svc.serviceKey}
                    style={{
                      border: svcChecked ? '1.5px solid var(--pk-primary)' : '1px solid var(--pk-border)',
                      background: svcChecked ? '#f8fbff' : '#ffffff',
                      borderRadius: 10,
                      padding: 12,
                    }}
                  >
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 9,
                        fontWeight: 800,
                        fontSize: 13,
                        color: 'var(--pk-navy)',
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        disabled={createBlocked}
                        checked={svcChecked}
                        onChange={(e) => onToggleService(svc.serviceKey, e.target.checked)}
                      />
                      <span>{svc.displayName}</span>
                    </label>
                    {availableMods.length > 0 && (
                      <div style={{ marginTop: 8, paddingLeft: 24, display: 'flex', flexDirection: 'column', gap: 5 }}>
                        {availableMods.map((mod) => (
                          <label
                            key={mod.moduleKey}
                            style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, color: '#334155', cursor: 'pointer' }}
                          >
                            <input
                              type="checkbox"
                              disabled={createBlocked}
                              checked={svcChecked && allowedModules.includes(mod.moduleKey)}
                              onChange={(e) => onToggleModule(svc.serviceKey, mod.moduleKey, e.target.checked)}
                            />
                            <span style={{ textTransform: 'none' }}>{mod.displayName}</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        </div>
      )}

      <div className="pk-form-actions">
        <button type="button" className="pk-btn pk-btn-outline" onClick={onCancel}>
          Cancelar
        </button>
        <button type="submit" className="pk-btn pk-btn-emerald" disabled={busy || createBlocked}>
          {busy ? 'Guardando...' : isEdit ? 'Guardar Permisos del Usuario' : 'Crear Usuario con Estos Servicios'}
        </button>
      </div>
    </form>
  );
};
