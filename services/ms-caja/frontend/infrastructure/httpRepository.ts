import { createScopedTransport, type HttpTransport } from '@platform/ui-sdk';
import type {
  CajaSummary,
  CreateBankMovementInput,
  CreateExpenseInput,
  CreateIncomeInput,
  PosFeedData,
} from '../domain/models';
import type { CajaRepository } from '../domain/ports';
import {
  mapCajaSummaryDto,
  mapPosFeedDto,
  type CajaSummaryDto,
  type PosFeedDto,
} from './mappers';

const CAJA_API_PREFIX = '/api/v1/caja';

export function createHttpCajaRepository(baseTransport: HttpTransport): CajaRepository {
  const scoped = createScopedTransport(baseTransport, CAJA_API_PREFIX);

  return {
    async getSummary(): Promise<CajaSummary> {
      const dto = await scoped.apiGet<CajaSummaryDto>('/summary');
      return mapCajaSummaryDto(dto);
    },

    async getPosFeed(): Promise<PosFeedData> {
      const dto = await scoped.apiGet<PosFeedDto>('/pos-feed');
      return mapPosFeedDto(dto);
    },

    async createIncome(input: CreateIncomeInput): Promise<void> {
      await scoped.apiPost('/incomes', input);
    },

    async createExpense(input: CreateExpenseInput): Promise<void> {
      await scoped.apiPost('/expenses', input);
    },

    async deleteExpense(expenseId: string): Promise<void> {
      await scoped.apiDelete(`/expenses/${encodeURIComponent(expenseId)}`);
    },

    async createBankMovement(input: CreateBankMovementInput): Promise<void> {
      await scoped.apiPost('/bank-movements', input);
    },
  };
}
