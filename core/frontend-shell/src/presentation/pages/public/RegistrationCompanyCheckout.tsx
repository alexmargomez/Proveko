import React from 'react';
import { formatCop, PkModal, PkSimpleSelect, TenantSummary } from '@platform/ui-sdk';
import { generateSecurePassword } from '../../../domain/authModels';

export interface ProvisionedWorkspaceResult {
  readonly token: string;
  readonly role: string;
  readonly username: string;
  readonly fullName: string;
  readonly tenant: TenantSummary;
}

interface RegistrationCompanyStepProps {
  readonly companyName: string;
  readonly nit: string;
  readonly adminFullName: string;
  readonly adminEmail: string;
  readonly adminPass: string;
  readonly showPass: boolean;
  readonly onChangeCompanyName: (val: string) => void;
  readonly onChangeNit: (val: string) => void;
  readonly onChangeAdminFullName: (val: string) => void;
  readonly onChangeAdminEmail: (val: string) => void;
  readonly onChangeAdminPass: (val: string) => void;
  readonly onToggleShowPass: () => void;
  readonly onShowPass: () => void;
  readonly onBack: () => void;
  readonly onSubmit: (e: React.FormEvent) => void;
}

export const RegistrationCompanyStep: React.FC<RegistrationCompanyStepProps> = ({
  companyName,
  nit,
  adminFullName,
  adminEmail,
  adminPass,
  showPass,
  onChangeCompanyName,
  onChangeNit,
  onChangeAdminFullName,
  onChangeAdminEmail,
  onChangeAdminPass,
  onToggleShowPass,
  onShowPass,
  onBack,
  onSubmit,
}) => (
  <form onSubmit={onSubmit} className="pk-stack">
    <div style={{ background: '#f8fafc', border: '1px solid var(--pk-border)', borderRadius: 12, padding: 18 }}>
      <div style={{ fontWeight: 800, fontSize: 14.5, color: 'var(--pk-navy)', marginBottom: 12 }}>
        Datos de tu Empresa y Cuenta Administradora Principal
      </div>
      <div className="pk-grid-2">
        <div className="pk-field">
          <label htmlFor="wiz-company">Razón Social o Nombre Comercial *</label>
          <input
            id="wiz-company"
            required
            value={companyName}
            onChange={(e) => onChangeCompanyName(e.target.value)}
            placeholder="Ej. Ferretería y Suministros Andinos S.A.S."
          />
        </div>
        <div className="pk-field">
          <label htmlFor="wiz-nit">NIT o Documento Tributario *</label>
          <input
            id="wiz-nit"
            required
            value={nit}
            onChange={(e) => onChangeNit(e.target.value)}
            placeholder="Ej. 901.420.118-3"
          />
        </div>
        <div className="pk-field">
          <label htmlFor="wiz-admin-name">Nombre del Administrador Principal *</label>
          <input
            id="wiz-admin-name"
            required
            value={adminFullName}
            onChange={(e) => onChangeAdminFullName(e.target.value)}
            placeholder="Ej. Carlos Andrés Mejía"
          />
        </div>
        <div className="pk-field">
          <label htmlFor="wiz-email">Correo o Usuario Administrador *</label>
          <input
            id="wiz-email"
            type="email"
            required
            value={adminEmail}
            onChange={(e) => onChangeAdminEmail(e.target.value)}
            placeholder="gerencia@miempresa.co"
          />
        </div>
        <div className="pk-field" style={{ gridColumn: '1 / -1' }}>
          <label htmlFor="wiz-pass">
            <span>Contraseña Maestra Inicial (Mínimo 8 caracteres) *</span>
            <span style={{ display: 'inline-flex', gap: 10 }}>
              <button
                type="button"
                onClick={onToggleShowPass}
                style={{ border: 'none', background: 'none', color: '#64748b', fontWeight: 700, fontSize: 11, cursor: 'pointer', padding: 0 }}
              >
                {showPass ? 'Ocultar' : 'Mostrar'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onChangeAdminPass(generateSecurePassword());
                  onShowPass();
                }}
                style={{ border: 'none', background: 'none', color: 'var(--pk-primary)', fontWeight: 800, fontSize: 11, cursor: 'pointer', padding: 0 }}
              >
                Generar otra clave segura
              </button>
            </span>
          </label>
          <input
            id="wiz-pass"
            type={showPass ? 'text' : 'password'}
            required
            minLength={8}
            value={adminPass}
            onChange={(e) => onChangeAdminPass(e.target.value)}
          />
        </div>
      </div>
    </div>

    <div className="pk-row-between">
      <button type="button" className="pk-btn pk-btn-outline" onClick={onBack}>
        ← Volver a Personalización de Módulos
      </button>
      <button type="submit" className="pk-btn pk-btn-emerald" style={{ padding: '11px 22px', fontSize: 13.5 }}>
        Continuar a Confirmación y Activar mi Empresa →
      </button>
    </div>
  </form>
);

