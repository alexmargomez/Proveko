import type {
  BusinessPresetSpec,
  RoleTemplateSpec,
  ServiceManifest,
  TenantSummary,
  TenantUserRecord,
} from '@platform/ui-sdk';

export const FALLBACK_BUSINESS_PRESETS: BusinessPresetSpec[] = [
  {
    key: 'comercio',
    name: 'Comercio, Tienda y Ferretería',
    badge: 'Comercio y Ventas',
    description: 'Punto de Venta POS, Inventario, Compras a Proveedores, Clientes y Cartera, Caja y Reportes.',
    baseMonthlyCop: 169000,
    includedServices: ['ms-facturacion', 'ms-inventario', 'ms-compras', 'ms-clientes', 'ms-caja', 'ms-reportes', 'ms-impresiones'],
  },
  {
    key: 'restaurante',
    name: 'Restaurante, Gastrobar y Cafetería',
    badge: 'Gastronomía',
    description: 'Mapa de Mesas, Comandas de Cocina y Barra, División de Cuentas, POS, Inventario y Caja.',
    baseMonthlyCop: 199000,
    includedServices: ['ms-comandas', 'ms-facturacion', 'ms-inventario', 'ms-compras', 'ms-clientes', 'ms-caja', 'ms-reportes', 'ms-impresiones'],
  },
  {
    key: 'automotriz',
    name: 'Centro Automotriz, Taller y Repuestos',
    badge: 'Taller y Repuestos',
    description: 'Recepción de Vehículos, Tablero de Órdenes, Comisiones de Técnicos, Bodega de Repuestos y POS.',
    baseMonthlyCop: 229000,
    includedServices: ['ms-taller', 'ms-inventario', 'ms-compras', 'ms-facturacion', 'ms-clientes', 'ms-caja', 'ms-reportes', 'ms-impresiones'],
  },
  {
    key: 'hotel',
    name: 'Hoteles, Cabañas, Clubes y Pasadías',
    badge: 'Hotelería y Turismo',
    description: 'Rack de Habitaciones, Check-In / Check-Out, Reservas, Restaurante, Taquilla y Facturación.',
    baseMonthlyCop: 229000,
    includedServices: ['ms-hoteleria', 'ms-taquilla', 'ms-comandas', 'ms-facturacion', 'ms-clientes', 'ms-caja', 'ms-reportes', 'ms-impresiones'],
  },
  {
    key: 'logistica',
    name: 'Agroindustria, Transporte de Carga y Báscula',
    badge: 'Pesaje y Flota',
    description: 'Pesaje Camionero (Bruto/Tara/Neto), Despachos, Bodegas, Compras, Tesorería, Contabilidad y Reportes.',
    baseMonthlyCop: 289000,
    includedServices: ['ms-bascula', 'ms-inventario', 'ms-compras', 'ms-facturacion', 'ms-caja', 'ms-clientes', 'ms-contabilidad', 'ms-reportes', 'ms-impresiones'],
  },
  {
    key: 'full',
    name: 'Suite Empresarial Integral Multi-Sede',
    badge: 'Suite Completa',
    description: 'Incluye todas las áreas operativas, administrativas, contables y de talento humano.',
    baseMonthlyCop: 389000,
    includedServices: [],
  },
];

export interface CompanyUsersBundle {
  readonly users: TenantUserRecord[];
  readonly maxUsersAllowed: number;
  readonly roleTemplates: RoleTemplateSpec[];
}

export interface CompanyUserPayload {
  readonly fullName: string;
  readonly username?: string;
  readonly email?: string;
  readonly password?: string;
  readonly internalRole: string;
  readonly isCompanyAdmin?: boolean;
  readonly allowedServices?: string[];
  readonly allowedModules?: string[];
  readonly status?: string;
}

export interface ModuleActivationPayload {
  readonly addServices: string[];
  readonly addModules: string[];
  readonly addSubmodules?: string[];
  readonly addFeatures?: string[];
  readonly paymentMethod?: string;
}

export function estimateRegistrationMonthlyCop(
  activePreset: BusinessPresetSpec | undefined,
  selectedServices: readonly string[],
  extraServiceCop: number
): number {
  if (!activePreset) return 169000;
  if (activePreset.key === 'full') return activePreset.baseMonthlyCop;
  const baseSet = new Set(activePreset.includedServices);
  let total = activePreset.baseMonthlyCop;
  for (const sk of selectedServices) {
    if (!baseSet.has(sk) && sk !== 'ms-impresiones') {
      total += extraServiceCop;
    }
  }
  return Math.min(total, 389000);
}

