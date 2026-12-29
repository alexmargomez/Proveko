import React, { useMemo, useState, useRef, useEffect } from 'react';
import { PkSimpleSelect, useLicensing, useNavigation, useSession } from '@platform/ui-sdk';
import { PkIcon } from '../components/ServiceIcons';
import { TopbarOmnibox } from './TopbarOmnibox';

export { ServiceContextHeader } from './ServiceContextHeader';

const QUICK_ACTIONS_CATALOG: ReadonlyArray<{ label: string; serviceKey: string; moduleKey?: string; icon: string }> = [
  { label: 'Nueva Venta / Factura POS', serviceKey: 'ms-facturacion', moduleKey: 'pos_mostrador', icon: 'ms-facturacion' },
  { label: 'Nueva Cotización Comercial', serviceKey: 'ms-facturacion', moduleKey: 'cotizaciones', icon: 'ms-facturacion' },
  { label: 'Crear Cliente o Tercero', serviceKey: 'ms-clientes', moduleKey: 'directorio_clientes', icon: 'ms-clientes' },
  { label: 'Crear Producto o Existencia', serviceKey: 'ms-inventario', icon: 'ms-inventario' },
  { label: 'Registrar Compra a Proveedor', serviceKey: 'ms-compras', icon: 'ms-compras' },
  { label: 'Recibo o Movimiento de Caja', serviceKey: 'ms-caja', icon: 'ms-caja' },
  { label: 'Tomar Comanda / Mesa', serviceKey: 'ms-comandas', icon: 'ms-comandas' },
  { label: 'Nueva Orden de Taller', serviceKey: 'ms-taller', icon: 'ms-taller' },
  { label: 'Reserva o Check-In Hotel', serviceKey: 'ms-hoteleria', icon: 'ms-hoteleria' },
  { label: 'Pesaje en Báscula Camionera', serviceKey: 'ms-bascula', icon: 'ms-bascula' },
];

