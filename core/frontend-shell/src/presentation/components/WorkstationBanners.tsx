import React from 'react';
import { PkSimpleSelect, TenantSummary } from '@platform/ui-sdk';
import type { ClientAnnouncement } from '../../domain/authModels';

interface WorkstationBannersProps {
  readonly isPlatformStaff: boolean;
  readonly activeImpersonation: boolean;
  readonly impersonationMode: string;
  readonly impersonationReason: string;
  readonly tenant: TenantSummary | null;
  readonly announcements: readonly ClientAnnouncement[];
  readonly isDemo: boolean;
  readonly currentInternalRole: string;
  readonly onExitImpersonation: () => void;
  readonly onDismissAnnouncement: (id: string) => void;
  readonly onSwitchDemoRole: (roleKey: string) => void;
  readonly onRegisterFromDemo: () => void;
}

const DEMO_ROLE_OPTIONS = [
  { value: 'admin_empresa', label: 'Vista: Administrador (Todo)' },
  { value: 'cajero', label: 'Vista: Cajero y Facturador' },
  { value: 'vendedor', label: 'Vista: Asesor Comercial y Ventas' },
  { value: 'mesero', label: 'Vista: Mesero de Salón' },
  { value: 'cocina', label: 'Vista: Cocina y Despacho' },
  { value: 'bodega', label: 'Vista: Jefe de Bodega' },
  { value: 'tecnico', label: 'Vista: Técnico de Taller' },
  { value: 'recepcion', label: 'Vista: Recepción Hotelera' },
  { value: 'contador', label: 'Vista: Contador y Nómina' },
];

export const WorkstationBanners: React.FC<WorkstationBannersProps> = ({
  isPlatformStaff,
  activeImpersonation,
  impersonationMode,
  impersonationReason,
  tenant,
  announcements,
  isDemo,
  currentInternalRole,
  onExitImpersonation,
  onDismissAnnouncement,
  onSwitchDemoRole,
  onRegisterFromDemo,
}) => (
  <>
    {isPlatformStaff && activeImpersonation && (
      <div
        role="region"
        aria-label="Modo Soporte Corporativo"
        style={{
          background: impersonationMode === 'readwrite' ? '#9a3412' : '#023047',
          color: '#ffffff',
          padding: '8px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          fontSize: 12.5,
          fontWeight: 700,
          flexShrink: 0,
          flexWrap: 'wrap',
        }}
      >
        <span>
          <span className="pk-badge pk-badge-amber" style={{ marginRight: 8 }}>
            {impersonationMode === 'readwrite' ? 'SOPORTE ESCRITURA' : 'SOPORTE SOLO LECTURA'}
          </span>
          Operando en <strong>{tenant?.companyName || 'Empresa'}</strong> (NIT {tenant?.nit || 'N/A'})
          {impersonationReason ? ` · Motivo: ${impersonationReason}` : ''}
        </span>
        <button type="button" className="pk-btn pk-btn-amber-brand pk-btn-sm" onClick={onExitImpersonation}>
          Salir de Soporte y Volver a Consola
        </button>
      </div>
    )}

    {announcements.length > 0 && (
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {announcements.map((ann) => (
          <div
            key={ann.announcementId}
            role="status"
            style={{
              background: ann.severity === 'CRITICAL' ? '#fef2f2' : ann.severity === 'WARNING' ? '#fffbeb' : '#eff6ff',
              color: ann.severity === 'CRITICAL' ? '#991b1b' : ann.severity === 'WARNING' ? '#92400e' : '#1e40af',
              borderBottom: '1px solid rgba(15,23,42,0.08)',
              padding: '7px 20px',
              fontSize: 12.5,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
            }}
          >
            <span>
              <strong>{ann.title}:</strong> {ann.message}
            </span>
            <button
              type="button"
              className="pk-btn pk-btn-outline pk-btn-sm"
              onClick={() => onDismissAnnouncement(ann.announcementId)}
            >
              Ocultar
            </button>
          </div>
        ))}
      </div>
    )}

    {isDemo && !isPlatformStaff && (
      <div
        role="region"
        aria-label="Modo Demostración Interactiva"
        style={{
          background: 'linear-gradient(90deg, #023047 0%, #0b4f78 100%)',
          color: '#ffffff',
          padding: '8px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
          fontSize: 12.5,
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', flex: '1 1 220px', minWidth: 0 }}>
          <span className="pk-badge pk-badge-amber">DEMO EN VIVO</span>
          <span className="pk-hide-mobile">
            Explora facturación, inventario, comandas, taller y roles libremente. Simular vista de empleado:
          </span>
          <div style={{ flex: '1 1 200px', maxWidth: 300, minWidth: 0 }}>
            <PkSimpleSelect
              ariaLabel="Simular rol en modo demostración"
              compact
              searchable={false}
              value={currentInternalRole || 'admin_empresa'}
              onChange={onSwitchDemoRole}
              options={DEMO_ROLE_OPTIONS}
            />
          </div>
        </div>

        <button type="button" className="pk-btn pk-btn-emerald pk-btn-sm pk-hide-xs" onClick={onRegisterFromDemo}>
          Crear Cuenta para mi Empresa →
        </button>
      </div>
    )}
  </>
);
