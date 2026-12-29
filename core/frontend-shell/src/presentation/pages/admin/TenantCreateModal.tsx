import React from 'react';
import { PkModal, PkSimpleSelect } from '@platform/ui-sdk';
import type { CreateTenantAdminPayload } from '../../../domain/adminModels';
import { generateSecurePassword } from '../../../domain/authModels';

const PRESET_OPTIONS = [
  { value: 'full', label: 'Suite Empresarial Completa (Todas las Áreas)' },
  { value: 'comercio', label: 'Comercio, Tienda y Ferretería' },
  { value: 'restaurante', label: 'Restaurante, Gastrobar y Cafetería' },
  { value: 'bares', label: 'Bares, Discotecas y Eventos' },
  { value: 'automotriz', label: 'Centro Automotriz y Taller' },
  { value: 'hotel', label: 'Hoteles y Alojamiento' },
  { value: 'citas', label: 'Consultorios, Spa y Servicios por Cita' },
  { value: 'mayorista', label: 'Distribuidora Mayorista' },
  { value: 'logistica', label: 'Agroindustria y Báscula Camionera' },
];

interface TenantCreateModalProps {
  readonly open: boolean;
  readonly busy: boolean;
  readonly form: CreateTenantAdminPayload;
  readonly onChangeForm: (next: CreateTenantAdminPayload) => void;
  readonly onSubmit: (e: React.FormEvent) => void;
  readonly onClose: () => void;
}

export const TenantCreateModal: React.FC<TenantCreateModalProps> = ({
  open,
  busy,
  form,
  onChangeForm,
  onSubmit,
  onClose,
}) => (
  <PkModal open={open} title="Aprovisionar Nueva Empresa y Base de Datos Aislada" onClose={onClose} maxWidth={680}>
    <form onSubmit={onSubmit} className="pk-stack">
      <div className="pk-form-grid cols-2">
        <div className="pk-field">
          <label>Razón Social</label>
          <input required value={form.companyName} onChange={(e) => onChangeForm({ ...form, companyName: e.target.value })} placeholder="Ej. Inversiones del Oriente S.A.S." />
        </div>
        <div className="pk-field">
          <label>NIT Tributario</label>
          <input required value={form.nit} onChange={(e) => onChangeForm({ ...form, nit: e.target.value })} placeholder="901.440.120-1" />
        </div>
        <div className="pk-field">
          <label>Nombre Administrador Principal</label>
          <input required value={form.adminFullName} onChange={(e) => onChangeForm({ ...form, adminFullName: e.target.value })} placeholder="Nombre y apellido" />
        </div>
        <div className="pk-field">
          <label>Correo de Acceso</label>
          <input type="email" required value={form.adminUsername} onChange={(e) => onChangeForm({ ...form, adminUsername: e.target.value })} placeholder="gerencia@empresa.co" />
        </div>
        <div className="pk-field">
          <label>
            <span>Contraseña Inicial</span>
            <button
              type="button"
              onClick={() => onChangeForm({ ...form, password: generateSecurePassword() })}
              style={{ border: 'none', background: 'none', color: 'var(--pk-primary)', fontWeight: 800, fontSize: 11, cursor: 'pointer', padding: 0 }}
            >
              Generar otra
            </button>
          </label>
          <input type="text" required minLength={8} value={form.password} onChange={(e) => onChangeForm({ ...form, password: e.target.value })} />
        </div>
        <PkSimpleSelect
          label="Paquete Operativo Inicial"
          value={form.businessPreset}
          onChange={(nextPreset) => onChangeForm({ ...form, businessPreset: nextPreset })}
          options={PRESET_OPTIONS}
        />
      </div>
      <div className="pk-form-actions">
        <button type="button" className="pk-btn pk-btn-outline" onClick={onClose}>Cancelar</button>
        <button type="submit" className="pk-btn pk-btn-emerald" disabled={busy}>
          {busy ? 'Aprovisionando...' : 'Crear Empresa'}
        </button>
      </div>
    </form>
  </PkModal>
);
