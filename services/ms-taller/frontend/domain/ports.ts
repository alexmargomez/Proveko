import type {
  CreateOrderInput,
  CreateVehicleInput,
  CreateWorkerInput,
  CustomerOption,
  SettlementRecord,
  TallerState,
  Vehicle,
  WorkOrder,
  Worker,
} from './models';

export interface TallerRepository {
  getState(): Promise<TallerState>;
  getCustomerLookups(): Promise<CustomerOption[]>;
  createVehicle(input: CreateVehicleInput): Promise<Vehicle>;
  deleteVehicle(vehicleId: string): Promise<void>;
  createOrder(input: CreateOrderInput): Promise<WorkOrder>;
  advanceOrderStage(orderId: string, status: string): Promise<void>;
  createWorker(input: CreateWorkerInput): Promise<Worker>;
  settleWorker(workerId: string): Promise<SettlementRecord>;
}
