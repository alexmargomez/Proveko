import {
  VALID_MODULES,
  type BankMovement,
  type BankMovementFormDraft,
  type CajaMetrics,
  type CajaSummary,
  type CajaTabKey,
  type CashIncome,
  type CreateBankMovementInput,
  type CreateExpenseInput,
  type CreateIncomeInput,
  type Expense,
  type ExpenseFormDraft,
  type IncomeFormDraft,
  type PosFeedData,
  type TreasuryStudioMode,
} from './models';

export type ValidationResult<T> =
  | { readonly ok: true; readonly input: T }
  | { readonly ok: false; readonly error: string };

export function resolveActiveCajaTab(
  activeModuleKey: string,
  hasModule: (moduleKey: string) => boolean
): CajaTabKey {
  if (VALID_MODULES.includes(activeModuleKey as CajaTabKey) && hasModule(activeModuleKey)) {
    return activeModuleKey as CajaTabKey;
  }
  return VALID_MODULES.find((m) => hasModule(m)) || 'arqueo_gastos';
}

export function resolvePreferredTreasuryMode(
  preferred: TreasuryStudioMode,
  hasModule: (moduleKey: string) => boolean
): TreasuryStudioMode {
  if (preferred === 'BANCO' && !hasModule('bancos_tesoreria')) {
    return 'EGRESO';
  }
  if ((preferred === 'INGRESO' || preferred === 'EGRESO') && !hasModule('arqueo_gastos')) {
    return 'BANCO';
  }
  return preferred;
}

export function computeCajaMetrics(summary: CajaSummary, posFeed: PosFeedData): CajaMetrics {
  const combinedCashInflow = posFeed.posCashSales + summary.cashIncomes;
  const combinedDigitalInflow = posFeed.posDigitalSales + summary.digitalIncomes;
  const netCashDrawer = combinedCashInflow - summary.cashExpenses;
  const reconciledDigitalBalance = combinedDigitalInflow + summary.bankInTotal - summary.bankOutTotal;

  return {
    combinedCashInflow,
    combinedDigitalInflow,
    netCashDrawer,
    reconciledDigitalBalance,
  };
}

export function combineTurnIncomes(
  posIncomes: readonly CashIncome[],
  incomes: readonly CashIncome[]
): CashIncome[] {
  return [...posIncomes, ...incomes];
}

export function combineBankAndDigitalMovements(
  posIncomes: readonly CashIncome[],
  bankMovements: readonly BankMovement[]
): BankMovement[] {
  const posDigitalMovs: BankMovement[] = posIncomes
    .filter((inc) => inc.isDigitalPos)
    .map((inc) => ({
      id: inc.id,
      date: inc.date,
      accountName: inc.paymentMethod,
      movementType: 'Ingreso',
      reference: inc.id,
      concept: `${inc.category} — ${inc.description}`,
      amount: inc.amount,
      actor: 'Facturación POS',
      source: 'POS',
    }));
  return [...posDigitalMovs, ...bankMovements];
}

export function filterExpenses(
  expenses: readonly Expense[],
  pill: string,
  search: string
): Expense[] {
  if (pill === 'INCOME') return [];
  const q = search.trim().toLowerCase();
  if (!q) return [...expenses];
  return expenses.filter(
    (exp) =>
      exp.id.toLowerCase().includes(q) ||
      exp.category.toLowerCase().includes(q) ||
      exp.description.toLowerCase().includes(q) ||
      exp.paymentSource.toLowerCase().includes(q)
  );
}

export function filterIncomes(
  incomes: readonly CashIncome[],
  pill: string,
  search: string
): CashIncome[] {
  if (pill === 'EXPENSE') return [];
  const q = search.trim().toLowerCase();
  if (!q) return [...incomes];
  return incomes.filter(
    (inc) =>
      inc.id.toLowerCase().includes(q) ||
      inc.category.toLowerCase().includes(q) ||
      inc.description.toLowerCase().includes(q) ||
      inc.paymentMethod.toLowerCase().includes(q)
  );
}

