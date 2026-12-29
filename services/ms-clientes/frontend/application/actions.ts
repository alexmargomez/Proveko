import type {
  ClientesSnapshot,
  Contract,
  CreateContractInput,
  CreateCustomerInput,
  CreateTariffInput,
  Customer,
  RegisterAbonoInput,
  Tariff,
} from '../domain/models';
import type { ClientesRepository } from '../domain/ports';

export interface ClientesActions {
  readonly loadSnapshot: () => Promise<ClientesSnapshot>;
  readonly createCustomer: (input: CreateCustomerInput) => Promise<Customer>;
  readonly deleteCustomer: (customerId: string) => Promise<void>;
  readonly registerAbono: (invoiceId: string, input: RegisterAbonoInput) => Promise<void>;
  readonly createTariff: (input: CreateTariffInput) => Promise<Tariff>;
  readonly createContract: (input: CreateContractInput) => Promise<Contract>;
}

export function createClientesActions(repository: ClientesRepository): ClientesActions {
  return {
    loadSnapshot: () => repository.fetchAll(),

    createCustomer: (input) =>
      repository.createCustomer({
        name: input.name.trim(),
        nit: input.nit.trim(),
        phone: input.phone.trim(),
        email: input.email.trim(),
        address: input.address.trim(),
        contractId: input.contractId,
        tariffId: input.tariffId,
        creditLimit: Number.isFinite(input.creditLimit) && input.creditLimit > 0 ? input.creditLimit : 0,
      }),

    deleteCustomer: (customerId) => repository.deleteCustomer(customerId),

    registerAbono: (invoiceId, input) =>
      repository.registerAbono(invoiceId, {
        amount: Number.isFinite(input.amount) ? input.amount : 0,
        method: input.method,
        note: input.note.trim(),
      }),

    createTariff: (input) =>
      repository.createTariff({
        name: input.name.trim(),
        discountPct: Number.isFinite(input.discountPct) ? input.discountPct : 0,
      }),

    createContract: (input) =>
      repository.createContract({
        name: input.name.trim(),
        entityNit: input.entityNit.trim(),
        tariffId: input.tariffId,
        budgetCeiling: Number.isFinite(input.budgetCeiling) ? input.budgetCeiling : 0,
      }),
  };
}
