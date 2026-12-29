import type {
  CreateEmployeeInput,
  CreatePayrollInput,
  Employee,
  NominaWorkspaceData,
} from './models';

export interface NominaRepository {
  getAll(): Promise<NominaWorkspaceData>;
  createEmployee(input: CreateEmployeeInput): Promise<Employee>;
  createPayroll(input: CreatePayrollInput): Promise<void>;
}
