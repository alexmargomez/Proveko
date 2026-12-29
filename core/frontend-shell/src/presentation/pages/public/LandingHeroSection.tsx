import React from 'react';
import { BusinessPresetSpec, formatCop, ServiceManifest } from '@platform/ui-sdk';
import { PkIcon } from '../../components/ServiceIcons';

interface LandingHeroSectionProps {
  readonly busy: boolean;
  readonly businessPresets: readonly BusinessPresetSpec[];
  readonly catalog: readonly ServiceManifest[];
  readonly onOpenWizard: (presetKey?: string) => void;
  readonly onLaunchDemo: () => void;
  readonly onGoToLogin: () => void;
}

export const LandingHeroSection: React.FC<LandingHeroSectionProps> = ({
  busy,
  businessPresets,
  catalog,
  onOpenWizard,
  onLaunchDemo,
  onGoToLogin,
}) => (
  <div className="pk-stack" style={{ gap: 22 }}>
    <section className="pk-hero-banner">
      <div>
        <span className="pk-hero-badge">SISTEMA DE VENTAS, INVENTARIO Y CONTROL DE NEGOCIOS</span>
        <h1 className="pk-hero-title">
          Administra tu negocio de forma fácil: Facturación, Inventario, Comandas, Taller, Hotelería y Caja en un solo lugar.
        </h1>
        <p style={{ color: '#dbeafe', fontSize: 15, lineHeight: 1.6, margin: '0 0 22px', maxWidth: 680 }}>
          Elige el tipo de negocio que tienes, personaliza las herramientas para cada área y crea usuarios con permisos individuales para tus cajeros, meseros, bodegueros, técnicos o contadores.
        </p>
        <div className="pk-row-actions" style={{ gap: 10 }}>
          <button
            type="button"
            className="pk-btn pk-btn-amber-brand"
            style={{ padding: '11px 20px', fontSize: 13.5 }}
            onClick={() => onOpenWizard(undefined)}
          >
            Crear Cuenta para mi Negocio →
          </button>
          <button
            type="button"
            className="pk-btn pk-btn-hero-outline"
            style={{ padding: '11px 18px', fontSize: 13.5 }}
            disabled={busy}
            onClick={onLaunchDemo}
          >
            {busy ? 'Abriendo Demo...' : 'Probar Demostración en Vivo (1 Clic)'}
          </button>
          <button
            type="button"
            className="pk-btn pk-btn-hero-outline"
            style={{ padding: '11px 18px', fontSize: 13.5 }}
            onClick={onGoToLogin}
          >
            Iniciar Sesión
          </button>
        </div>
      </div>

      <div className="pk-quote-card">
        <div>
          <div
            style={{
              fontSize: 11,
              textTransform: 'uppercase',
              letterSpacing: '0.07em',
              color: '#fde68a',
              fontWeight: 800,
            }}
          >
            Listo para operar hoy mismo
          </div>
          <div style={{ fontSize: 20, fontWeight: 800, margin: '6px 0 12px' }}>
            Todo lo que tu empresa y tu equipo necesitan
          </div>
          <div style={{ fontSize: 13, color: '#e2e8f0', lineHeight: 1.75 }}>
            <div>✓ Punto de Venta rápido, Cotizaciones y Facturación.</div>
            <div>✓ Inventario Multi-Bodega, Compras y Cuentas por Cobrar.</div>
            <div>✓ Mesas/Comandas, Taller, Hotelería y Báscula Camionera.</div>
            <div>✓ Usuarios por cargo: asigna qué servicios ve cada trabajador.</div>
          </div>
        </div>
        <button
          type="button"
          className="pk-btn pk-btn-emerald"
          style={{ width: '100%', marginTop: 16, padding: '11px 16px', fontSize: 13.5 }}
          onClick={() => onOpenWizard('comercio')}
        >
          Configurar mi Plan Ahora →
        </button>
      </div>
    </section>

    {businessPresets.length > 0 && (
      <section className="pk-card">
        <div className="pk-card-head" style={{ background: '#ffffff', padding: '15px 20px' }}>
          <div>
            <div className="pk-card-title" style={{ fontSize: 16.5 }}>
              Planes según tu Tipo de Negocio
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--pk-muted)', marginTop: 2 }}>
              Selecciona tu actividad para iniciar el asistente paso a paso con los módulos ideales preseleccionados.
            </div>
          </div>
          <button type="button" className="pk-btn pk-btn-primary pk-btn-sm" onClick={() => onOpenWizard(undefined)}>
            Armar Plan Personalizado
          </button>
        </div>
        <div className="pk-card-body">
          <div className="pk-plan-grid">
            {businessPresets.map((preset) => (
              <div key={preset.key} className="pk-plan-card">
                <div>
                  <div className="pk-row-between" style={{ marginBottom: 8 }}>
                    <span className="pk-badge pk-badge-blue">{preset.badge}</span>
                    <span
                      style={{
                        fontWeight: 900,
                        fontSize: 14.5,
                        color: 'var(--pk-primary)',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {formatCop(preset.baseMonthlyCop)}/mes
                    </span>
                  </div>
                  <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--pk-navy)', marginBottom: 6 }}>
                    {preset.name}
                  </div>
                  <p style={{ margin: 0, fontSize: 12.5, color: 'var(--pk-muted)', lineHeight: 1.5 }}>
                    {preset.description}
                  </p>
                </div>
                <button
                  type="button"
                  className="pk-btn pk-btn-outline pk-btn-sm"
                  style={{ width: '100%' }}
                  onClick={() => onOpenWizard(preset.key)}
                >
                  Elegir este Plan →
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>
    )}

    {catalog.length > 0 && (
      <section className="pk-card">
        <div className="pk-card-head" style={{ background: '#ffffff', padding: '15px 20px' }}>
          <div>
            <div className="pk-card-title" style={{ fontSize: 16.5 }}>
              Áreas y Módulos Disponibles en la Plataforma
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--pk-muted)', marginTop: 2 }}>
              Activa únicamente los centros operativos que requiere tu empresa y amplíalos cuando crezcas.
            </div>
          </div>
          <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" disabled={busy} onClick={onLaunchDemo}>
            Probarlos en Vivo en el Demo →
          </button>
        </div>
        <div className="pk-card-body">
          <div className="pk-plan-grid">
            {catalog.map((svc) => (
              <div key={svc.serviceKey} className="pk-plan-card">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                    <span
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 9,
                        background: '#eff6ff',
                        color: 'var(--pk-primary)',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <PkIcon name={svc.serviceKey} size={19} />
                    </span>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 14, color: 'var(--pk-navy)' }}>{svc.displayName}</div>
                      <span className="pk-badge pk-badge-slate">{svc.category}</span>
                    </div>
                  </div>
                  <p style={{ margin: '0 0 10px', fontSize: 12.5, color: 'var(--pk-muted)', lineHeight: 1.45 }}>
                    {svc.summary}
                  </p>
                  <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                    {(svc.modules || []).map((mod) => (
                      <span
                        key={mod.moduleKey}
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          background: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          color: '#334155',
                          padding: '3px 8px',
                          borderRadius: 6,
                        }}
                      >
                        {mod.displayName}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    )}
  </div>
);
