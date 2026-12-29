import type {
  CreateEmployeeInput,
  CreatePayrollInput,
  Employee,
  EmployeeFormDraft,
  PayrollFormDraft,
  PayrollSettlement,
  PayrollTotals,
  ValidationResult,
} from './models';

export const PAYROLL_CSV_HEADERS: string[] = [
  'Colilla',
  'Fecha',
  'Código Empleado',
  'Colaborador',
  'Documento',
  'Cargo',
  'Periodo',
  'Salario Base',
  'Bonificaciones',
  'Deducciones',
  'Neto Pagado',
];

export function buildDefaultPeriod(now: Date = new Date()): string {
  const ym = now.toISOString().slice(0, 7);
  const half = now.getDate() <= 15 ? 'Q1 (1 al 15)' : 'Q2 (16 al 30)';
  return `${ym} — ${half}`;
}

export function computeHalfSalaryDefaults(monthlyBase: number): {
  readonly baseSalary: string;
  readonly deductions: string;
} {
  const halfSalary = monthlyBase > 0 ? Math.round(monthlyBase / 2) : 1423500;
  return {
    baseSalary: String(halfSalary),
    deductions: String(Math.round(halfSalary * 0.08)),
  };
}

export function computeAutoDeductions(baseSalaryRaw: string): string | null {
  const numericBase = Number(baseSalaryRaw || 0);
  if (Number.isFinite(numericBase) && numericBase > 0) {
    return String(Math.round(numericBase * 0.08));
  }
  return null;
}

export function computeExtrasBonuses(
  hoursRaw: string,
  rateRaw: string,
  commissionRaw: string
): string {
  const total =
    Math.max(0, Number(hoursRaw || 0) * Number(rateRaw || 0)) +
    Math.max(0, Number(commissionRaw || 0));
  return String(Math.round(total));
}

export function computeSpecialBonus(amountRaw: string): string {
  return String(Math.max(0, Math.round(Number(amountRaw || 0))));
}

export function computePayrollTotals(payrolls: readonly PayrollSettlement[]): PayrollTotals {
  let base = 0;
  let bonus = 0;
  let ded = 0;
  let net = 0;
  for (const p of payrolls) {
    base += Number(p.baseSalary || 0);
    bonus += Number(p.bonuses || 0);
    ded += Number(p.deductions || 0);
    net += Number(p.netPay || 0);
  }
  return { base, bonus, ded, net };
}

export function computeNetRatio(pay: PayrollSettlement): number {
  const grossEarned = Math.max(1, pay.baseSalary + pay.bonuses);
  return (pay.netPay / grossEarned) * 100;
}

export function filterPayrolls(
  payrolls: readonly PayrollSettlement[],
  searchQuery: string,
  employeeFilter: string
): PayrollSettlement[] {
  const q = searchQuery.trim().toLowerCase();
  return payrolls.filter((pay) => {
    if (employeeFilter && pay.employeeId !== employeeFilter) return false;
    if (!q) return true;
    return (
      pay.code.toLowerCase().includes(q) ||
      pay.employeeName.toLowerCase().includes(q) ||
      pay.employeeDoc.toLowerCase().includes(q) ||
      pay.period.toLowerCase().includes(q)
    );
  });
}

export function filterEmployees(
  employees: readonly Employee[],
  searchQuery: string
): Employee[] {
  const q = searchQuery.trim().toLowerCase();
  if (!q) return [...employees];
  return employees.filter(
    (emp) =>
      emp.code.toLowerCase().includes(q) ||
      emp.name.toLowerCase().includes(q) ||
      emp.docNumber.toLowerCase().includes(q) ||
      emp.position.toLowerCase().includes(q)
  );
}

export function countPayrollsByEmployee(
  payrolls: readonly PayrollSettlement[]
): ReadonlyMap<string, number> {
  const counts = new Map<string, number>();
  for (const p of payrolls) {
    counts.set(p.employeeId, (counts.get(p.employeeId) || 0) + 1);
  }
  return counts;
}

