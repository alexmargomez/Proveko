import type {
  CajaSummary,
  CreateBankMovementInput,
  CreateExpenseInput,
  CreateIncomeInput,
  PosFeedData,
} from './models';

export interface CajaRepository {
  getSummary(): Promise<CajaSummary>;
  getPosFeed(): Promise<PosFeedData>;
  createIncome(input: CreateIncomeInput): Promise<void>;
  createExpense(input: CreateExpenseInput): Promise<void>;
  deleteExpense(expenseId: string): Promise<void>;
  createBankMovement(input: CreateBankMovementInput): Promise<void>;
}
