import React, { useMemo, useState } from 'react';
import { formatCop, PkKpiRow, usePlatform } from '@platform/ui-sdk';
import { PkIcon } from '../../components/ServiceIcons';
import { buildWorkstationShortcuts } from './workstationShortcuts';

export const WorkstationHome: React.FC = () => {
  const {
    tenant,
    companyTenant,
    userProfile,
    isCompanyAdmin,
    catalog,
    hasService,
    hasModule,
    navigateTo,
    setWorkstationView,
  } = usePlatform();

  const [tab, setTab] = useState<'shortcuts' | 'overview'>('shortcuts');

  const shortcuts = useMemo(
    () => buildWorkstationShortcuts({ hasService, hasModule, isCompanyAdmin, navigateTo, setWorkstationView }),
    [hasService, hasModule, isCompanyAdmin, navigateTo, setWorkstationView]
  );

  const activeCatalogServices = catalog.filter((s) => hasService(s.serviceKey));
  const effPlan = companyTenant || tenant;

  const overviewKpis = isCompanyAdmin
    ? [
        { label: 'Áreas Habilitadas en tu Sesión', value: String(activeCatalogServices.length) },
        { label: 'Secciones Operativas Activas', value: String(tenant?.activeModules.length || 0) },
        { label: 'Cupo de Usuarios del Plan', value: `${effPlan?.maxUsersAllowed || 15} usuarios` },
        {
          label: 'Suscripción Mensual',
          value: effPlan?.monthlyCop ? `${formatCop(effPlan.monthlyCop)}/mes` : 'Activa',
          color: 'var(--pk-emerald)',
        },
      ]
    : [
        { label: 'Áreas Asignadas a tu Perfil', value: String(activeCatalogServices.length) },
        { label: 'Secciones Operativas Activas', value: String(tenant?.activeModules.length || 0) },
        { label: 'Estado Operativo', value: 'En Línea', color: 'var(--pk-emerald)' },
      ];

  return (
    <div>
      <div className="pk-ws-header">
        <div className="pk-ws-title-row">
          <h1 className="pk-ws-title">Inicio</h1>
          {isCompanyAdmin && (
            <div className="pk-row-actions">
              <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={() => setWorkstationView('users')}>
                <PkIcon name="users" size={15} />
                <span>Gestionar Usuarios y Roles</span>
              </button>
              <button type="button" className="pk-btn pk-btn-primary pk-btn-sm" onClick={() => setWorkstationView('activate-modules')}>
                <PkIcon name="modules" size={15} />
                <span>Activar Módulos</span>
              </button>
            </div>
          )}
        </div>
        <nav className="pk-folder-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'shortcuts'}
            className={`pk-folder-tab ${tab === 'shortcuts' ? 'active' : ''}`}
            onClick={() => setTab('shortcuts')}
          >
            Accesos directos
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'overview'}
            className={`pk-folder-tab ${tab === 'overview' ? 'active' : ''}`}
            onClick={() => setTab('overview')}
          >
            Resumen de áreas habilitadas
          </button>
        </nav>
      </div>

      <div className="pk-stage">
        {tab === 'shortcuts' && (
          <div className="pk-card">
            <div className="pk-card-head" style={{ background: '#ffffff' }}>
              <div>
                <div className="pk-card-title" style={{ fontSize: 16 }}>
                  Te damos la bienvenida{userProfile?.fullName ? `, ${userProfile.fullName}` : ''} — ¿Qué deseas hacer hoy?
                </div>
                <div style={{ fontSize: 12.5, color: 'var(--pk-muted)', marginTop: 2 }}>
                  Selecciona una herramienta para iniciar tu operación o pasa el cursor por el menú izquierdo para navegar entre secciones.
                </div>
              </div>
            </div>
            <div className="pk-card-body">
              <div className="pk-shortcut-grid">
                {shortcuts.map((sc) => (
                  <button key={sc.key} type="button" className="pk-shortcut-tile" onClick={sc.onClick}>
                    <span className="pk-shortcut-circle">
                      <PkIcon name={sc.icon} size={24} />
                    </span>
                    <span className="pk-shortcut-title">{sc.title}</span>
                    <span className="pk-shortcut-sub">{sc.sub}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {tab === 'overview' && (
          <>
            <PkKpiRow items={overviewKpis} />
            <div className="pk-card">
              <div className="pk-card-head">
                <div className="pk-card-title">Áreas Operativas Disponibles en tu Estación</div>
              </div>
              <div className="pk-card-body">
                <div className="pk-plan-grid">
                  {activeCatalogServices.map((svc) => (
                    <div key={svc.serviceKey} className="pk-plan-card">
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                          <span
                            style={{
                              width: 34,
                              height: 34,
                              borderRadius: 9,
                              background: '#eff6ff',
                              color: 'var(--pk-primary)',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <PkIcon name={svc.serviceKey} size={18} />
                          </span>
                          <div>
                            <div style={{ fontWeight: 800, fontSize: 14, color: 'var(--pk-navy)' }}>{svc.displayName}</div>
                            <span className="pk-badge pk-badge-slate">{svc.category}</span>
                          </div>
                        </div>
                        <p style={{ margin: '0 0 10px', fontSize: 12.5, color: 'var(--pk-muted)', lineHeight: 1.45 }}>
                          {svc.summary}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="pk-btn pk-btn-outline pk-btn-sm"
                        style={{ width: '100%' }}
                        onClick={() => navigateTo(svc.serviceKey)}
                      >
                        Abrir {svc.displayName} →
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