export function validateEmployeeDraft(
  draft: EmployeeFormDraft
): ValidationResult<CreateEmployeeInput> {
  const numSalary = Number(draft.baseSalary || 0);
  if (!draft.name.trim() || !draft.docNumber.trim() || !Number.isFinite(numSalary) || numSalary < 0) {
    return {
      ok: false,
      error: 'Completa el nombre, documento de identidad y salario contractual válido.',
    };
  }
  return {
    ok: true,
    input: {
      name: draft.name.trim(),
      docNumber: draft.docNumber.trim(),
      position: draft.position.trim(),
      baseSalary: numSalary,
      phone: draft.phone.trim(),
    },
  };
}

export function validatePayrollDraft(
  draft: PayrollFormDraft
): ValidationResult<CreatePayrollInput> {
  const numBase = Number(draft.baseSalary || 0);
  const numBonuses = Number(draft.bonuses || 0);
  const numDeductions = Number(draft.deductions || 0);

  if (!draft.employeeId || !draft.period.trim() || !Number.isFinite(numBase) || numBase <= 0) {
    return {
      ok: false,
      error: 'Selecciona un colaborador, periodo y un salario base mayor a cero.',
    };
  }
  if (
    !Number.isFinite(numBonuses) ||
    numBonuses < 0 ||
    !Number.isFinite(numDeductions) ||
    numDeductions < 0
  ) {
    return {
      ok: false,
      error: 'Las bonificaciones y deducciones no pueden ser negativas.',
    };
  }
  if (numBase + numBonuses - numDeductions < 0) {
    return {
      ok: false,
      error: 'Las deducciones no pueden superar el total devengado.',
    };
  }

  return {
    ok: true,
    input: {
      employeeId: draft.employeeId,
      period: draft.period.trim(),
      baseSalary: numBase,
      bonuses: numBonuses,
      deductions: numDeductions,
    },
  };
}

export function buildPayslipPayload(pay: PayrollSettlement): Record<string, unknown> {
  return {
    document_type: 'COMPROBANTE / DESPRENDIBLE DE PAGO DE NÓMINA',
    layout_variant: 'carta_membrete',
    document_number: pay.code,
    issue_date: pay.createdAt,
    customer_name: pay.employeeName,
    customer_nit: pay.employeeDoc,
    payment_method: 'Dispersión Salarial / Transferencia Bancaria',
    extra_fields: {
      'Código Colaborador': pay.employeeCode,
      'Cargo Contractual': pay.employeePosition,
      'Periodo Liquidado': pay.period,
    },
    items: [
      {
        code: 'DEV-01',
        description: 'Salario Básico Ordinario del Periodo',
        quantity: 1,
        unit_price: pay.baseSalary,
        subtotal: pay.baseSalary,
      },
      {
        code: 'DEV-02',
        description: 'Auxilio de Transporte, Horas Extra y Bonificaciones',
        quantity: 1,
        unit_price: pay.bonuses,
        subtotal: pay.bonuses,
      },
      {
        code: 'DED-01',
        description: 'Deducciones de Ley (Salud 4% + Pensión 4%) y Retenciones',
        quantity: 1,
        unit_price: -pay.deductions,
        subtotal: -pay.deductions,
      },
    ],
    subtotal: pay.baseSalary + pay.bonuses,
    discount_total: pay.deductions,
    grand_total: pay.netPay,
    notes:
      'Constancia de liquidación salarial y aportes de seguridad social. Firma del colaborador en señal de conformidad.',
  };
}

export function buildPayrollCsvRows(
  payrolls: readonly PayrollSettlement[]
): (readonly (string | number)[])[] {
  return payrolls.map((p) => [
    p.code,
    p.createdAt,
    p.employeeCode,
    p.employeeName,
    p.employeeDoc,
    p.employeePosition,
    p.period,
    p.baseSalary,
    p.bonuses,
    p.deductions,
    p.netPay,
  ]);
}
