import type {
  Employee,
  EmployeeFormDraft,
  NominaWorkspaceData,
  PayrollFormDraft,
} from '../domain/models';
import type { NominaRepository } from '../domain/ports';
import { validateEmployeeDraft, validatePayrollDraft } from '../domain/rules';

export type ActionOutcome<T = void> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly error: string };

export async function loadNominaWorkspace(
  repository: NominaRepository
): Promise<NominaWorkspaceData> {
  return repository.getAll();
}

export async function registerEmployeeAction(
  repository: NominaRepository,
  draft: EmployeeFormDraft
): Promise<ActionOutcome<Employee>> {
  const validation = validateEmployeeDraft(draft);
  if (!validation.ok) return validation;
  const employee = await repository.createEmployee(validation.input);
  return { ok: true, data: employee };
}

export async function createPayrollAction(
  repository: NominaRepository,
  draft: PayrollFormDraft
): Promise<ActionOutcome> {
  const validation = validatePayrollDraft(draft);
  if (!validation.ok) return validation;
  await repository.createPayroll(validation.input);
  return { ok: true, data: undefined };
}
