export interface CustomerOption {
  id: string;
  code?: string;
  docType?: string;
  nit: string;
  dv?: string;
  name: string;
  phone?: string;
  email?: string;
  city?: string;
  address?: string;
  contractId?: string;
  tariffId?: string;
  creditLimit?: number;
  currentDebt?: number;
}

export interface ContractOption {
  id: string;
  code: string;
  name: string;
  tariffId?: string;
}

export interface TariffOption {
  id: string;
  name: string;
  discountPct: number;
}

export interface ProductOption {
  id: string;
  code: string;
  name: string;
  category: string;
  stock: number;
  minStock: number;
  salePrice: number;
  taxPct: number;
}

export interface WarehouseOption {
  id: string;
  code?: string;
  name: string;
}

export interface VehicleOption {
  id: string;
  plate: string;
  brand: string;
  vehicleType?: string;
  modelYear?: string;
  customerId: string;
  customerName: string;
  currentKm: number;
  nextOilKm?: number;
  nextOilChangeKm?: number;
  soatExpiry?: string;
}

export interface WorkOrderOption {
  id: string;
  code?: string;
  status?: string;
  vehicleId?: string;
  plate?: string;
  customerId?: string;
  customerName?: string;
}

export interface WorkerOption {
  id: string;
  code: string;
  name: string;
  docNumber: string;
  specialty: string;
  commissionPct: number;
  phone: string;
  totalDayGross: number;
}

export interface ComandaOrderItemOption {
  itemId: string;
  productId: string;
  name: string;
  qty: number;
  price: number;
  note?: string;
}

export interface ComandaOrderOption {
  id: string;
  name: string;
  zone: string;
  waiter: string;
  status: string;
  orderCode?: string;
  channel?: string;
  orderStage?: string;
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: string;
  guests?: number;
  paymentHint?: string;
  openedAt?: string;
  items: ComandaOrderItemOption[];
  total: number;
}

export interface ComandaMenuOption {
  id: string;
  code: string;
  name: string;
  category: string;
  salePrice: number;
  taxPct?: number;
}

export interface FacturacionLookups {
  customers: CustomerOption[];
  contracts: ContractOption[];
  tariffs: TariffOption[];
  products: ProductOption[];
  warehouses: WarehouseOption[];
  vehicles: VehicleOption[];
  workOrders: WorkOrderOption[];
  workers: WorkerOption[];
  comandaOrders: ComandaOrderOption[];
  comandaMenu: ComandaMenuOption[];
}

export interface QuickCustomerInput {
  name: string;
  nit: string;
  docType: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  creditLimit: number;
}

export interface QuickVehicleInput {
  plate: string;
  brand: string;
  vehicleType: string;
  customerId: string;
  customerName: string;
  currentKm: number;
}
