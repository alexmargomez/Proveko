import React, { useEffect, useMemo, useState } from 'react';
import { formatCop, useAsyncAction, usePlatform } from '@platform/ui-sdk';
import { generateSecurePassword } from '../../../domain/authModels';
import {
  buildTenantRegistrationPayload,
  estimateRegistrationMonthlyCop,
  FALLBACK_BUSINESS_PRESETS,
  resolvePresetServicesAndModules,
} from '../../../domain/companyModels';
import { useShellServices } from '../../context/ShellServicesContext';
import {
  ProvisionedWorkspaceResult,
  RegistrationCheckoutModal,
  RegistrationCompanyStep,
} from './RegistrationCompanyCheckout';
import { RegistrationModulesStep } from './RegistrationModulesStep';
import { RegistrationPresetStep } from './RegistrationPresetStep';

export const RegistrationWizard: React.FC<{
  initialPresetKey?: string;
  onSwitchToLogin: () => void;
}> = ({ initialPresetKey, onSwitchToLogin }) => {
  const {
    catalog,
    businessPresets,
    pricingCop,
    loginWithToken,
    refreshBootstrap,
    setPublicView,
    toast,
  } = usePlatform();
  const { coreRepo } = useShellServices();
  const { busy, run } = useAsyncAction();

  const presets = businessPresets.length > 0 ? businessPresets : FALLBACK_BUSINESS_PRESETS;
  const extraSvcCop = pricingCop?.extraServiceCop || 35000;

  const [step, setStep] = useState<1 | 2 | 3>(initialPresetKey ? 2 : 1);
  const [presetKey, setPresetKey] = useState<string>(initialPresetKey || 'comercio');
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [selectedModules, setSelectedModules] = useState<string[]>([]);

  const [companyName, setCompanyName] = useState('');
  const [nit, setNit] = useState('');
  const [adminFullName, setAdminFullName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPass, setAdminPass] = useState(() => generateSecurePassword());
  const [showPass, setShowPass] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('PSE_EMPRESARIAL');

  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [provisionedResult, setProvisionedResult] = useState<ProvisionedWorkspaceResult | null>(null);

  const activePreset = useMemo(
    () => presets.find((p) => p.key === presetKey) || presets[0],
    [presetKey, presets]
  );

  const syncServicesFromPreset = (targetPresetKey: string) => {
    setPresetKey(targetPresetKey);
    const found = presets.find((p) => p.key === targetPresetKey) || presets[0];
    const resolved = resolvePresetServicesAndModules(found, catalog);
    setSelectedServices(resolved.services);
    setSelectedModules(resolved.modules);
  };

  useEffect(() => {
    if (catalog.length > 0 && (selectedServices.length === 0 || selectedModules.length === 0)) {
      syncServicesFromPreset(initialPresetKey || presetKey);
    }
  }, [catalog.length]);

  useEffect(() => {
    if (initialPresetKey) {
      syncServicesFromPreset(initialPresetKey);
      setStep(2);
    } else {
      setStep(1);
    }
  }, [initialPresetKey]);

  const estimatedCop = useMemo(
    () => estimateRegistrationMonthlyCop(activePreset, selectedServices, extraSvcCop),
    [activePreset, extraSvcCop, selectedServices]
  );

  const toggleService = (sk: string, checked: boolean) => {
    const svc = catalog.find((s) => s.serviceKey === sk);
    const modKeys = (svc?.modules || []).map((m) => m.moduleKey);
    if (checked) {
      setSelectedServices((prev) => Array.from(new Set([...prev, sk])));
      setSelectedModules((prev) => Array.from(new Set([...prev, ...modKeys])));
    } else {
      setSelectedServices((prev) => prev.filter((item) => item !== sk));
      setSelectedModules((prev) => prev.filter((mk) => !modKeys.includes(mk)));
    }
  };

  const toggleModule = (sk: string, mk: string, checked: boolean) => {
    if (checked) {
      setSelectedServices((prev) => Array.from(new Set([...prev, sk])));
      setSelectedModules((prev) => Array.from(new Set([...prev, mk])));
    } else {
      const nextMods = selectedModules.filter((item) => item !== mk);
      setSelectedModules(nextMods);
      const svc = catalog.find((s) => s.serviceKey === sk);
      const anyRemaining = (svc?.modules || []).some((m) => nextMods.includes(m.moduleKey));
      if (!anyRemaining) setSelectedServices((prev) => prev.filter((item) => item !== sk));
    }
  };

  const handleOpenCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedServices.length === 0 && catalog.length > 0) {
      toast('Selecciona al menos un área operativa para tu negocio');
      return;
    }
    setProvisionedResult(null);
    setCheckoutModalOpen(true);
  };

  const handleConfirmProvision = () => {
    void run(async () => {
      const payload = buildTenantRegistrationPayload({
        companyName,
        nit,
        adminFullName,
        adminEmail,
        adminPass,
        presetKey,
        paymentMethod,
        selectedServices,
        selectedModules,
        catalog,
      });

      const res = await coreRepo.registerTenant(payload);
      if (res.role === 'superadmin' && !res.token) {
        setCheckoutModalOpen(false);
        await refreshBootstrap();
        setPublicView('app');
        toast(`Empresa "${res.tenant.companyName}" aprovisionada correctamente`);
        return;
      }

      setProvisionedResult({
        token: res.token || '',
        role: res.role || 'cliente',
        username: res.username || res.tenant.adminUsername,
        fullName: res.fullName || adminFullName || `Administrador ${res.tenant.companyName}`,
        tenant: res.tenant,
      });
    });
  };

  const handleEnterCreatedWorkspace = () => {
    if (!provisionedResult) return;
    setCheckoutModalOpen(false);
    loginWithToken(provisionedResult.token, provisionedResult.role, provisionedResult.username, provisionedResult.tenant, {
      fullName: provisionedResult.fullName,
      internalRole: 'admin_empresa',
      isCompanyAdmin: true,
      isDemo: false,
      companyTenant: provisionedResult.tenant,
    });
    void refreshBootstrap();
    toast(`Bienvenido a ${provisionedResult.tenant.companyName}`);
  };

  const goStep3IfValid = () => {
    if (catalog.length > 0 && selectedServices.filter((s) => s !== 'ms-impresiones').length === 0) {
      toast('Selecciona al menos un área operativa en el Paso 2 antes de continuar');
      setStep(2);
      return;
    }
    setStep(3);
  };

  const handleCopyCredentials = () => {
    if (!provisionedResult) return;
    const text = [
      `Empresa: ${provisionedResult.tenant.companyName}`,
      `NIT: ${provisionedResult.tenant.nit}`,
      `Usuario Administrador: ${provisionedResult.username}`,
      `Contraseña: ${adminPass}`,
    ].join('\n');
    void navigator.clipboard?.writeText(text);
    toast('Credenciales copiadas al portapapeles');
  };

  return (
    <div className="pk-card">
      <div className="pk-card-head" style={{ background: '#ffffff', padding: '16px 22px' }}>
        <div>
          <span className="pk-badge pk-badge-blue" style={{ marginBottom: 4 }}>
            CONFIGURACIÓN PASO A PASO DE TU EMPRESA
          </span>
          <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800, color: 'var(--pk-navy)' }}>
            Activa el Sistema a la Medida de tu Negocio
          </h2>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--pk-muted)', textTransform: 'uppercase' }}>
            Valor Mensual Estimado
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: 'var(--pk-primary)', fontVariantNumeric: 'tabular-nums' }}>
            {formatCop(estimatedCop)} <span style={{ fontSize: 12, fontWeight: 700 }}>COP/mes</span>
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--pk-muted)' }}>
            {activePreset?.name} · {selectedServices.filter((s) => s !== 'ms-impresiones').length} áreas seleccionadas
          </div>
        </div>
      </div>

      <div className="pk-card-body" style={{ padding: 22 }}>
        <div className="pk-stepper">
          <button type="button" className={`pk-step-pill ${step === 1 ? 'active' : step > 1 ? 'done' : ''}`} onClick={() => setStep(1)}>
            <span className="pk-badge pk-badge-blue">1</span>
            <span>Tipo de Negocio</span>
          </button>
          <button type="button" className={`pk-step-pill ${step === 2 ? 'active' : step > 2 ? 'done' : ''}`} onClick={() => setStep(2)}>
            <span className="pk-badge pk-badge-blue">2</span>
            <span>Personalizar Áreas y Módulos</span>
          </button>
          <button type="button" className={`pk-step-pill ${step === 3 ? 'active' : ''}`} onClick={goStep3IfValid}>
            <span className="pk-badge pk-badge-blue">3</span>
            <span>Datos de Empresa y Activación</span>
          </button>
        </div>

        {step === 1 && (
          <RegistrationPresetStep
            presets={presets}
            selectedPresetKey={presetKey}
            onSelectPreset={syncServicesFromPreset}
            onCustomizePreset={(key) => {
              syncServicesFromPreset(key);
              setStep(2);
            }}
            onSwitchToLogin={onSwitchToLogin}
            onContinue={() => setStep(2)}
          />
        )}

        {step === 2 && (
          <RegistrationModulesStep
            activePreset={activePreset}
            catalog={catalog}
            selectedServices={selectedServices}
            selectedModules={selectedModules}
            extraSvcCop={extraSvcCop}
            onToggleService={toggleService}
            onToggleModule={toggleModule}
            onBack={() => setStep(1)}
            onContinue={goStep3IfValid}
          />
        )}

        {step === 3 && (
          <RegistrationCompanyStep
            companyName={companyName}
            nit={nit}
            adminFullName={adminFullName}
            adminEmail={adminEmail}
            adminPass={adminPass}
            showPass={showPass}
            onChangeCompanyName={setCompanyName}
            onChangeNit={setNit}
            onChangeAdminFullName={setAdminFullName}
            onChangeAdminEmail={setAdminEmail}
            onChangeAdminPass={setAdminPass}
            onToggleShowPass={() => setShowPass((v) => !v)}
            onShowPass={() => setShowPass(true)}
            onBack={() => setStep(2)}
            onSubmit={handleOpenCheckout}
          />
        )}
      </div>

      <RegistrationCheckoutModal
        open={checkoutModalOpen}
        busy={busy}
        companyName={companyName}
        nit={nit}
        adminPass={adminPass}
        estimatedCop={estimatedCop}
        paymentMethod={paymentMethod}
        provisionedResult={provisionedResult}
        onChangePaymentMethod={setPaymentMethod}
        onClose={() => setCheckoutModalOpen(false)}
        onConfirmProvision={handleConfirmProvision}
        onCopyCredentials={handleCopyCredentials}
        onEnterWorkspace={handleEnterCreatedWorkspace}
      />
    </div>
  );
};
