import { createScopedTransport, type HttpTransport } from '@platform/ui-sdk';
import type { ClientesRepository } from '../domain/ports';
import {
  mapClientesSnapshot,
  type ClientesAllDto,
  type CreatedContractDto,
  type CreatedCustomerDto,
  type CreatedTariffDto,
} from './mappers';

const CLIENTES_API_PREFIX = '/api/v1/clientes';

export function createHttpClientesRepository(baseTransport: HttpTransport): ClientesRepository {
  const http = createScopedTransport(baseTransport, CLIENTES_API_PREFIX);

  return {
    async fetchAll() {
      const dto = await http.apiGet<ClientesAllDto>('/all');
      return mapClientesSnapshot(dto);
    },

    async createCustomer(input) {
      const res = await http.apiPost<CreatedCustomerDto>('/customers', input);
      return res.customer;
    },

    async deleteCustomer(customerId) {
      await http.apiDelete<{ ok: boolean }>(`/customers/${encodeURIComponent(customerId)}`);
    },

    async registerAbono(invoiceId, input) {
      await http.apiPost(`/receivables/${encodeURIComponent(invoiceId)}/abono`, input);
    },

    async createTariff(input) {
      const res = await http.apiPost<CreatedTariffDto>('/tariffs', input);
      return res.tariff;
    },

    async createContract(input) {
      const res = await http.apiPost<CreatedContractDto>('/contracts', input);
      return res.contract;
    },
  };
}
