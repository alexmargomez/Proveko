import React from 'react';
import {
  ModuleGate,
  PkKpiRow,
  PkLiveHeader,
  PkPrintButton,
  PkProcessNodes,
  formatCop,
  useLicensing,
} from '@platform/ui-sdk';
import type {
  CustomerOption,
  InvoiceRecord,
  VehicleOption,
} from '../../domain/models';
import {
  buildFourStageNodes,
  buildInvoicePrintPayload,
  isWorkshopInvoice,
} from '../../domain/rules';

export interface WorkshopBillingPageProps {
  invoices: InvoiceRecord[];
  customers: CustomerOption[];
  vehicles: VehicleOption[];
  onCreateWorkshopInvoice: () => void;
  onEditInvoice: (inv: InvoiceRecord) => void;
}

export const WorkshopBillingPage: React.FC<WorkshopBillingPageProps> = ({
  invoices,
  customers,
  vehicles,
  onCreateWorkshopInvoice,
  onEditInvoice,
}) => {
  const { hasService } = useLicensing();

  if (!hasService('ms-taller')) {
    return null;
  }

  const workshopInvoices = invoices.filter(isWorkshopInvoice);
  const workshopTotal = workshopInvoices
    .filter((inv) => inv.docStatus !== 'BORRADOR')
    .reduce((acc, inv) => acc + inv.total, 0);

  return (
    <ModuleGate module="facturas_taller">
      <div className="pk-stack">
        <PkKpiRow
          items={[
            {
              label: 'Facturas Automotrices',
              value: String(workshopInvoices.length),
              color: 'var(--pk-primary)',
            },
            {
              label: 'Facturación Confirmada Taller',
              value: formatCop(workshopTotal),
              color: 'var(--pk-emerald)',
            },
            { label: 'Placas Registradas', value: String(vehicles.length) },
          ]}
        />

        <PkLiveHeader
          title="Facturación Especializada Automotriz"
          liveLabel="En vivo"
          subtitle="Liquidación de placas, kilometraje, órdenes de trabajo y comisiones técnicas."
          primaryActionLabel="+ Crear Factura Automotriz"
          onPrimaryAction={onCreateWorkshopInvoice}
        />

        <div className="pk-card">
          <div className="pk-card-body">
            <div className="pk-table-wrap">
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Factura</th>
                    <th>Placa / Vehículo</th>
                    <th>Cliente</th>
                    <th>Técnico</th>
                    <th>Ciclo 4 Etapas</th>
                    <th>Total</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {workshopInvoices.map((inv) => (
                    <tr key={inv.id}>
                      <td>
                        <strong>{inv.id}</strong>
                        <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>
                          {inv.issueDate || inv.date}
                        </div>
                      </td>
                      <td>
                        <span className="pk-badge pk-badge-blue">
                          {inv.plate || 'TALLER'}
                        </span>
                        <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>
                          {inv.workshopMeta?.vehicleBrand || ''}
                        </div>
                      </td>
                      <td>{inv.customerName}</td>
                      <td>{inv.mechanicName || '— Sin asignar —'}</td>
                      <td style={{ minWidth: 230 }}>
                        <PkProcessNodes
                          compact
                          steps={buildFourStageNodes(inv.docStatus, inv.dianStage, inv.cufe)}
                        />
                      </td>
                      <td>
                        <strong>{formatCop(inv.total)}</strong>
                      </td>
                      <td>
                        <div className="pk-row-actions">
                          {inv.editable && (
                            <button
                              type="button"
                              className="pk-btn pk-btn-outline pk-btn-sm"
                              onClick={() => onEditInvoice(inv)}
                            >
                              ✏️ Editar
                            </button>
                          )}
                          <PkPrintButton
                            label="🖨️ Imprimir"
                            payload={buildInvoicePrintPayload(inv, customers)}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                  {workshopInvoices.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 24 }}
                      >
                        No hay facturas con placa emitidas todavía.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </ModuleGate>
  );
};
