import React, { useMemo, useRef, useEffect, useState } from 'react';
import { useLicensing, useNavigation, useSession } from '@platform/ui-sdk';
import { PkIcon } from '../components/ServiceIcons';

export const TopbarOmnibox: React.FC = () => {
  const { isCompanyAdmin } = useSession();
  const { catalog, hasService, hasModule } = useLicensing();
  const { setWorkstationView, navigateTo } = useNavigation();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onDocClick = (ev: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(ev.target as Node)) setSearchOpen(false);
    };
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setSearchOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const searchItems = useMemo(() => {
    const list: { id: string; title: string; subtitle: string; icon: string; run: () => void }[] = [
      {
        id: 'nav-home',
        title: 'Inicio y Accesos Directos',
        subtitle: 'Panel principal de bienvenida',
        icon: 'home',
        run: () => setWorkstationView('home'),
      },
    ];
    for (const svc of catalog) {
      if (!hasService(svc.serviceKey)) continue;
      list.push({
        id: `svc-${svc.serviceKey}`,
        title: svc.displayName,
        subtitle: svc.summary,
        icon: svc.serviceKey,
        run: () => navigateTo(svc.serviceKey),
      });
      for (const mod of svc.modules || []) {
        if (!hasModule(mod.moduleKey)) continue;
        list.push({
          id: `mod-${svc.serviceKey}-${mod.moduleKey}`,
          title: mod.displayName,
          subtitle: `${svc.displayName} · ${mod.summary}`,
          icon: svc.serviceKey,
          run: () => navigateTo(svc.serviceKey, mod.moduleKey),
        });
      }
    }
    if (isCompanyAdmin) {
      list.push(
        {
          id: 'cfg-users',
          title: 'Usuarios, Roles y Servicios por Empleado',
          subtitle: 'Configuración de accesos internos de tu empresa',
          icon: 'users',
          run: () => setWorkstationView('users'),
        },
        {
          id: 'cfg-modules',
          title: 'Activar Módulos y Ampliar Plan',
          subtitle: 'Habilita nuevas áreas operativas en 1 clic',
          icon: 'modules',
          run: () => setWorkstationView('activate-modules'),
        }
      );
    }
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list.slice(0, 8);
    return list
      .filter((it) => it.title.toLowerCase().includes(q) || it.subtitle.toLowerCase().includes(q))
      .slice(0, 10);
  }, [catalog, hasModule, hasService, isCompanyAdmin, navigateTo, searchQuery, setWorkstationView]);

  return (
    <div className="pk-omnibox-wrap" ref={searchRef}>
      <span
        style={{
          position: 'absolute',
          left: 11,
          top: '50%',
          transform: 'translateY(-50%)',
          color: '#64748b',
          display: 'inline-flex',
        }}
      >
        <PkIcon name="search" size={16} />
      </span>
      <input
        type="search"
        className="pk-omnibox-input"
        placeholder="Buscar área, módulo o herramienta..."
        aria-label="Buscar en la plataforma"
        value={searchQuery}
        onFocus={() => setSearchOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && searchItems.length > 0) {
            e.preventDefault();
            searchItems[0].run();
            setSearchOpen(false);
            setSearchQuery('');
          }
        }}
        onChange={(e) => {
          setSearchQuery(e.target.value);
          setSearchOpen(true);
        }}
      />
      {searchOpen && (
        <div className="pk-omnibox-dropdown">
          {searchItems.length === 0 ? (
            <div style={{ padding: '10px 12px', fontSize: 12.5, color: 'var(--pk-muted)' }}>
              No se encontraron áreas o herramientas para «{searchQuery}»
            </div>
          ) : (
            searchItems.map((it) => (
              <button
                key={it.id}
                type="button"
                className="pk-dropdown-item"
                onClick={() => {
                  it.run();
                  setSearchOpen(false);
                  setSearchQuery('');
                }}
              >
                <span style={{ color: 'var(--pk-primary)', display: 'inline-flex' }}>
                  <PkIcon name={it.icon} size={17} />
                </span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 12.5 }}>{it.title}</div>
                  <div style={{ fontSize: 11, color: '#64748b', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {it.subtitle}
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
};