export function filterVaultBankMovements(
  bankMovements: readonly BankMovement[],
  pill: string,
  search: string
): BankMovement[] {
  const q = search.trim().toLowerCase();
  return bankMovements.filter((m) => {
    if (pill === 'INCOME' && m.movementType !== 'Ingreso') return false;
    if (pill === 'EXPENSE' && m.movementType !== 'Egreso') return false;
    if (!q) return true;
    return (
      m.id.toLowerCase().includes(q) ||
      m.accountName.toLowerCase().includes(q) ||
      m.concept.toLowerCase().includes(q) ||
      (m.reference || '').toLowerCase().includes(q)
    );
  });
}

export function filterBankMovements(
  movements: readonly BankMovement[],
  pill: string,
  typeFilter: string,
  search: string
): BankMovement[] {
  const q = search.trim().toLowerCase();
  return movements.filter((m) => {
    if (pill === 'INCOME' && m.movementType !== 'Ingreso') return false;
    if (pill === 'EXPENSE' && m.movementType !== 'Egreso') return false;
    if (typeFilter && m.movementType !== typeFilter) return false;
    if (!q) return true;
    return (
      m.id.toLowerCase().includes(q) ||
      m.accountName.toLowerCase().includes(q) ||
      m.concept.toLowerCase().includes(q) ||
      (m.reference || '').toLowerCase().includes(q)
    );
  });
}

export function validateIncomeDraft(draft: IncomeFormDraft): ValidationResult<CreateIncomeInput> {
  const numericAmount = Number(draft.amount || 0);
  if (!draft.description.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) {
    return {
      ok: false,
      error: 'Ingresa una descripción y un monto positivo válido para el ingreso.',
    };
  }
  return {
    ok: true,
    input: {
      category: draft.category,
      description: draft.description.trim(),
      amount: numericAmount,
      paymentMethod: draft.paymentMethod,
      responsible: draft.responsible.trim() || 'Caja Principal',
    },
  };
}

export function validateExpenseDraft(draft: ExpenseFormDraft): ValidationResult<CreateExpenseInput> {
  const numericAmount = Number(draft.amount || 0);
  if (!draft.description.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) {
    return {
      ok: false,
      error: 'Ingresa descripción y un valor positivo válido para el gasto.',
    };
  }
  return {
    ok: true,
    input: {
      category: draft.category,
      description: draft.description.trim(),
      amount: numericAmount,
      paymentSource: draft.paymentSource,
      responsible: draft.responsible.trim() || 'Caja Principal',
    },
  };
}

export function validateBankMovementDraft(
  draft: BankMovementFormDraft
): ValidationResult<CreateBankMovementInput> {
  const numericAmount = Number(draft.amount || 0);
  if (!draft.concept.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) {
    return {
      ok: false,
      error: 'Ingresa el concepto y un valor positivo válido para el movimiento bancario.',
    };
  }
  return {
    ok: true,
    input: {
      accountName: draft.accountName,
      movementType: draft.movementType,
      reference: draft.reference.trim(),
      concept: draft.concept.trim(),
      amount: numericAmount,
    },
  };
}

export function buildArqueoCsvRows(
  allTurnIncomes: readonly CashIncome[],
  expenses: readonly Expense[]
): (string | number)[][] {
  return [
    ...allTurnIncomes.map((inc) => [
      inc.source === 'POS' ? 'VENTA POS' : 'INGRESO CAJA',
      inc.id,
      inc.date,
      inc.category,
      inc.description,
      inc.paymentMethod,
      inc.responsible,
      inc.amount,
    ]),
    ...expenses.map((exp) => [
      'EGRESO',
      exp.id,
      exp.date,
      exp.category,
      exp.description,
      exp.paymentSource,
      exp.responsible,
      -exp.amount,
    ]),
  ];
}

export function buildBancosCsvRows(
  allBankAndDigitalMovements: readonly BankMovement[]
): (string | number)[][] {
  return allBankAndDigitalMovements.map((m) => [
    m.id,
    m.date,
    m.accountName,
    m.movementType,
    m.reference || 'S/R',
    m.concept,
    m.movementType === 'Ingreso' ? m.amount : -m.amount,
  ]);
}
