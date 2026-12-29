import { useCallback, useEffect, useMemo, useState } from 'react';
import { TenantSummary, TenantUserRecord, useAsyncAction, usePlatform } from '@platform/ui-sdk';
import type { CreateTenantAdminPayload, ExportJobSummary, TenantMeta } from '../../../domain/adminModels';
import { generateSecurePassword } from '../../../domain/authModels';
import {
  cascadeToggleFeature,
  cascadeToggleModule,
  cascadeToggleService,
  cascadeToggleSubmodule,
  LicensingDraft,
} from '../../../domain/licensingCascade';
import { useShellServices } from '../../context/ShellServicesContext';

export function useAdminTenants360(params: {
  focusTenantId?: string;
  createModalRequested?: boolean;
  onConsumeCreateModal?: () => void;
}) {
  const { focusTenantId, createModalRequested, onConsumeCreateModal } = params;
  const { catalog, roleTemplates, hasPlatformPermission, requireDataReason, refreshBootstrap, toast } = usePlatform();
  const { adminRepo } = useShellServices();
  const { busy, run } = useAsyncAction();

  const [tenants, setTenants] = useState<TenantSummary[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'SUSPENDED' | 'MAINT'>('ALL');
  const [selectedId, setSelectedId] = useState('');
  const [detailTab, setDetailTab] = useState<'general' | 'licenses' | 'users' | 'support' | 'exports'>('general');

  const [tenantUsers, setTenantUsers] = useState<TenantUserRecord[]>([]);
  const [exportJobs, setExportJobs] = useState<ExportJobSummary[]>([]);
  const [meta, setMeta] = useState<TenantMeta>({ tenantId: '', billingNotes: '', supportTier: 'STANDARD', accountManager: '' });

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createForm, setCreateForm] = useState<CreateTenantAdminPayload>({
    companyName: '',
    nit: '',
    adminFullName: '',
    adminUsername: '',
    password: generateSecurePassword(),
    businessPreset: 'comercio',
  });

  const [paymentStatus, setPaymentStatus] = useState('ACTIVA_VERIFICADA');
  const [quotaMaxUsers, setQuotaMaxUsers] = useState(15);
  const [quotaCustomCop, setQuotaCustomCop] = useState(0);
  const [maintMode, setMaintMode] = useState(false);
  const [maintMsg, setMaintMsg] = useState('');

  const [licensing, setLicensing] = useState<LicensingDraft>({
    services: [],
    modules: [],
    submodules: [],
    features: [],
  });

  const loadTenants = useCallback(async () => {
    const list = await adminRepo.listTenants();
    setTenants(list);
    setSelectedId((prev) => {
      if (focusTenantId && list.some((t) => t.tenantId === focusTenantId)) return focusTenantId;
      if (prev && list.some((t) => t.tenantId === prev)) return prev;
      return list[0]?.tenantId || '';
    });
  }, [adminRepo, focusTenantId]);

  useEffect(() => {
    void loadTenants();
  }, [loadTenants]);

  useEffect(() => {
    if (focusTenantId) setSelectedId(focusTenantId);
  }, [focusTenantId]);

  useEffect(() => {
    if (createModalRequested) {
      setCreateForm((prev) => ({ ...prev, password: generateSecurePassword() }));
      setShowCreateModal(true);
      onConsumeCreateModal?.();
    }
  }, [createModalRequested, onConsumeCreateModal]);

  const selected = useMemo(() => tenants.find((t) => t.tenantId === selectedId) || null, [tenants, selectedId]);

  const loadTenantDetails = useCallback(
    async (t: TenantSummary) => {
      setPaymentStatus(t.paymentStatus || 'ACTIVA_VERIFICADA');
      setQuotaMaxUsers(t.maxUsersAllowed || 15);
      setQuotaCustomCop(t.customMonthlyCop || 0);
      setMaintMode(Boolean(t.maintenanceMode));
      setMaintMsg(t.maintenanceMessage || '');
      setLicensing({
        services: [...(t.activeServices || [])],
        modules: [...(t.activeModules || [])],
        submodules: [...(t.activeSubmodules || [])],
        features: [...(t.activeFeatures || [])],
      });

      const [usersRes, metaRes, exportsRes] = await Promise.all([
        hasPlatformPermission('usuarios_cliente.ver')
          ? adminRepo.listTenantUsers(t.tenantId).catch(() => [])
          : Promise.resolve([]),
        adminRepo.getTenantMetadata(t.tenantId).catch(() => null),
        hasPlatformPermission('datos_negocio.exportar_csv')
          ? adminRepo.listTenantExports(t.tenantId).catch(() => [])
          : Promise.resolve([]),
      ]);
      if (hasPlatformPermission('usuarios_cliente.ver')) setTenantUsers(usersRes);
      setMeta(metaRes || { tenantId: t.tenantId, billingNotes: '', supportTier: 'STANDARD', accountManager: '' });
      if (hasPlatformPermission('datos_negocio.exportar_csv')) setExportJobs(exportsRes);
    },
    [adminRepo, hasPlatformPermission]
  );

  useEffect(() => {
    if (selected) void loadTenantDetails(selected);
  }, [selected, loadTenantDetails]);

  const filteredTenants = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tenants.filter((t) => {
      if (statusFilter === 'ACTIVE' && t.status === 'SUSPENDED') return false;
      if (statusFilter === 'SUSPENDED' && t.status !== 'SUSPENDED') return false;
      if (statusFilter === 'MAINT' && !t.maintenanceMode) return false;
      if (!q) return true;
      return (
        t.companyName.toLowerCase().includes(q) ||
        t.nit.toLowerCase().includes(q) ||
        t.tenantId.toLowerCase().includes(q) ||
        (t.adminUsername || '').toLowerCase().includes(q)
      );
    });
  }, [tenants, search, statusFilter]);

  const handleToggleTenantStatus = () => {
    if (!selected) return;
    void run(async () => {
      const next = selected.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
      await adminRepo.updateTenantStatus(selected.tenantId, next);
      await refreshBootstrap();
      await loadTenants();
      toast(next === 'SUSPENDED' ? 'Empresa suspendida' : 'Empresa reactivada');
    });
  };

  const handleSaveQuotasAndBilling = () => {
    if (!selected) return;
    void run(async () => {
      await adminRepo.updateTenantQuotas(selected.tenantId, quotaMaxUsers, quotaCustomCop);
      await adminRepo.updateTenantBilling(selected.tenantId, { paymentStatus });
      await refreshBootstrap();
      await loadTenants();
      toast('Cupos, tarifa y estado de cartera actualizados');
    });
  };

  const handleRevokeAllSessions = () => {
    if (!selected) return;
    void run(async () => {
      await adminRepo.revokeTenantSessions(selected.tenantId);
      await loadTenants();
      toast(`Todas las sesiones activas de esta empresa fueron cerradas (v${(selected.sessionVersion || 1) + 1})`);
    });
  };

  const handleSaveMaintenance = () => {
    if (!selected) return;
    void run(async () => {
      await adminRepo.updateTenantMaintenance(selected.tenantId, maintMode, maintMsg);
      await loadTenants();
      toast(maintMode ? 'Modo mantenimiento activado' : 'Modo mantenimiento desactivado');
    });
  };

  const handleSaveMetadata = () => {
    if (!selected) return;
    void run(async () => {
      await adminRepo.updateTenantMetadata(selected.tenantId, meta);
      toast('Ficha interna guardada');
    });
  };

  const handleSaveSubscriptions = () => {
    if (!selected) return;
    void run(async () => {
      await adminRepo.updateTenantSubscriptions(selected.tenantId, {
        activeServices: licensing.services,
        activeModules: licensing.modules,
        activeSubmodules: licensing.submodules,
        activeFeatures: licensing.features,
      });
      await refreshBootstrap();
      await loadTenants();
      toast(`Licenciamiento de 4 niveles guardado para ${selected.companyName}`);
    });
  };

  const handleCreateTenant = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const created = await adminRepo.createTenant(createForm);
      setShowCreateModal(false);
      setCreateForm({
        companyName: '',
        nit: '',
        adminFullName: '',
        adminUsername: '',
        password: generateSecurePassword(),
        businessPreset: 'comercio',
      });
      await refreshBootstrap();
      await loadTenants();
      setSelectedId(created.tenantId);
      toast(`Empresa "${created.companyName}" aprovisionada con base de datos aislada`);
    });
  };

  return {
    catalog,
    roleTemplates,
    hasPlatformPermission,
    requireDataReason,
    toast,
    adminRepo,
    busy,
    run,
    filteredTenants,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    selectedId,
    setSelectedId,
    selected,
    detailTab,
    setDetailTab,
    tenantUsers,
    exportJobs,
    meta,
    setMeta,
    showCreateModal,
    setShowCreateModal,
    createForm,
    setCreateForm,
    paymentStatus,
    setPaymentStatus,
    quotaMaxUsers,
    setQuotaMaxUsers,
    quotaCustomCop,
    setQuotaCustomCop,
    maintMode,
    setMaintMode,
    maintMsg,
    setMaintMsg,
    licensing,
    setLicensing,
    markFullSuite: () =>
      setLicensing({
        services: catalog.map((s) => s.serviceKey),
        modules: catalog.flatMap((s) => s.modules.map((m) => m.moduleKey)),
        submodules: catalog.flatMap((s) => (s.submodules || []).map((sm) => sm.submoduleKey)),
        features: catalog.flatMap((s) => (s.features || []).map((f) => f.featureKey)),
      }),
    toggleService: (sk: string) => setLicensing((d) => cascadeToggleService(d, catalog, sk)),
    toggleModule: (sk: string, mk: string) => setLicensing((d) => cascadeToggleModule(d, catalog, sk, mk)),
    toggleSubmodule: (sk: string, depMod: string, smk: string) =>
      setLicensing((d) => cascadeToggleSubmodule(d, catalog, sk, depMod, smk)),
    toggleFeature: (sk: string, depMod: string, depSub: string | undefined, fk: string) =>
      setLicensing((d) => cascadeToggleFeature(d, sk, depMod, depSub, fk)),
    loadTenantDetails,
    handleToggleTenantStatus,
    handleSaveQuotasAndBilling,
    handleRevokeAllSessions,
    handleSaveMaintenance,
    handleSaveMetadata,
    handleSaveSubscriptions,
    handleCreateTenant,
  };
}