export function resolvePresetServicesAndModules(
  preset: BusinessPresetSpec,
  catalog: readonly ServiceManifest[]
): { readonly services: string[]; readonly modules: string[] } {
  const baseSvcs =
    preset.key === 'full' || preset.includedServices.length === 0
      ? catalog.map((s) => s.serviceKey)
      : preset.includedServices;
  const services = Array.from(new Set(baseSvcs));
  const mods: string[] = [];
  for (const svc of catalog) {
    if (services.includes(svc.serviceKey)) {
      for (const m of svc.modules) {
        if (m.defaultActive) mods.push(m.moduleKey);
      }
    }
  }
  return { services, modules: Array.from(new Set(mods)) };
}

export function resolveTemplatePermissionsForCompany(
  roleKey: string,
  templates: readonly RoleTemplateSpec[],
  company: TenantSummary | null,
  companyServices: readonly ServiceManifest[]
): { readonly isAdmin: boolean; readonly services: string[]; readonly modules: string[] } {
  const tpl = templates.find((t) => t.roleKey === roleKey);
  if (!company) return { isAdmin: false, services: [], modules: [] };

  if (tpl?.isCompanyAdmin || roleKey === 'admin_empresa') {
    return {
      isAdmin: true,
      services: [...company.activeServices],
      modules: [...company.activeModules],
    };
  }

  const nonPrintCompanySvcs = company.activeServices.filter((sk) => sk !== 'ms-impresiones');
  const recSvcs = (tpl?.recommendedServices || []).filter(
    (sk) => sk !== 'ms-impresiones' && company.activeServices.includes(sk)
  );
  const chosenSvcs = recSvcs.length > 0 ? recSvcs : nonPrintCompanySvcs.slice(0, 1);

  const mods: string[] = [];
  const recModList = tpl?.recommendedModules || [];
  for (const svc of companyServices) {
    if (!chosenSvcs.includes(svc.serviceKey)) continue;
    for (const m of svc.modules) {
      if (!company.activeModules.includes(m.moduleKey)) continue;
      if (recModList.length === 0 || recModList.includes(m.moduleKey)) {
        mods.push(m.moduleKey);
      }
    }
    const hasAny = svc.modules.some((m) => mods.includes(m.moduleKey));
    if (!hasAny) {
      for (const m of svc.modules) {
        if (company.activeModules.includes(m.moduleKey)) mods.push(m.moduleKey);
      }
    }
  }
  return { isAdmin: false, services: chosenSvcs, modules: Array.from(new Set(mods)) };
}

export function buildTenantRegistrationPayload(input: {
  readonly companyName: string;
  readonly nit: string;
  readonly adminFullName: string;
  readonly adminEmail: string;
  readonly adminPass: string;
  readonly presetKey: string;
  readonly paymentMethod: string;
  readonly selectedServices: readonly string[];
  readonly selectedModules: readonly string[];
  readonly catalog: readonly ServiceManifest[];
}): Record<string, unknown> {
  const effectiveModules = new Set(input.selectedModules);
  for (const svc of input.catalog) {
    if (!input.selectedServices.includes(svc.serviceKey)) continue;
    if (!(svc.modules || []).some((m) => effectiveModules.has(m.moduleKey))) {
      for (const m of svc.modules || []) {
        if (m.defaultActive) effectiveModules.add(m.moduleKey);
      }
    }
  }

  const activeSubmodules: string[] = [];
  const activeFeatures: string[] = [];
  for (const svc of input.catalog) {
    if (!input.selectedServices.includes(svc.serviceKey)) continue;
    for (const sm of svc.submodules || []) {
      if (sm.defaultActive && (!sm.dependsOnModule || effectiveModules.has(sm.dependsOnModule))) {
        activeSubmodules.push(sm.submoduleKey);
      }
    }
    for (const f of svc.features || []) {
      if (
        f.defaultActive &&
        effectiveModules.has(f.dependsOnModule) &&
        (!f.dependsOnSubmodule || activeSubmodules.includes(f.dependsOnSubmodule))
      ) {
        activeFeatures.push(f.featureKey);
      }
    }
  }

  const payload: Record<string, unknown> = {
    companyName: input.companyName,
    nit: input.nit,
    adminFullName: input.adminFullName || `Administrador ${input.companyName}`,
    adminUsername: input.adminEmail,
    password: input.adminPass,
    businessPreset: input.presetKey,
    paymentMethod: input.paymentMethod,
  };
  if (input.selectedServices.length > 0) {
    payload.activeServices = Array.from(new Set([...input.selectedServices, 'ms-impresiones']));
    const printMods =
      input.catalog.find((s) => s.serviceKey === 'ms-impresiones')?.modules.map((m) => m.moduleKey) || [];
    payload.activeModules = Array.from(new Set([...Array.from(effectiveModules), ...printMods]));
    if (activeSubmodules.length > 0) payload.activeSubmodules = activeSubmodules;
    if (activeFeatures.length > 0) payload.activeFeatures = activeFeatures;
  }
  return payload;
}
