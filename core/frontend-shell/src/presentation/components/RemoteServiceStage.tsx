import React, { useEffect, useState } from 'react';
import { usePlatform } from '@platform/ui-sdk';
import {
  getCachedRemoteComponent,
  invalidateRemoteComponent,
  loadRemoteServiceComponent,
} from '../../application/remoteBundleLoader';
import { useShellServices } from '../context/ShellServicesContext';
import { RemoteErrorBoundary } from './RemoteErrorBoundary';

export const RemoteServiceStage: React.FC = () => {
  const {
    activeServiceKey,
    catalog,
    tenant,
    username,
    role,
    userProfile,
    isCompanyAdmin,
    hasModule,
    setWorkstationView,
    refreshBootstrap,
  } = usePlatform();
  const { coreRepo } = useShellServices();

  const [RemoteView, setRemoteView] = useState<React.ComponentType | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [attempt, setAttempt] = useState<number>(0);

  const svc = catalog.find((item) => item.serviceKey === activeServiceKey);
  const enabledModules = (svc?.modules || []).filter((m) => hasModule(m.moduleKey));

  useEffect(() => {
    if (!svc || enabledModules.length === 0) return;

    const cached = attempt === 0 ? getCachedRemoteComponent(svc) : null;
    if (cached) {
      setRemoteView(() => cached);
      setErrorMsg('');
      return;
    }

    let cancelled = false;
    setLoading(true);
    setErrorMsg('');

    void (async () => {
      try {
        const Comp = await loadRemoteServiceComponent(coreRepo, svc, attempt);
        if (!cancelled) {
          setRemoteView(() => Comp);
          if (attempt > 0) setAttempt(0);
        }
      } catch (err) {
        if (!cancelled) {
          setRemoteView(null);
          setErrorMsg(err instanceof Error ? err.message : 'Servicio remoto no disponible');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [svc, enabledModules.length, coreRepo, attempt]);

  const handleRetryRemote = () => {
    void (async () => {
      if (svc) invalidateRemoteComponent(svc);
      await refreshBootstrap();
      setAttempt((n) => n + 1);
    })();
  };

  if (!svc) {
    return (
      <div className="pk-card">
        <div className="pk-card-body">Selecciona un área activa en el menú lateral para comenzar.</div>
      </div>
    );
  }

  if (enabledModules.length === 0) {
    return (
      <div className="pk-card">
        <div className="pk-card-head">
          <div className="pk-card-title">{svc.displayName} — Sin Secciones Habilitadas</div>
          {isCompanyAdmin && (
            <button
              type="button"
              className="pk-btn pk-btn-primary pk-btn-sm"
              onClick={() => setWorkstationView('activate-modules')}
            >
              Activar Secciones
            </button>
          )}
        </div>
        <div className="pk-card-body" style={{ color: 'var(--pk-muted)' }}>
          Tu perfil actual no cuenta con secciones habilitadas dentro de {svc.displayName}. Solicita al administrador de
          tu empresa asignar los permisos correspondientes o activa módulos adicionales.
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="pk-card">
        <div className="pk-card-body">Cargando módulo {svc.displayName}...</div>
      </div>
    );
  }

  if (errorMsg || !RemoteView) {
    return (
      <div className="pk-card">
        <div className="pk-card-head">
          <div className="pk-card-title">{svc.displayName} — Área Temporalmente No Disponible</div>
          <button type="button" className="pk-btn pk-btn-primary pk-btn-sm" onClick={handleRetryRemote}>
            Reintentar Conexión
          </button>
        </div>
        <div className="pk-card-body" style={{ color: 'var(--pk-muted)' }}>
          {errorMsg || 'Verifica la conectividad del servicio y vuelve a intentarlo.'}
        </div>
      </div>
    );
  }

  const stageKey = `${svc.serviceKey}:${tenant?.tenantId || 'none'}:${userProfile?.userId || username}:${userProfile?.internalRole || role}`;
  return (
    <RemoteErrorBoundary serviceTitle={svc.displayName} resetKey={stageKey} onRetry={handleRetryRemote}>
      <RemoteView key={stageKey} />
    </RemoteErrorBoundary>
  );
};
