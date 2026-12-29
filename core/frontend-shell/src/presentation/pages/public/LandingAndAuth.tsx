import React, { useState } from 'react';
import { useAsyncAction, usePlatform } from '@platform/ui-sdk';
import { useShellServices } from '../../context/ShellServicesContext';
import { LandingHeroSection } from './LandingHeroSection';
import { RegistrationWizard } from './RegistrationWizard';

export const LandingAndAuth: React.FC = () => {
  const {
    publicView,
    setPublicView,
    token,
    tenant,
    catalog,
    businessPresets,
    loginWithToken,
    startDemoSession,
    toast,
  } = usePlatform();
  const { coreRepo } = useShellServices();
  const { busy, run } = useAsyncAction();
  const isAuthenticated = Boolean(token || tenant);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [selectedPresetForWizard, setSelectedPresetForWizard] = useState<string | undefined>(undefined);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const res = await coreRepo.loginCompany(username, password);
      loginWithToken(res.token || '', res.role || 'cliente', res.username || username, res.tenant || null, {
        fullName: res.fullName,
        internalRole: res.internalRole,
        isCompanyAdmin: res.isCompanyAdmin,
        isDemo: res.isDemo,
        companyTenant: res.companyTenant || res.tenant || null,
      });
      toast(`Sesión iniciada como ${res.fullName || res.username || username}`);
    });
  };

  const handleLaunchDemo = (rolePreview = 'admin_empresa') => {
    void run(async () => {
      await startDemoSession(rolePreview);
      toast('Modo Demostración Activo — Explora todas las áreas libremente');
    });
  };

  const openWizardWithPreset = (presetKey?: string) => {
    setSelectedPresetForWizard(presetKey);
    setPublicView('register');
  };

  const activeAuthMode = publicView === 'register' ? 'register' : publicView === 'login' ? 'login' : 'showcase';

  return (
    <div style={{ minHeight: '100vh', background: 'var(--pk-bg)', display: 'flex', flexDirection: 'column' }}>
      <header className="pk-topbar">
        <button type="button" className="pk-brand" style={{ cursor: 'pointer' }} onClick={() => setPublicView('landing')}>
          <span className="pk-logo-box">PK</span>
          <div className="pk-brand-meta">
            <div className="pk-brand-title">
              <span>PROVEKO</span>
              <span className="pk-hide-xs" style={{ color: '#cbd5e1', fontWeight: 400 }}>|</span>
              <span className="pk-hide-xs" style={{ color: 'var(--pk-primary)', fontWeight: 700, fontSize: 13.5 }}>
                {activeAuthMode === 'showcase'
                  ? 'Soluciones para tu Empresa'
                  : activeAuthMode === 'register'
                  ? 'Configura tu Empresa'
                  : 'Iniciar Sesión'}
              </span>
            </div>
            <div className="pk-brand-sub">Sistema Integrado de Ventas, Inventario, Operaciones y Finanzas</div>
          </div>
        </button>

        <nav className="pk-surface-tabs" aria-label="Navegación principal pública">
          <button
            type="button"
            className={`pk-surface-tab ${activeAuthMode === 'showcase' ? 'active' : ''}`}
            onClick={() => setPublicView('landing')}
          >
            <span>Muestra de la Plataforma</span>
          </button>
          <button
            type="button"
            className={`pk-surface-tab ${activeAuthMode === 'login' || activeAuthMode === 'register' ? 'active' : ''}`}
            onClick={() => setPublicView(activeAuthMode === 'register' ? 'register' : 'login')}
          >
            <span>Login / Registra tu Negocio</span>
          </button>
          <button
            type="button"
            className="pk-surface-tab"
            disabled={busy}
            onClick={() => {
              if (isAuthenticated) {
                setPublicView('app');
              } else {
                handleLaunchDemo('admin_empresa');
              }
            }}
          >
            <span>{isAuthenticated ? 'Volver a mi Estación' : 'Demo en Vivo'}</span>
          </button>
        </nav>

        <div className="pk-row-actions pk-hide-mobile">
          {isAuthenticated ? (
            <button type="button" className="pk-btn pk-btn-primary pk-btn-sm" onClick={() => setPublicView('app')}>
              Ir a mi Estación Activa →
            </button>
          ) : (
            <>
              <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={() => setPublicView('login')}>
                Iniciar Sesión
              </button>
              <button type="button" className="pk-btn pk-btn-primary pk-btn-sm" onClick={() => openWizardWithPreset(undefined)}>
                Crear Cuenta para mi Negocio
              </button>
            </>
          )}
        </div>
      </header>

      <main className="pk-public-container" style={{ flex: 1 }}>
        {publicView === 'landing' && (
          <LandingHeroSection
            busy={busy}
            businessPresets={businessPresets}
            catalog={catalog}
            onOpenWizard={openWizardWithPreset}
            onLaunchDemo={() => handleLaunchDemo('admin_empresa')}
            onGoToLogin={() => setPublicView('login')}
          />
        )}

        {(publicView === 'login' || publicView === 'register' || (publicView === 'app' && !isAuthenticated)) && (
          <div className="pk-stack">
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginBottom: 4 }}>
              <button
                type="button"
                className={`pk-btn ${publicView !== 'register' ? 'pk-btn-primary' : 'pk-btn-outline'}`}
                onClick={() => setPublicView('login')}
              >
                Iniciar Sesión en mi Empresa
              </button>
              <button
                type="button"
                className={`pk-btn ${publicView === 'register' ? 'pk-btn-primary' : 'pk-btn-outline'}`}
                onClick={() => openWizardWithPreset(undefined)}
              >
                Crear Cuenta Paso a Paso
              </button>
            </div>

            {publicView === 'register' ? (
              <RegistrationWizard
                initialPresetKey={selectedPresetForWizard}
                onSwitchToLogin={() => setPublicView('login')}
              />
            ) : (
              <div className="pk-card" style={{ maxWidth: 450, width: '100%', margin: '8px auto 0' }}>
                <div className="pk-card-head" style={{ background: '#ffffff', padding: '16px 20px' }}>
                  <div>
                    <div className="pk-card-title" style={{ fontSize: 17 }}>Iniciar Sesión</div>
                    <div style={{ fontSize: 12, color: 'var(--pk-muted)', marginTop: 2 }}>
                      Ingresa con tu cuenta de administrador o de trabajador asignado
                    </div>
                  </div>
                </div>
                <div className="pk-card-body" style={{ padding: 20 }}>
                  <form onSubmit={handleLogin} className="pk-stack">
                    <div className="pk-field">
                      <label htmlFor="pk-login-user">Usuario o Correo Electrónico</label>
                      <input
                        id="pk-login-user"
                        type="text"
                        required
                        autoComplete="username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="usuario@empresa.co"
                      />
                    </div>
                    <div className="pk-field">
                      <label htmlFor="pk-login-pass">Contraseña</label>
                      <input
                        id="pk-login-pass"
                        type="password"
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                      />
                    </div>
                    <button
                      type="submit"
                      className="pk-btn pk-btn-primary"
                      disabled={busy}
                      style={{ width: '100%', padding: '11px', marginTop: 4, fontSize: 13.5 }}
                    >
                      {busy ? 'Validando acceso...' : 'Entrar al Sistema'}
                    </button>
                  </form>

                  <div
                    style={{
                      marginTop: 16,
                      paddingTop: 14,
                      borderTop: '1px solid var(--pk-border)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <button
                      type="button"
                      className="pk-btn pk-btn-outline"
                      style={{ width: '100%' }}
                      disabled={busy}
                      onClick={() => handleLaunchDemo('admin_empresa')}
                    >
                      Explorar Demostración en Vivo sin Registro
                    </button>
                    <div className="pk-row-between" style={{ fontSize: 12.5, paddingTop: 4 }}>
                      <span style={{ color: 'var(--pk-muted)' }}>¿Aún no registras tu empresa?</span>
                      <button
                        type="button"
                        className="pk-btn pk-btn-outline pk-btn-sm"
                        onClick={() => openWizardWithPreset(undefined)}
                      >
                        Crear Cuenta →
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};