interface RegistrationCheckoutModalProps {
  readonly open: boolean;
  readonly busy: boolean;
  readonly companyName: string;
  readonly nit: string;
  readonly adminPass: string;
  readonly estimatedCop: number;
  readonly paymentMethod: string;
  readonly provisionedResult: ProvisionedWorkspaceResult | null;
  readonly onChangePaymentMethod: (method: string) => void;
  readonly onClose: () => void;
  readonly onConfirmProvision: () => void;
  readonly onCopyCredentials: () => void;
  readonly onEnterWorkspace: () => void;
}

export const RegistrationCheckoutModal: React.FC<RegistrationCheckoutModalProps> = ({
  open,
  busy,
  companyName,
  nit,
  adminPass,
  estimatedCop,
  paymentMethod,
  provisionedResult,
  onChangePaymentMethod,
  onClose,
  onConfirmProvision,
  onCopyCredentials,
  onEnterWorkspace,
}) => (
  <PkModal
    open={open}
    title={
      provisionedResult
        ? 'Plataforma Empresarial Creada y Lista'
        : 'Confirmar Suscripción y Activar Entorno Empresarial'
    }
    onClose={() => {
      if (!provisionedResult && !busy) onClose();
    }}
    maxWidth={640}
  >
    {!provisionedResult ? (
      <div className="pk-stack">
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
          <strong>Activación Inmediata:</strong> Se aprovisionará un entorno empresarial dedicado y aislado para{' '}
          <strong>{companyName}</strong> con todas las áreas seleccionadas listas para operar y crear los usuarios de tu equipo.
        </div>

        <div className="pk-form-grid cols-2">
          <div className="pk-field">
            <label>Empresa a Aprovisionar</label>
            <input type="text" readOnly value={`${companyName} (NIT ${nit})`} style={{ background: '#f8fafc', fontWeight: 700 }} />
          </div>
          <div className="pk-field">
            <label>Valor Mensual del Plan</label>
            <input
              type="text"
              readOnly
              value={`${formatCop(estimatedCop)} COP / mes`}
              style={{ background: '#f8fafc', fontWeight: 800, color: 'var(--pk-primary)' }}
            />
          </div>
        </div>

        <PkSimpleSelect
          label="Modalidad de Facturación Empresarial"
          searchable={false}
          value={paymentMethod}
          onChange={onChangePaymentMethod}
          options={[
            { value: 'PSE_EMPRESARIAL', label: 'PSE / Transferencia Bancaria Empresarial' },
            { value: 'TARJETA_CORPORATIVA', label: 'Tarjeta Débito o Crédito Corporativa' },
            { value: 'FACTURACION_CONTRATO', label: 'Facturación Electrónica por Contrato Mensual' },
          ]}
        />

        <div className="pk-form-actions" style={{ justifyContent: 'space-between' }}>
          <button type="button" className="pk-btn pk-btn-outline" disabled={busy} onClick={onClose}>
            Revisar Datos
          </button>
          <button type="button" className="pk-btn pk-btn-emerald" style={{ padding: '11px 22px' }} disabled={busy} onClick={onConfirmProvision}>
            {busy ? 'Aprovisionando Entorno y Módulos...' : 'Confirmar y Crear mi Plataforma Ahora'}
          </button>
        </div>
      </div>
    ) : (
      <div className="pk-stack">
        <div style={{ background: '#ecfdf5', border: '1px solid #6ee7b7', borderRadius: 10, padding: 14 }}>
          <div style={{ fontWeight: 800, fontSize: 15, color: '#065f46' }}>
            ¡Tu plataforma empresarial ha sido creada exitosamente!
          </div>
          <div style={{ fontSize: 12.5, color: '#047857', marginTop: 3 }}>
            Guarda tus datos de administrador. Dentro de tu estación podrás crear las cuentas y permisos de cada trabajador en{' '}
            <strong>Usuarios y Permisos</strong>.
          </div>
        </div>

        <div className="pk-cred-box">
          <div>Empresa: <strong>{provisionedResult.tenant.companyName}</strong> (NIT {provisionedResult.tenant.nit})</div>
          <div>Entorno Empresarial Dedicado: <strong>Aislado y Activo</strong></div>
          <div>Usuario Administrador: <strong>{provisionedResult.username}</strong></div>
          <div>Contraseña Definida: <strong>{adminPass}</strong></div>
          <div>Áreas Habilitadas: <strong>{provisionedResult.tenant.activeServices.length} áreas operativas</strong></div>
        </div>

        <div className="pk-row-between" style={{ marginTop: 4 }}>
          <button type="button" className="pk-btn pk-btn-outline" onClick={onCopyCredentials}>
            Copiar Credenciales
          </button>
          <button type="button" className="pk-btn pk-btn-primary" style={{ padding: '11px 22px' }} onClick={onEnterWorkspace}>
            Entrar a mi Sistema Ahora →
          </button>
        </div>
      </div>
    )}
  </PkModal>
);
