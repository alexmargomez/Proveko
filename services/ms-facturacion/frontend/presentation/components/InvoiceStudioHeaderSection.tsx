import React from 'react';
import {
  PkAutoCodeInput,
  PkProgressBar,
  PkSelect,
  formatCop,
} from '@platform/ui-sdk';
import type {
  ComandaOrderOption,
  ContractOption,
  CustomerOption,
  VehicleOption,
  WorkerOption,
} from '../../domain/models';
import type { StudioFormSnapshot } from '../../domain/rules';
import { InvoiceComandaBanner } from './InvoiceComandaBanner';
import { WorkshopOrderBillingBox } from './WorkshopOrderBillingBox';

export interface InvoiceStudioHeaderSectionProps {
  documentNumber: string;
  form: StudioFormSnapshot;
  patchForm: (patch: Partial<StudioFormSnapshot>) => void;
  hasClientes: boolean;
  hasTallerModule: boolean;
  customers: CustomerOption[];
  contracts: ContractOption[];
  vehicles: VehicleOption[];
  workers: WorkerOption[];
  selectedCustomer: CustomerOption | undefined;
  openComandaOrdersCount: number;
  selectedComandaOrder: ComandaOrderOption | null;
  grandTotal: number;
  pendingBalancePreview: number;
  onSelectCustomer: (custId: string) => void;
  onSelectVehicle: (vehId: string) => void;
  onOpenNewCustomerModal: () => void;
  onOpenNewVehicleModal: () => void;
  onOpenComandaDialog: () => void;
}

export const InvoiceStudioHeaderSection: React.FC<InvoiceStudioHeaderSectionProps> = ({
  documentNumber,
  form,
  patchForm,
  hasClientes,
  hasTallerModule,
  customers,
  contracts,
  vehicles,
  workers,
  selectedCustomer,
  openComandaOrdersCount,
  selectedComandaOrder,
  grandTotal,
  pendingBalancePreview,
  onSelectCustomer,
  onSelectVehicle,
  onOpenNewCustomerModal,
  onOpenNewVehicleModal,
  onOpenComandaDialog,
}) => {
  const customerSelectItems: CustomerOption[] = [
    { id: '', nit: '222222222222', name: 'Consumidor Final Mostrador' },
    ...customers,
  ];

  return (
    <div className="pk-card">
      <div className="pk-card-head">
        <div className="pk-card-title">
          🧾 1. Datos Principales del Adquiriente y Encabezado
        </div>
        <span className="pk-badge pk-badge-blue">{documentNumber}</span>
      </div>
      <div className="pk-card-body">
        <div className="pk-form-grid cols-2">
          <PkAutoCodeInput label="Numeración Documento" value={documentNumber} />
          <PkSelect
            label="Directorio de Clientes"
            items={customerSelectItems}
            value={form.customerId}
            onChange={onSelectCustomer}
            getValue={(c) => c.id}
            getLabel={(c) => `${c.name} (${c.nit})`}
            onCreateNew={hasClientes ? onOpenNewCustomerModal : undefined}
            createLabel="+ Nuevo Cliente"
            searchable
          />
          <div className="pk-field">
            <label>Razón Social / Nombre en Factura</label>
            <input
              value={form.customerName}
              onChange={(e) => patchForm({ customerName: e.target.value })}
              placeholder="Consumidor Final Mostrador"
            />
          </div>
          <div className="pk-field">
            <label>NIT / Identificación Tributaria</label>
            <input
              value={form.customerNit}
              onChange={(e) => patchForm({ customerNit: e.target.value })}
              placeholder="Ej: 901.245.880-1"
            />
          </div>
        </div>

        {(form.invoiceType === 'COMANDA' || form.linkedTableId !== '') && (
          <InvoiceComandaBanner
            linkedTableId={form.linkedTableId}
            openComandaOrdersCount={openComandaOrdersCount}
            selectedComandaOrder={selectedComandaOrder}
            onOpenComandaDialog={onOpenComandaDialog}
            onClearTable={() => patchForm({ linkedTableId: '' })}
          />
        )}

        {form.invoiceType === 'TALLER' && hasTallerModule && (
          <WorkshopOrderBillingBox
            vehicles={vehicles}
            workers={workers}
            vehicleId={form.vehicleId}
            onVehicleChange={onSelectVehicle}
            currentKm={form.currentKm}
            onCurrentKmChange={(val) => patchForm({ currentKm: val })}
            nextOilKm={form.nextOilKm}
            onNextOilKmChange={(val) => patchForm({ nextOilKm: val })}
            mechanicId={form.mechanicId}
            onMechanicChange={(val) => patchForm({ mechanicId: val })}
            workOrderId={form.workOrderId}
            onWorkOrderIdChange={(val) => patchForm({ workOrderId: val })}
            onOpenNewVehicleModal={onOpenNewVehicleModal}
          />
        )}

        {form.invoiceType === 'CORPORATIVA_CXC' && (
          <div
            style={{
              marginTop: 16,
              padding: '16px 18px',
              borderRadius: 12,
              border: '1px solid #c7d2fe',
              background: '#eef2ff',
            }}
          >
            <strong style={{ fontSize: 13, color: '#3730a3', display: 'block', marginBottom: 12 }}>
              🏢 Condiciones Corporativas, Convenio y Cartera CxC
            </strong>
            <div className="pk-form-grid">
              <div className="pk-field">
                <label>Orden de Compra (OC)</label>
                <input
                  value={form.purchaseOrderRef}
                  onChange={(e) => patchForm({ purchaseOrderRef: e.target.value })}
                  placeholder="Ej: OC-2026-890"
                />
              </div>
              <div className="pk-field">
                <label>Fecha de Vencimiento Factura</label>
                <input
                  type="date"
                  value={form.dueDate}
                  onChange={(e) => patchForm({ dueDate: e.target.value })}
                />
              </div>
              <div className="pk-field">
                <label>Abono Inicial Recibido Hoy ($)</label>
                <input
                  type="number"
                  min={0}
                  max={grandTotal}
                  value={form.amountPaidInput}
                  onChange={(e) => patchForm({ amountPaidInput: e.target.value })}
                  placeholder="0 para 100% crédito"
                />
              </div>
              {contracts.length > 0 && (
                <div className="pk-col-span-full">
                  <PkSelect
                    label="Convenio Comercial Asociado"
                    items={[{ id: '', code: '', name: '— Sin convenio específico —' }, ...contracts]}
                    value={form.contractId}
                    onChange={(val) => patchForm({ contractId: val })}
                    getValue={(ct) => ct.id}
                    getLabel={(ct) => (ct.id ? `${ct.code} — ${ct.name}` : ct.name)}
                  />
                </div>
              )}
            </div>
            {selectedCustomer && (selectedCustomer.creditLimit || 0) > 0 && (
              <div style={{ marginTop: 12 }}>
                <PkProgressBar
                  label={`Uso de Cupo Autorizado (${formatCop(selectedCustomer.creditLimit || 0)})`}
                  valueLabel={formatCop((selectedCustomer.currentDebt || 0) + pendingBalancePreview)}
                  pct={
                    (((selectedCustomer.currentDebt || 0) + pendingBalancePreview) /
                      Math.max(1, selectedCustomer.creditLimit || 1)) *
                    100
                  }
                  tone={
                    (selectedCustomer.currentDebt || 0) + pendingBalancePreview >
                    (selectedCustomer.creditLimit || 0)
                      ? 'rose'
                      : 'blue'
                  }
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
