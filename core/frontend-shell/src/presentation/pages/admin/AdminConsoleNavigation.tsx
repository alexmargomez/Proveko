import React from 'react';
import { PkIcon } from '../../components/ServiceIcons';

export type AdminSectionKey =
  | 'overview'
  | 'tenants'
  | 'requests'
  | 'catalog'
  | 'flags'
  | 'staff'
  | 'roles'
  | 'announcements'
  | 'health'
  | 'audit'
  | 'account';

export interface AdminNavEntry {
  readonly key: AdminSectionKey;
  readonly label: string;
  readonly subtitle: string;
  readonly icon: string;
  readonly group: 'principal' | 'comercial' | 'seguridad';
}

export function buildAdminNavEntries(hasPerm: (perm: string) => boolean): AdminNavEntry[] {
  const items: AdminNavEntry[] = [];
  if (hasPerm('empresas.ver')) {
    items.push(
      { key: 'overview', label: 'Panel Ejecutivo', subtitle: 'Métricas globales, MRR, accesos rápidos y actividad reciente', icon: 'home', group: 'principal' },
      { key: 'tenants', label: 'Empresas y Licencias', subtitle: 'Gobierno 360° por cliente: módulos 4 niveles, usuarios, cuotas, soporte y CSV', icon: 'building', group: 'principal' },
      { key: 'requests', label: 'Solicitudes de Módulos', subtitle: 'Historial de ampliaciones autogestionadas por empresas clientes', icon: 'inbox', group: 'principal' }
    );
  }
  if (hasPerm('catalogo.ver')) {
    items.push(
      { key: 'catalog', label: 'Catálogo y Precios', subtitle: 'Visibilidad en tienda, venta autoservicio y tarifas COP', icon: 'layers', group: 'comercial' },
      { key: 'flags', label: 'Feature Flags', subtitle: 'Activación progresiva de nuevas funciones global o por empresa piloto', icon: 'flag', group: 'comercial' }
    );
  }
  if (hasPerm('plataforma.anuncios') || hasPerm('empresas.ver')) {
    items.push({ key: 'announcements', label: 'Comunicados Globales', subtitle: 'Avisos operativos y alertas hacia las estaciones de clientes', icon: 'megaphone', group: 'comercial' });
  }
  if (hasPerm('plataforma.usuarios_ver')) {
    items.push({ key: 'staff', label: 'Personal Interno', subtitle: 'Operadores de soporte, operaciones, desarrollo, comercial y 2FA', icon: 'users', group: 'seguridad' });
  }
  if (hasPerm('plataforma.roles_gestionar') || hasPerm('plataforma.usuarios_ver')) {
    items.push({ key: 'roles', label: 'Roles y Permisos', subtitle: 'Matriz interactiva de switches por rol interno de plataforma', icon: 'shield', group: 'seguridad' });
  }
  if (hasPerm('plataforma.salud_servicios')) {
    items.push({ key: 'health', label: 'Salud de Servicios', subtitle: 'Estado en vivo y latencia de los microservicios registrados', icon: 'activity', group: 'seguridad' });
  }
  if (hasPerm('auditoria.ver')) {
    items.push({ key: 'audit', label: 'Bitácora de Auditoría', subtitle: 'Registro inmutable de acciones administrativas y exportaciones', icon: 'audit', group: 'seguridad' });
  }
  items.push({ key: 'account', label: 'Mi Cuenta y 2FA', subtitle: 'Configuración personal de doble factor TOTP y contraseña corporativa', icon: 'key', group: 'seguridad' });
  return items;
}

interface AdminConsoleSidebarProps {
  readonly navItems: readonly AdminNavEntry[];
  readonly activeSection: AdminSectionKey;
  readonly railPinned: boolean;
  readonly mobileMenuOpen: boolean;
  readonly onSelectSection: (section: AdminSectionKey) => void;
  readonly onTogglePin: () => void;
  readonly onCloseMobile: () => void;
}

export const AdminConsoleSidebar: React.FC<AdminConsoleSidebarProps> = ({
  navItems,
  activeSection,
  railPinned,
  mobileMenuOpen,
  onSelectSection,
  onTogglePin,
  onCloseMobile,
}) => {
  const renderGroup = (group: AdminNavEntry['group'], title: string) => {
    const groupItems = navItems.filter((i) => i.group === group);
    if (groupItems.length === 0) return null;
    return (
      <>
        <div className="pk-rail-section-label">{title}</div>
        {groupItems.map((item) => {
          const isCurrent = activeSection === item.key;
          return (
            <button
              key={item.key}
              type="button"
              className={`pk-rail-item ${isCurrent ? 'active' : ''}`}
              aria-current={isCurrent ? 'page' : undefined}
              title={item.label}
              onClick={() => {
                onSelectSection(item.key);
                onCloseMobile();
              }}
            >
              <span className="pk-rail-icon">
                <PkIcon name={item.icon} size={20} />
              </span>
              <span className="pk-rail-label">{item.label}</span>
            </button>
          );
        })}
      </>
    );
  };

  return (
    <div className={`pk-rail-host ${railPinned ? 'pinned' : ''}`}>
      <aside
        className={`pk-rail-sidebar ${railPinned ? 'pinned' : ''} ${mobileMenuOpen ? 'mobile-open' : ''}`}
        aria-label="Menú lateral de administración de plataforma"
      >
        <div className="pk-rail-header">
          <span className="pk-rail-header-title">Menú Plataforma</span>
          <button
            type="button"
            className={`pk-rail-pin-btn ${railPinned ? 'active' : ''}`}
            onClick={onTogglePin}
            aria-pressed={railPinned}
            title={railPinned ? 'Contraer menú lateral' : 'Fijar menú lateral abierto'}
          >
            <PkIcon name="pin" size={15} />
          </button>
          <button type="button" className="pk-rail-close-btn" aria-label="Cerrar menú lateral" onClick={onCloseMobile}>
            ✕
          </button>
        </div>

        {renderGroup('principal', 'Operación Clientes')}
        <div className="pk-rail-divider" />
        {renderGroup('comercial', 'Catálogo y Gobierno')}
        <div className="pk-rail-divider" />
        {renderGroup('seguridad', 'Personal y Seguridad')}
      </aside>
    </div>
  );
};
