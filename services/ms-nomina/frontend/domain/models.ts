export interface Employee {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly docNumber: string;
  readonly position: string;
  readonly baseSalary: number;
  readonly phone: string;
  readonly active: boolean;
  readonly createdAt: string;
}

export interface PayrollSettlement {
  readonly id: string;
  readonly code: string;
  readonly employeeId: string;
  readonly employeeCode: string;
  readonly employeeName: string;
  readonly employeeDoc: string;
  readonly employeePosition: string;
  readonly period: string;
  readonly baseSalary: number;
  readonly bonuses: number;
  readonly deductions: number;
  readonly netPay: number;
  readonly createdAt: string;
}

export interface NominaWorkspaceData {
  readonly nextCode: string;
  readonly nextEmployeeCode: string;
  readonly employees: Employee[];
  readonly payrolls: PayrollSettlement[];
}

export interface CreateEmployeeInput {
  readonly name: string;
  readonly docNumber: string;
  readonly position: string;
  readonly baseSalary: number;
  readonly phone: string;
}

export interface EmployeeFormDraft {
  readonly name: string;
  readonly docNumber: string;
  readonly position: string;
  readonly baseSalary: string;
  readonly phone: string;
}

export interface CreatePayrollInput {
  readonly employeeId: string;
  readonly period: string;
  readonly baseSalary: number;
  readonly bonuses: number;
  readonly deductions: number;
}

export interface PayrollFormDraft {
  readonly employeeId: string;
  readonly period: string;
  readonly baseSalary: string;
  readonly bonuses: string;
  readonly deductions: string;
}

export interface PayrollTotals {
  readonly base: number;
  readonly bonus: number;
  readonly ded: number;
  readonly net: number;
}

export type NominaPillTab = 'payrolls' | 'employees';
export type NominaDisplayMode = 'board' | 'table';
export type PayrollModeKey = 'ordinaria' | 'extras_comisiones' | 'bonificacion_especial';

export interface PayrollTypeCardSpec {
  readonly key: PayrollModeKey;
  readonly icon: string;
  readonly title: string;
  readonly description: string;
  readonly badge: string;
}

export interface SpecialBonusPreset {
  readonly amount: string;
  readonly label: string;
}

export type ValidationResult<T> =
  | { readonly ok: true; readonly input: T }
  | { readonly ok: false; readonly error: string };

export const PAYROLL_TYPE_CARDS: PayrollTypeCardSpec[] = [
  {
    key: 'ordinaria',
    icon: '📋',
    title: 'Liquidación Ordinaria Mensual/Quincenal',
    description:
      'Salario contractual del periodo con auxilio legal y deducción automática de salud y pensión (8%).',
    badge: 'Ordinaria',
  },
  {
    key: 'extras_comisiones',
    icon: '⏱️',
    title: 'Liquidación con Horas Extra y Comisiones',
    description: 'Activa calculadora asistida de horas extra diurnas/nocturnas y comisiones comerciales.',
    badge: 'Recargos',
  },
  {
    key: 'bonificacion_especial',
    icon: '🎯',
    title: 'Bonificación / Novedad Especial',
    description:
      'Integra incentivos por metas operativas, rodamiento o bonificaciones extralegales del periodo.',
    badge: 'Incentivo',
  },
];

export const SPECIAL_BONUS_PRESETS: readonly SpecialBonusPreset[] = [
  { amount: '200000', label: '+$200.000 Meta' },
  { amount: '450000', label: '+$450.000 Desempeño' },
  { amount: '750000', label: '+$750.000 Bono Sénior' },
];