export const TopModuleTabs: React.FC<{
  onOpenAdmin: () => void;
  onToggleMobileMenu?: () => void;
}> = ({ onOpenAdmin, onToggleMobileMenu }) => {
  const {
    tenant,
    tenantsList,
    username,
    userProfile,
    role,
    isCompanyAdmin,
    roleTemplates,
    logout,
    impersonateTenant,
  } = useSession();
  const { hasService, hasModule } = useLicensing();
  const { setWorkstationView, navigateTo } = useNavigation();

  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const createRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (ev: MouseEvent) => {
      const target = ev.target as Node;
      if (createRef.current && !createRef.current.contains(target)) setQuickCreateOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
    };
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        setQuickCreateOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const quickActions = useMemo(
    () => QUICK_ACTIONS_CATALOG.filter((a) => hasService(a.serviceKey) && (!a.moduleKey || hasModule(a.moduleKey))),
    [hasModule, hasService]
  );

  const initials = useMemo(() => {
    const src = (userProfile?.fullName || username || 'PK').trim();
    const parts = src.split(/\s+/).filter(Boolean);
    return parts.length >= 2 ? (parts[0][0] + parts[1][0]).toUpperCase() : src.slice(0, 2).toUpperCase();
  }, [userProfile?.fullName, username]);

  const roleBadgeLabel = useMemo(() => {
    if (role === 'superadmin') return 'SuperAdmin Global';
    const ir = userProfile?.internalRole || 'admin_empresa';
    const found = roleTemplates.find((t) => t.roleKey === ir);
    return found ? found.displayName : ir === 'admin_empresa' ? 'Administrador General' : ir;
  }, [role, roleTemplates, userProfile?.internalRole]);

  const activeTenants = tenantsList.filter((t) => t.status !== 'SUSPENDED');

  return (
    <header className="pk-topbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
        {onToggleMobileMenu && (
          <button
            type="button"
            className="pk-mobile-menu-btn"
            aria-label="Abrir menú de navegación"
            onClick={onToggleMobileMenu}
          >
            <PkIcon name="menu" size={19} />
          </button>
        )}
        <button
          type="button"
          className="pk-brand"
          style={{ cursor: 'pointer' }}
          onClick={() => setWorkstationView('home')}
          title="Ir a Inicio"
        >
          <span className="pk-logo-box">PK</span>
          <div className="pk-brand-meta">
            <div className="pk-brand-title">
              <span>PROVEKO</span>
              {tenant && (
                <>
                  <span style={{ color: '#cbd5e1', fontWeight: 400 }}>|</span>
                  <span style={{ color: '#0f172a', fontWeight: 700, fontSize: 14 }}>{tenant.companyName}</span>
                </>
              )}
            </div>
            {tenant && (
              <div className="pk-brand-sub">
                NIT {tenant.nit} · {roleBadgeLabel}
              </div>
            )}
          </div>
        </button>
      </div>

      <TopbarOmnibox />

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
        {role === 'superadmin' && activeTenants.length > 1 && (
          <div className="pk-hide-mobile" style={{ minWidth: 220, maxWidth: 260 }}>
            <PkSimpleSelect
              ariaLabel="Cambiar empresa activa"
              compact
              value={tenant?.tenantId || ''}
              onChange={(nextTenantId) => {
                if (nextTenantId && nextTenantId !== tenant?.tenantId) void impersonateTenant(nextTenantId);
              }}
              options={activeTenants.map((t) => ({
                value: t.tenantId,
                label: t.companyName,
                sublabel: `NIT ${t.nit}`,
              }))}
            />
          </div>
        )}

        {(quickActions.length > 0 || isCompanyAdmin) && (
          <div style={{ position: 'relative' }} ref={createRef}>
            <button
              type="button"
              className="pk-btn pk-btn-primary pk-btn-sm"
              aria-haspopup="menu"
              aria-expanded={quickCreateOpen}
              style={{ height: 34, padding: '0 12px', borderRadius: 8 }}
              onClick={() => setQuickCreateOpen((v) => !v)}
            >
              <PkIcon name="plus" size={15} />
              <span>Crear</span>
              <span style={{ fontSize: 10, marginLeft: 2 }}>▾</span>
            </button>
            {quickCreateOpen && (
              <div className="pk-dropdown-menu" role="menu">
                <div style={{ padding: '4px 10px 6px', fontSize: 10.5, fontWeight: 800, color: '#64748b', textTransform: 'uppercase' }}>
                  Creación Rápida
                </div>
                {quickActions.map((act) => (
                  <button
                    key={act.label}
                    type="button"
                    role="menuitem"
                    className="pk-dropdown-item"
                    onClick={() => {
                      navigateTo(act.serviceKey, act.moduleKey);
                      setQuickCreateOpen(false);
                    }}
                  >
                    <span style={{ color: 'var(--pk-primary)', display: 'inline-flex' }}>
                      <PkIcon name={act.icon} size={16} />
                    </span>
                    <span>{act.label}</span>
                  </button>
                ))}
                {isCompanyAdmin && (
                  <>
                    <div style={{ height: 1, background: '#e2e8f0', margin: '4px 6px' }} />
                    <button
                      type="button"
                      role="menuitem"
                      className="pk-dropdown-item"
                      onClick={() => {
                        setWorkstationView('users');
                        setQuickCreateOpen(false);
                      }}
                    >
                      <span style={{ color: 'var(--pk-emerald)', display: 'inline-flex' }}>
                        <PkIcon name="users" size={16} />
                      </span>
                      <span>Crear Usuario / Empleado</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {isCompanyAdmin && (
          <button
            type="button"
            className="pk-btn pk-btn-outline pk-btn-sm pk-hide-mobile"
            style={{ height: 34, padding: '0 10px' }}
            title="Configuración de Usuarios y Servicios por Empleado"
            onClick={() => setWorkstationView('users')}
          >
            <PkIcon name="users" size={16} />
            <span>Usuarios</span>
          </button>
        )}

        {role === 'superadmin' && (
          <button
            type="button"
            className="pk-btn pk-btn-outline pk-btn-sm pk-hide-mobile"
            style={{ height: 34 }}
            onClick={onOpenAdmin}
          >
            Panel Corporativo
          </button>
        )}

        <div style={{ position: 'relative' }} ref={profileRef}>
          <button
            type="button"
            className="pk-avatar-btn"
            aria-haspopup="menu"
            aria-expanded={profileOpen}
            title={`${userProfile?.fullName || username} (${roleBadgeLabel})`}
            onClick={() => setProfileOpen((v) => !v)}
          >
            {initials}
          </button>
          {profileOpen && (
            <div className="pk-dropdown-menu" role="menu" style={{ minWidth: 260 }}>
              <div style={{ padding: '8px 12px', borderBottom: '1px solid #e2e8f0', marginBottom: 4 }}>
                <div style={{ fontWeight: 800, fontSize: 13, color: '#0f172a' }}>
                  {userProfile?.fullName || username}
                </div>
                <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 2 }}>{username}</div>
                <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                  <span className="pk-badge pk-badge-blue">{roleBadgeLabel}</span>
                  <span className="pk-badge pk-badge-emerald">Entorno Empresarial</span>
                </div>
              </div>
              {isCompanyAdmin && (
                <>
                  <button
                    type="button"
                    role="menuitem"
                    className="pk-dropdown-item"
                    onClick={() => {
                      setWorkstationView('users');
                      setProfileOpen(false);
                    }}
                  >
                    <PkIcon name="users" size={16} />
                    <span>Usuarios y Permisos por Rol</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="pk-dropdown-item"
                    onClick={() => {
                      setWorkstationView('activate-modules');
                      setProfileOpen(false);
                    }}
                  >
                    <PkIcon name="modules" size={16} />
                    <span>Activar Módulos y Planes</span>
                  </button>
                </>
              )}
              <button
                type="button"
                role="menuitem"
                className="pk-dropdown-item"
                style={{ color: 'var(--pk-rose)' }}
                onClick={() => {
                  setProfileOpen(false);
                  void logout();
                }}
              >
                <span>Cerrar Sesión</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
