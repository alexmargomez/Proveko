export interface Customer {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly nit: string;
  readonly phone: string;
  readonly email: string;
  readonly address: string;
  readonly contractId: string;
  readonly contractCode: string;
  readonly tariffId: string;
  readonly tariffName: string;
  readonly creditLimit: number;
  readonly currentDebt: number;
}

export interface Tariff {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly discountPct: number;
}

export interface Contract {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly entityNit: string;
  readonly tariffId: string;
  readonly tariffName: string;
  readonly budgetCeiling: number;
  readonly consumedAmount: number;
  readonly availableBalance: number;
}

export interface AbonoRecord {
  readonly id: string;
  readonly date: string;
  readonly amount: number;
  readonly method: string;
  readonly note: string;
}

export interface Receivable {
  readonly invoiceId: string;
  readonly invoiceNumber: string;
  readonly issueDate: string;
  readonly customerId: string;
  readonly customerName: string;
  readonly customerNit: string;
  readonly invoiceTotal: number;
  readonly pendingBalance: number;
  readonly abonos: readonly AbonoRecord[];
}

export interface ClientesSnapshot {
  readonly ok: boolean;
  readonly nextCustomerCode: string;
  readonly nextContractCode: string;
  readonly nextTariffCode: string;
  readonly customers: Customer[];
  readonly contracts: Contract[];
  readonly tariffs: Tariff[];
  readonly pendingInvoices: Receivable[];
}

export interface CreateCustomerInput {
  readonly name: string;
  readonly nit: string;
  readonly phone: string;
  readonly email: string;
  readonly address: string;
  readonly contractId: string;
  readonly tariffId: string;
  readonly creditLimit: number;
}

export interface CreateTariffInput {
  readonly name: string;
  readonly discountPct: number;
}

export interface CreateContractInput {
  readonly name: string;
  readonly entityNit: string;
  readonly tariffId: string;
  readonly budgetCeiling: number;
}

export interface RegisterAbonoInput {
  readonly amount: number;
  readonly method: string;
  readonly note: string;
}

export type CustomerProfileType = 'JURIDICA' | 'NATURAL' | 'CORPORATIVA_CUPO';
export type ContractStudioType = 'CORPORATIVO' | 'INSTITUCIONAL' | 'TARIFARIO';
export type DisplayMode = 'board' | 'table';
export type ClientesModuleKey = 'directorio_clientes' | 'cartera_cxc' | 'contratos_convenios';

export interface SelectOptionItem {
  readonly value: string;
  readonly label: string;
}

export interface StudioTypeOption {
  readonly key: string;
  readonly icon: string;
  readonly title: string;
  readonly description: string;
  readonly badge: string;
}

export const VALID_MODULES: readonly ClientesModuleKey[] = [
  'directorio_clientes',
  'cartera_cxc',
  'contratos_convenios',
];

export const EMPTY_CLIENTES_SNAPSHOT: ClientesSnapshot = {
  ok: true,
  nextCustomerCode: 'CLI-104',
  nextContractCode: 'CNV-203',
  nextTariffCode: 'TRF-104',
  customers: [],
  contracts: [],
  tariffs: [],
  pendingInvoices: [],
};

export const ABONO_METHOD_OPTIONS: SelectOptionItem[] = [
  { value: 'Transferencia Bancaria', label: 'Transferencia Bancaria / PSE' },
  { value: 'Efectivo en Caja', label: 'Efectivo en Caja' },
  { value: 'Billetera Digital', label: 'Billetera Digital Corporativa' },
  { value: 'Tarjeta Empresarial', label: 'Tarjeta Empresarial' },
];

export const TAX_REGIME_OPTIONS: SelectOptionItem[] = [
  { value: 'Responsable de IVA — Régimen Ordinario', label: 'Responsable de IVA — Régimen Ordinario' },
  { value: 'Régimen Simple de Tributación (RST)', label: 'Régimen Simple de Tributación (RST)' },
  { value: 'Gran Contribuyente Autoretenedor', label: 'Gran Contribuyente Autoretenedor' },
  { value: 'No Responsable de IVA', label: 'No Responsable de IVA' },
];

export const CUSTOMER_TYPE_OPTIONS: StudioTypeOption[] = [
  {
    key: 'JURIDICA',
    icon: '🏢',
    title: 'Persona Jurídica / Empresa NIT',
    description: 'Sociedades comerciales con NIT, facturación electrónica B2B y condiciones tributarias.',
    badge: 'Empresa',
  },
  {
    key: 'NATURAL',
    icon: '👤',
    title: 'Persona Natural',
    description: 'Cliente individual o profesional independiente con registro ágil y tarifa directa.',
    badge: 'Directo',
  },
  {
    key: 'CORPORATIVA_CUPO',
    icon: '🤝',
    title: 'Cuenta Corporativa con Cupo y Convenio',
    description: 'Entidad vinculada a contrato comercial, escala de descuento pactada y línea rotativa CxC.',
    badge: 'Convenio + CxC',
  },
];

export const CONTRACT_STUDIO_OPTIONS: StudioTypeOption[] = [
  {
    key: 'CORPORATIVO',
    icon: '🏢',
    title: 'Convenio Empresarial Privado',
    description: 'Acuerdo marco con empresa aliada, tope presupuestal controlado y tarifa preferencial.',
    badge: 'B2B',
  },
  {
    key: 'INSTITUCIONAL',
    icon: '🏛️',
    title: 'Contrato Institucional / Licitación',
    description: 'Ejecución presupuestal por bolsa contratada con expedición de certificados de saldo.',
    badge: 'Público / Marco',
  },
  {
    key: 'TARIFARIO',
    icon: '🏷️',
    title: 'Escala Tarifaria y Descuento',
    description: 'Configura una lista porcentual de descuento aplicable a terceros y convenios comerciales.',
    badge: 'Tarifa',
  },
];
