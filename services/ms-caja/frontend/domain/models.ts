export interface CashIncome {
  readonly id: string;
  readonly date: string;
  readonly category: string;
  readonly description: string;
  readonly amount: number;
  readonly paymentMethod: string;
  readonly responsible: string;
  readonly source?: 'CAJA' | 'POS';
  readonly isDigitalPos?: boolean;
}

export interface Expense {
  readonly id: string;
  readonly date: string;
  readonly category: string;
  readonly description: string;
  readonly amount: number;
  readonly paymentSource: string;
  readonly responsible: string;
}

export interface BankMovement {
  readonly id: string;
  readonly date: string;
  readonly accountName: string;
  readonly movementType: string;
  readonly reference: string;
  readonly concept: string;
  readonly amount: number;
  readonly actor: string;
  readonly source?: 'BANCO' | 'POS';
}

export interface CajaSummary {
  readonly cashIncomes: number;
  readonly digitalIncomes: number;
  readonly cashSales: number;
  readonly digitalSales: number;
  readonly totalExpenses: number;
  readonly cashExpenses: number;
  readonly netCash: number;
  readonly bankInTotal: number;
  readonly bankOutTotal: number;
  readonly nextIncomeCode: string;
  readonly nextExpenseCode: string;
  readonly nextBankCode: string;
  readonly incomes: CashIncome[];
  readonly expenses: Expense[];
  readonly bankMovements: BankMovement[];
}

export interface PosFeedData {
  readonly posCashSales: number;
  readonly posDigitalSales: number;
  readonly posIncomes: CashIncome[];
}

export interface CajaMetrics {
  readonly combinedCashInflow: number;
  readonly combinedDigitalInflow: number;
  readonly netCashDrawer: number;
  readonly reconciledDigitalBalance: number;
}

export interface CreateIncomeInput {
  readonly category: string;
  readonly description: string;
  readonly amount: number;
  readonly paymentMethod: string;
  readonly responsible: string;
}

export interface CreateExpenseInput {
  readonly category: string;
  readonly description: string;
  readonly amount: number;
  readonly paymentSource: string;
  readonly responsible: string;
}

export interface CreateBankMovementInput {
  readonly accountName: string;
  readonly movementType: string;
  readonly reference: string;
  readonly concept: string;
  readonly amount: number;
}

export interface IncomeFormDraft {
  readonly category: string;
  readonly description: string;
  readonly amount: string;
  readonly paymentMethod: string;
  readonly responsible: string;
}

export interface ExpenseFormDraft {
  readonly category: string;
  readonly description: string;
  readonly amount: string;
  readonly paymentSource: string;
  readonly responsible: string;
}

export interface BankMovementFormDraft {
  readonly accountName: string;
  readonly movementType: string;
  readonly reference: string;
  readonly concept: string;
  readonly amount: string;
}

export interface SelectOption {
  readonly value: string;
  readonly label: string;
}

export type TreasuryStudioMode = 'INGRESO' | 'EGRESO' | 'BANCO';
export type CajaTabKey = 'arqueo_gastos' | 'bancos_tesoreria';
export type DisplayMode = 'board' | 'table';

export const VALID_MODULES: readonly CajaTabKey[] = ['arqueo_gastos', 'bancos_tesoreria'] as const;

export const EMPTY_CAJA_SUMMARY: CajaSummary = {
  cashIncomes: 0,
  digitalIncomes: 0,
  cashSales: 0,
  digitalSales: 0,
  totalExpenses: 0,
  cashExpenses: 0,
  netCash: 0,
  bankInTotal: 0,
  bankOutTotal: 0,
  nextIncomeCode: 'ING-303',
  nextExpenseCode: 'EGR-508',
  nextBankCode: 'BCO-208',
  incomes: [],
  expenses: [],
  bankMovements: [],
};

export const EMPTY_POS_FEED: PosFeedData = {
  posCashSales: 0,
  posDigitalSales: 0,
  posIncomes: [],
};

export const INITIAL_INCOME_DRAFT: IncomeFormDraft = {
  category: 'Base / Apertura de Caja',
  description: '',
  amount: '',
  paymentMethod: 'Efectivo',
  responsible: 'Caja Principal',
};

export const INITIAL_EXPENSE_DRAFT: ExpenseFormDraft = {
  category: 'Insumos Operativos',
  description: '',
  amount: '',
  paymentSource: 'Efectivo Caja',
  responsible: 'Caja Principal',
};

export const INITIAL_BANK_DRAFT: BankMovementFormDraft = {
  accountName: 'Bancolombia — Cuenta Empresarial',
  movementType: 'Ingreso',
  reference: '',
  concept: '',
  amount: '',
};

export const EXPENSE_CATEGORY_OPTIONS: SelectOption[] = [
  { value: 'Insumos Operativos', label: 'Insumos Operativos' },
  { value: 'Servicios Públicos', label: 'Servicios Públicos' },
  { value: 'Transporte y Mensajería', label: 'Transporte y Mensajería' },
  { value: 'Mantenimiento Locativo', label: 'Mantenimiento Locativo' },
  { value: 'Anticipo Proveedor', label: 'Anticipo Proveedor' },
  { value: 'Otros Gastos', label: 'Otros Gastos' },
];

export const PAYMENT_SOURCE_OPTIONS: SelectOption[] = [
  { value: 'Efectivo Caja', label: 'Efectivo Caja' },
  { value: 'Transferencia Bancaria', label: 'Transferencia Bancaria' },
  { value: 'Nequi / DaviPlata', label: 'Nequi / DaviPlata' },
];

export const INCOME_CATEGORY_OPTIONS: SelectOption[] = [
  { value: 'Base / Apertura de Caja', label: 'Base / Apertura de Caja' },
  { value: 'Recaudo Cartera', label: 'Recaudo Cartera' },
  { value: 'Aporte Operativo', label: 'Aporte Operativo' },
  { value: 'Otros Ingresos', label: 'Otros Ingresos' },
];

export const INCOME_METHOD_OPTIONS: SelectOption[] = [
  { value: 'Efectivo', label: 'Efectivo' },
  { value: 'Transferencia Bancaria', label: 'Transferencia Bancaria' },
  { value: 'Nequi / DaviPlata', label: 'Nequi / DaviPlata' },
  { value: 'Tarjeta Débito / Crédito', label: 'Tarjeta Débito / Crédito' },
];

export const BANK_ACCOUNT_OPTIONS: SelectOption[] = [
  { value: 'Bancolombia — Cuenta Empresarial', label: 'Bancolombia — Cuenta Empresarial' },
  { value: 'Nequi Negocios', label: 'Nequi Negocios' },
  { value: 'DaviPlata Comercio', label: 'DaviPlata Comercio' },
  { value: 'Davivienda — Ahorros', label: 'Davivienda — Ahorros' },
  { value: 'Banco de Bogotá — Corriente', label: 'Banco de Bogotá — Corriente' },
];

export const BANK_MOVEMENT_TYPE_OPTIONS: SelectOption[] = [
  { value: 'Ingreso', label: 'Ingreso / Consignación' },
  { value: 'Egreso', label: 'Egreso / Giro Proveedor' },
];
