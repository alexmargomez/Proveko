import type {
  ClientesSnapshot,
  Contract,
  CreateContractInput,
  CreateCustomerInput,
  CreateTariffInput,
  Customer,
  RegisterAbonoInput,
  Tariff,
} from './models';

export interface ClientesRepository {
  readonly fetchAll: () => Promise<ClientesSnapshot>;
  readonly createCustomer: (input: CreateCustomerInput) => Promise<Customer>;
  readonly deleteCustomer: (customerId: string) => Promise<void>;
  readonly registerAbono: (invoiceId: string, input: RegisterAbonoInput) => Promise<void>;
  readonly createTariff: (input: CreateTariffInput) => Promise<Tariff>;
  readonly createContract: (input: CreateContractInput) => Promise<Contract>;
}
