import {
  EMPTY_POS_FEED,
  type BankMovementFormDraft,
  type CajaSummary,
  type ExpenseFormDraft,
  type IncomeFormDraft,
  type PosFeedData,
} from '../domain/models';
import type { CajaRepository } from '../domain/ports';
import {
  validateBankMovementDraft,
  validateExpenseDraft,
  validateIncomeDraft,
} from '../domain/rules';

export interface CajaWorkspaceSnapshot {
  readonly summary: CajaSummary | null;
  readonly posFeed: PosFeedData;
}

export type ActionOutcome =
  | { readonly ok: true }
  | { readonly ok: false; readonly error: string };

export async function loadCajaWorkspace(
  repository: CajaRepository,
  hasFacturacionService: boolean
): Promise<CajaWorkspaceSnapshot> {
  const summaryPromise: Promise<CajaSummary | null> = repository.getSummary().catch(() => null);
  const posFeedPromise: Promise<PosFeedData> = hasFacturacionService
    ? repository.getPosFeed().catch(() => EMPTY_POS_FEED)
    : Promise.resolve(EMPTY_POS_FEED);

  const [summary, posFeed] = await Promise.all([summaryPromise, posFeedPromise]);
  return { summary, posFeed };
}

export async function registerIncomeAction(
  repository: CajaRepository,
  draft: IncomeFormDraft
): Promise<ActionOutcome> {
  const validation = validateIncomeDraft(draft);
  if (!validation.ok) return validation;
  await repository.createIncome(validation.input);
  return { ok: true };
}

export async function registerExpenseAction(
  repository: CajaRepository,
  draft: ExpenseFormDraft
): Promise<ActionOutcome> {
  const validation = validateExpenseDraft(draft);
  if (!validation.ok) return validation;
  await repository.createExpense(validation.input);
  return { ok: true };
}

export async function annulExpenseAction(
  repository: CajaRepository,
  expenseId: string
): Promise<void> {
  await repository.deleteExpense(expenseId);
}

export async function registerBankMovementAction(
  repository: CajaRepository,
  draft: BankMovementFormDraft
): Promise<ActionOutcome> {
  const validation = validateBankMovementDraft(draft);
  if (!validation.ok) return validation;
  await repository.createBankMovement(validation.input);
  return { ok: true };
}
