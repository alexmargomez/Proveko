import type { Employee, NominaWorkspaceData, PayrollSettlement } from '../domain/models';

export interface EmployeeDto {
  readonly id: string;
  readonly code?: string;
  readonly name?: string;
  readonly docNumber?: string;
  readonly position?: string;
  readonly baseSalary?: number;
  readonly phone?: string;
  readonly active?: boolean;
  readonly createdAt?: string;
}

export interface PayrollSettlementDto {
  readonly id: string;
  readonly code?: string;
  readonly employeeId?: string;
  readonly employeeCode?: string;
  readonly employeeName?: string;
  readonly employeeDoc?: string;
  readonly employeePosition?: string;
  readonly period?: string;
  readonly baseSalary?: number;
  readonly bonuses?: number;
  readonly deductions?: number;
  readonly netPay?: number;
  readonly createdAt?: string;
}

export interface NominaAllDto {
  readonly ok?: boolean;
  readonly nextCode?: string;
  readonly nextEmployeeCode?: string;
  readonly employees?: EmployeeDto[];
  readonly payrolls?: PayrollSettlementDto[];
}

export interface CreateEmployeeResponseDto {
  readonly ok?: boolean;
  readonly employee: EmployeeDto;
}

export function mapEmployeeDto(dto: EmployeeDto): Employee {
  return {
    id: dto.id,
    code: dto.code || '',
    name: dto.name || '',
    docNumber: dto.docNumber || '',
    position: dto.position || '',
    baseSalary: Number(dto.baseSalary || 0),
    phone: dto.phone || '',
    active: dto.active !== false,
    createdAt: dto.createdAt || '',
  };
}

export function mapPayrollSettlementDto(dto: PayrollSettlementDto): PayrollSettlement {
  return {
    id: dto.id,
    code: dto.code || '',
    employeeId: dto.employeeId || '',
    employeeCode: dto.employeeCode || '',
    employeeName: dto.employeeName || '',
    employeeDoc: dto.employeeDoc || '',
    employeePosition: dto.employeePosition || '',
    period: dto.period || '',
    baseSalary: Number(dto.baseSalary || 0),
    bonuses: Number(dto.bonuses || 0),
    deductions: Number(dto.deductions || 0),
    netPay: Number(dto.netPay || 0),
    createdAt: dto.createdAt || '',
  };
}

export function mapNominaAllDto(dto: NominaAllDto): NominaWorkspaceData {
  return {
    nextCode: dto.nextCode || 'NOM-301',
    nextEmployeeCode: dto.nextEmployeeCode || 'EMP-101',
    employees: Array.isArray(dto.employees) ? dto.employees.map(mapEmployeeDto) : [],
    payrolls: Array.isArray(dto.payrolls) ? dto.payrolls.map(mapPayrollSettlementDto) : [],
  };
}
