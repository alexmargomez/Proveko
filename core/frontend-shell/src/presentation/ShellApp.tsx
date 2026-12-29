import React, { useEffect, useState } from 'react';
import { usePlatform } from '@platform/ui-sdk';
import { clearRemoteBundleCache } from '../application/remoteBundleLoader';
import type { ClientAnnouncement } from '../domain/authModels';
import { RemoteServiceStage } from './components/RemoteServiceStage';
import { WorkstationBanners } from './components/WorkstationBanners';
import { useShellServices } from './context/ShellServicesContext';
import { ServiceContextHeader } from './layout/ServiceContextHeader';
import { SidebarMenu } from './layout/SidebarMenu';
import { TopModuleTabs } from './layout/TopModuleTabs';
import { PlatformAdminConsole } from './pages/admin/PlatformAdminConsole';
import { LandingAndAuth } from './pages/public/LandingAndAuth';
import { PlatformAdminLogin } from './pages/public/PlatformAdminLogin';
import { CompanyModulesPanel } from './pages/workstation/CompanyModulesPanel';
import { CompanyUsersPanel } from './pages/workstation/CompanyUsersPanel';
import { WorkstationHome } from './pages/workstation/WorkstationHome';

export const App: React.FC = () => {
  const {
    publicView,
    setPublicView,
    workstationView,
    isBootstrapping,
    token,
    plane,
    tenant,
    role,
    userProfile,
    impersonating,
    impersonationMode,
    impersonationReason,
    isDemo,
    logout,
    impersonateTenant,
    stopImpersonation,
    startDemoSession,
  } = usePlatform();
  const { adminRepo } = useShellServices();

  const [impersonatingWorkstation, setImpersonatingWorkstation] = useState<boolean>(
    () => typeof window !== 'undefined' && sessionStorage.getItem('pk_impersonating') === '1',
  );
  const [railPinned, setRailPinned] = useState<boolean>(() => localStorage.getItem('pk_rail_pinned') === '1');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [announcements, setAnnouncements] = useState<ClientAnnouncement[]>([]);

  const isAdminRoute =
    typeof window !== 'undefined' &&
    (window.location.pathname.startsWith('/consola-admin') || window.location.hostname.startsWith('admin.'));

  const isPlatformStaff = plane === 'platform' || role === 'superadmin' || role === 'platform_staff';
  const activeImpersonation = impersonating || impersonatingWorkstation;

  const setImpersonation = (active: boolean) => {
    setImpersonatingWorkstation(active);
    if (typeof window !== 'undefined') {
      if (active) {
        sessionStorage.setItem('pk_impersonating', '1');
      } else {
        sessionStorage.removeItem('pk_impersonating');
      }
    }
  };

  useEffect(() => {
    if (publicView !== 'app' || (!isBootstrapping && !isPlatformStaff)) {
      setImpersonation(false);
    }
  }, [publicView, isBootstrapping, isPlatformStaff]);

  const handleExitImpersonation = async () => {
    await stopImpersonation();
    setImpersonation(false);
  };

  const handleLogout = async () => {
    clearRemoteBundleCache();
    setImpersonation(false);
    setMobileMenuOpen(false);
    await logout();
  };

  const toggleRailPin = () => {
    setRailPinned((prev) => {
      const next = !prev;
      localStorage.setItem('pk_rail_pinned', next ? '1' : '0');
      return next;
    });
  };

  const hasActiveSession =
    Boolean(token || tenant) ||
    (typeof window !== 'undefined' && localStorage.getItem('pk_has_session') === '1');

  useEffect(() => {
    if (!hasActiveSession) {
      clearRemoteBundleCache();
      setAnnouncements([]);
      return;
    }
    if (!isPlatformStaff || activeImpersonation) {
      adminRepo
        .listClientAnnouncements()
        .then((items) => setAnnouncements(items))
        .catch(() => {});
    }
  }, [hasActiveSession, isPlatformStaff, activeImpersonation, adminRepo]);

  if (publicView !== 'app' || !hasActiveSession) {
    return isAdminRoute ? <PlatformAdminLogin /> : <LandingAndAuth />;
  }

  if (isBootstrapping && !tenant && !isPlatformStaff) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--pk-bg)', display: 'flex', flexDirection: 'column' }}>
        <header className="pk-topbar">
          <div className="pk-brand">
            <span className="pk-logo-box">PK</span>
            <div className="pk-brand-meta">
              <div className="pk-brand-title">
                <span>PROVEKO</span>
              </div>
              <div className="pk-brand-sub">Preparando estación empresarial</div>
            </div>
          </div>
        </header>
        <main className="pk-stage" style={{ maxWidth: 680, width: '100%', margin: '48px auto' }}>
          <div className="pk-card">
            <div className="pk-card-body" style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
              Cargando tu entorno empresarial...
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (isPlatformStaff && !activeImpersonation) {
    return (
      <PlatformAdminConsole
        onLogout={handleLogout}
        onStartSupport={async (targetTenantId, mode, reason, durationMinutes) => {
          await impersonateTenant(targetTenantId, { mode, reason, durationMinutes });
          setImpersonation(true);
        }}
      />
    );
  }

  return (
    <div className="pk-workstation-shell">
      <WorkstationBanners
        isPlatformStaff={isPlatformStaff}
        activeImpersonation={activeImpersonation}
        impersonationMode={impersonationMode}
        impersonationReason={impersonationReason}
        tenant={tenant}
        announcements={announcements}
        isDemo={isDemo}
        currentInternalRole={userProfile?.internalRole || 'admin_empresa'}
        onExitImpersonation={() => void handleExitImpersonation()}
        onDismissAnnouncement={(id) => setAnnouncements((prev) => prev.filter((x) => x.announcementId !== id))}
        onSwitchDemoRole={(nextRole) => void startDemoSession(nextRole)}
        onRegisterFromDemo={() => {
          void (async () => {
            await handleLogout();
            setPublicView('register');
          })();
        }}
      />

      <TopModuleTabs
        onOpenAdmin={() => void handleExitImpersonation()}
        onToggleMobileMenu={() => setMobileMenuOpen((v) => !v)}
      />

      <div className="pk-app-frame">
        {mobileMenuOpen && (
          <div className="pk-mobile-backdrop" aria-hidden="true" onClick={() => setMobileMenuOpen(false)} />
        )}
        <div className={`pk-rail-host ${railPinned ? 'pinned' : ''}`}>
          <SidebarMenu
            pinned={railPinned}
            mobileOpen={mobileMenuOpen}
            onCloseMobile={() => setMobileMenuOpen(false)}
            onTogglePin={toggleRailPin}
            onOpenSuperAdmin={isPlatformStaff ? () => void handleExitImpersonation() : undefined}
          />
        </div>
        <main className="pk-main">
          <ServiceContextHeader />
          {workstationView === 'home' && <WorkstationHome />}
          {workstationView === 'users' && <CompanyUsersPanel />}
          {workstationView === 'activate-modules' && <CompanyModulesPanel />}
          {workstationView === 'service' && (
            <div className="pk-stage">
              <RemoteServiceStage />
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
