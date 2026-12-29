import { useCallback, useEffect, useState } from 'react';
import { RoleTemplateSpec, TenantUserRecord, useAsyncAction, usePlatform } from '@platform/ui-sdk';
import { generateSecurePassword } from '../../../domain/authModels';
import { resolveTemplatePermissionsForCompany } from '../../../domain/companyModels';
import { useShellServices } from '../../context/ShellServicesContext';

export function useCompanyUsers() {
  const { catalog, companyTenant, tenant, isDemo, role, roleTemplates: ctxTemplates, toast } = usePlatform();
  const { coreRepo } = useShellServices();
  const { busy, run } = useAsyncAction();

  const activeCompany = companyTenant || tenant;
  const companyServices = catalog.filter((svc) => activeCompany?.activeServices.includes(svc.serviceKey));
  const demoReadOnly = isDemo && role !== 'superadmin';

  const [users, setUsers] = useState<TenantUserRecord[]>([]);
  const [maxUsers, setMaxUsers] = useState<number>(15);
  const [templates, setTemplates] = useState<RoleTemplateSpec[]>(ctxTemplates || []);

  const [viewMode, setViewMode] = useState<'list' | 'create'>('list');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<TenantUserRecord | null>(null);
  const [pendingDeleteUser, setPendingDeleteUser] = useState<TenantUserRecord | null>(null);
  const [showPass, setShowPass] = useState(false);

  const [fullName, setFullName] = useState('');
  const [usernameInput, setUsernameInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [selectedRole, setSelectedRole] = useState('cajero');
  const [isAdminCheck, setIsAdminCheck] = useState(false);
  const [allowedServices, setAllowedServices] = useState<string[]>([]);
  const [allowedModules, setAllowedModules] = useState<string[]>([]);

  const loadUsers = useCallback(async () => {
    const res = await coreRepo.listCompanyUsers();
    setUsers(res.users);
    setMaxUsers(res.maxUsersAllowed);
    if (res.roleTemplates.length > 0) setTemplates(res.roleTemplates);
  }, [coreRepo]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const applyTemplatePermissions = (roleKey: string, availableTpls: RoleTemplateSpec[] = templates) => {
    setSelectedRole(roleKey);
    const resolved = resolveTemplatePermissionsForCompany(roleKey, availableTpls, activeCompany, companyServices);
    setIsAdminCheck(resolved.isAdmin);
    setAllowedServices(resolved.services);
    setAllowedModules(resolved.modules);
  };

  const activeUsersCount = users.filter((u) => u.status !== 'SUSPENDED').length;
  const quotaReached = activeUsersCount >= maxUsers;

  const openCreateView = () => {
    setEditingUser(null);
    setModalOpen(false);
    setFullName('');
    setUsernameInput('');
    setPasswordInput(generateSecurePassword());
    setShowPass(false);
    applyTemplatePermissions('cajero', templates.length > 0 ? templates : ctxTemplates);
    setViewMode('create');
  };

  const openEditModal = (u: TenantUserRecord) => {
    setEditingUser(u);
    setFullName(u.fullName);
    setUsernameInput(u.username);
    setPasswordInput('');
    setShowPass(false);
    setSelectedRole(u.internalRole);
    setIsAdminCheck(u.isCompanyAdmin);
    if (u.isCompanyAdmin || u.allowedServices.includes('*')) {
      setAllowedServices([...(activeCompany?.activeServices || [])]);
      setAllowedModules([...(activeCompany?.activeModules || [])]);
    } else {
      setAllowedServices(u.allowedServices.filter((sk) => sk !== 'ms-impresiones'));
      if (u.allowedModules.includes('*') || u.allowedModules.length === 0) {
        const svcMods: string[] = [];
        for (const svc of companyServices) {
          if (u.allowedServices.includes(svc.serviceKey)) {
            for (const m of svc.modules) {
              if (activeCompany?.activeModules.includes(m.moduleKey)) svcMods.push(m.moduleKey);
            }
          }
        }
        setAllowedModules(svcMods);
      } else {
        setAllowedModules([...u.allowedModules]);
      }
    }
    setModalOpen(true);
  };

  const toggleServiceForUser = (serviceKey: string, checked: boolean) => {
    const svc = companyServices.find((s) => s.serviceKey === serviceKey);
    const svcModKeys = (svc?.modules || [])
      .map((m) => m.moduleKey)
      .filter((mk) => activeCompany?.activeModules.includes(mk));
    if (checked) {
      setAllowedServices((prev) => Array.from(new Set([...prev, serviceKey])));
      setAllowedModules((prev) => Array.from(new Set([...prev, ...svcModKeys])));
    } else {
      setAllowedServices((prev) => prev.filter((k) => k !== serviceKey));
      setAllowedModules((prev) => prev.filter((mk) => !svcModKeys.includes(mk)));
    }
  };

  const toggleModuleForUser = (serviceKey: string, moduleKey: string, checked: boolean) => {
    if (checked) {
      setAllowedServices((prev) => Array.from(new Set([...prev, serviceKey])));
      setAllowedModules((prev) => Array.from(new Set([...prev, moduleKey])));
    } else {
      const nextMods = allowedModules.filter((k) => k !== moduleKey);
      setAllowedModules(nextMods);
      const svc = companyServices.find((s) => s.serviceKey === serviceKey);
      if (!(svc?.modules || []).some((m) => nextMods.includes(m.moduleKey))) {
        setAllowedServices((prev) => prev.filter((k) => k !== serviceKey));
      }
    }
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      if (editingUser) {
        await coreRepo.updateCompanyUser(editingUser.userId, {
          fullName,
          email: editingUser.email || usernameInput,
          password: passwordInput,
          internalRole: selectedRole,
          isCompanyAdmin: isAdminCheck,
          allowedServices: isAdminCheck ? ['*'] : allowedServices,
          allowedModules: isAdminCheck ? ['*'] : allowedModules,
        });
        toast(`Permisos de ${fullName} actualizados correctamente`);
        setModalOpen(false);
      } else {
        const res = await coreRepo.createCompanyUser({
          fullName,
          username: usernameInput,
          email: usernameInput,
          password: passwordInput,
          internalRole: selectedRole,
          isCompanyAdmin: isAdminCheck,
          allowedServices: isAdminCheck ? ['*'] : allowedServices,
          allowedModules: isAdminCheck ? ['*'] : allowedModules,
        });
        toast(`Usuario ${res?.user?.username || usernameInput} creado con sus servicios asignados`);
        setViewMode('list');
      }
      await loadUsers();
    });
  };

  const handleToggleUserStatus = (u: TenantUserRecord) => {
    const nextStatus = u.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
    void run(async () => {
      await coreRepo.updateCompanyUser(u.userId, {
        fullName: u.fullName,
        email: u.email,
        internalRole: u.internalRole,
        status: nextStatus,
      });
      toast(nextStatus === 'SUSPENDED' ? `Usuario ${u.username} suspendido` : `Usuario ${u.username} reactivado`);
      await loadUsers();
    });
  };

  const confirmDeleteUser = () => {
    if (!pendingDeleteUser) return;
    const target = pendingDeleteUser;
    void run(async () => {
      await coreRepo.deleteCompanyUser(target.userId);
      setPendingDeleteUser(null);
      toast(`Usuario ${target.username} eliminado`);
      await loadUsers();
    });
  };

  const handleAdminCheckChange = (next: boolean) => {
    setIsAdminCheck(next);
    if (next && activeCompany) {
      setSelectedRole('admin_empresa');
      setAllowedServices([...activeCompany.activeServices]);
      setAllowedModules([...activeCompany.activeModules]);
    } else if (!next && selectedRole === 'admin_empresa') {
      applyTemplatePermissions('cajero');
    }
  };

  return {
    catalog,
    activeCompany,
    companyServices,
    demoReadOnly,
    busy,
    users,
    maxUsers,
    activeUsersCount,
    quotaReached,
    templates,
    viewMode,
    setViewMode,
    modalOpen,
    setModalOpen,
    editingUser,
    setEditingUser,
    pendingDeleteUser,
    setPendingDeleteUser,
    showPass,
    setShowPass,
    fullName,
    setFullName,
    usernameInput,
    setUsernameInput,
    passwordInput,
    setPasswordInput,
    selectedRole,
    isAdminCheck,
    allowedServices,
    allowedModules,
    applyTemplatePermissions,
    openCreateView,
    openEditModal,
    toggleServiceForUser,
    toggleModuleForUser,
    handleSaveUser,
    handleToggleUserStatus,
    confirmDeleteUser,
    handleAdminCheckChange,
  };
}
