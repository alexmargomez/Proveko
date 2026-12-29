import { createScopedTransport, type HttpTransport } from '@platform/ui-sdk';
import type {
  AccountingVoucher,
  CreateAccountInput,
  CreateRetentionInput,
  CreateVoucherInput,
  NitApiValidation,
  PucAccount,
  RstSimulationInput,
  RstSimulationResult,
  SanctionCalcInput,
  SanctionCalcResult,
  SaveWorkingPaperInput,
  TaxRetention,
  UgppAuditInput,
  UgppAuditResult,
  WorkingPaper,
} from '../domain/models';
import type { ContabilidadRepository } from '../domain/ports';
import {
  mapContabilidadLookups,
  mapContabilidadSnapshot,
  type ContabilidadAllDto,
  type ContabilidadLookupsDto,
} from './mappers';

const CONTABILIDAD_API_PREFIX = '/api/v1/contabilidad';

export function createHttpContabilidadRepository(
  baseTransport: HttpTransport
): ContabilidadRepository {
  const scoped = createScopedTransport(baseTransport, CONTABILIDAD_API_PREFIX);

  return {
    async loadSnapshot() {
      const dto = await scoped.apiGet<ContabilidadAllDto>('/all');
      return mapContabilidadSnapshot(dto);
    },

    async loadLookups() {
      const dto = await scoped.apiGet<ContabilidadLookupsDto>('/lookups');
      return mapContabilidadLookups(dto);
    },

    async createPucAccount(input: CreateAccountInput) {
      const res = await scoped.apiPost<{ ok: boolean; pucAccount: PucAccount }>('/puc', input);
      return res.pucAccount;
    },

    async createVoucher(input: CreateVoucherInput) {
      const res = await scoped.apiPost<{ ok: boolean; voucher: AccountingVoucher }>(
        '/vouchers',
        input
      );
      return res.voucher;
    },

    async closePeriod(periodYm: string, notes: string) {
      await scoped.apiPost('/periods/close', { periodYm, notes });
    },

    async reopenPeriod(periodYm: string) {
      await scoped.apiDelete(`/periods/${encodeURIComponent(periodYm)}`);
    },

    async createRetention(input: CreateRetentionInput) {
      const res = await scoped.apiPost<{ ok: boolean; retention: TaxRetention }>(
        '/retentions',
        input
      );
      return res.retention;
    },

    async validateNit(nit: string) {
      const res = await scoped.apiGet<{ ok: boolean; result: NitApiValidation }>(
        `/nit/validate?nit=${encodeURIComponent(nit)}`
      );
      return res.result;
    },

    async runUgppAudit(input: UgppAuditInput) {
      const res = await scoped.apiPost<{ ok: boolean; result: UgppAuditResult }>(
        '/ugpp/audit',
        input
      );
      return res.result;
    },

    async simulateRst(input: RstSimulationInput) {
      const res = await scoped.apiPost<{ ok: boolean; result: RstSimulationResult }>(
        '/tax-planning/rst',
        input
      );
      return res.result;
    },

    async calculateSanction(input: SanctionCalcInput) {
      const res = await scoped.apiPost<{ ok: boolean; result: SanctionCalcResult }>(
        '/sanctions/calculate',
        input
      );
      return res.result;
    },

    async saveWorkingPaper(input: SaveWorkingPaperInput) {
      const res = await scoped.apiPost<{ ok: boolean; workingPaper: WorkingPaper }>(
        '/working-papers',
        input
      );
      return res.workingPaper;
    },
  };
}
