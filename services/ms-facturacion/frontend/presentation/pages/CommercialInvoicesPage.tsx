import React, { useState } from 'react';
import {
  PkDistributionStrip,
  PkKpiRow,
  PkLiveHeader,
  downloadCsvUtf8,
  formatCop,
} from '@platform/ui-sdk';
import type { CustomerOption, InvoiceRecord } from '../../domain/models';
import {
  extractInvoiceDateKey,
  isWorkshopInvoice,
  resolveDianStage,
} from '../../domain/rules';
import { CommercialInvoicesTable } from '../components/CommercialInvoicesTable';

export interface CommercialInvoicesPageProps {
  invoices: InvoiceRecord[];
  customers: CustomerOption[];
  nextInvoiceNumber: string;
  busy: boolean;
  invoicePill: string;
  onInvoicePillChange: (pill: string) => void;
  invoiceSearch: string;
  onInvoiceSearchChange: (q: string) => void;
  hasTallerBilling: boolean;
  hasDianModule: boolean;
  hasNotasModule: boolean;
  hasClientes: boolean;
  onCreateInvoice: () => void;
  onConfirmDraft: (invoiceId: string) => void;
  onSendInvoiceToDian: (invoiceId: string) => void;
  onEditInvoice: (inv: InvoiceRecord) => void;
  onOpenNoteForInvoice: (invoiceId: string) => void;
  onViewInvoice: (inv: InvoiceRecord) => void;
  onNavigateToReceivables: () => void;
}

export const CommercialInvoicesPage: React.FC<CommercialInvoicesPageProps> = ({
  invoices,
  customers,
  nextInvoiceNumber,
  busy,
  invoicePill,
  onInvoicePillChange,
  invoiceSearch,
  onInvoiceSearchChange,
  hasTallerBilling,
  hasDianModule,
  hasNotasModule,
  hasClientes,
  onCreateInvoice,
  onConfirmDraft,
  onSendInvoiceToDian,
  onEditInvoice,
  onOpenNoteForInvoice,
  onViewInvoice,
  onNavigateToReceivables,
}) => {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const activeConfirmed = invoices.filter(
    (iv) => (iv.docStatus || 'CONFIRMADA') !== 'BORRADOR' && iv.docStatus !== 'ANULADA_NC'
  );
  const draftsCount = invoices.filter((iv) => iv.docStatus === 'BORRADOR').length;
  const confirmedCount = invoices.filter(
    (iv) => (iv.docStatus || 'CONFIRMADA') === 'CONFIRMADA'
  ).length;
  const cxcCount = activeConfirmed.filter((iv) => iv.pendingBalance > 0).length;
  const workshopCount = invoices.filter(isWorkshopInvoice).length;

  const totalInvoicedAmount = activeConfirmed.reduce(
    (acc, iv) =>
      acc + Math.max(0, iv.total - (iv.creditedTotal || 0) + (iv.debitedTotal || 0)),
    0
  );
  const totalCollectedAmount = activeConfirmed.reduce((acc, iv) => acc + iv.amountPaid, 0);
  const totalPendingAmount = activeConfirmed.reduce((acc, iv) => acc + iv.pendingBalance, 0);
  const draftsTotalAmount = invoices
    .filter((iv) => iv.docStatus === 'BORRADOR')
    .reduce((acc, iv) => acc + iv.total, 0);

  const effectivePill =
    invoicePill === 'TALLER' && !hasTallerBilling ? 'ALL' : invoicePill;

  const filteredInvoices = invoices.filter((inv) => {
    const docSt = inv.docStatus || 'CONFIRMADA';
    if (effectivePill === 'BORRADOR' && docSt !== 'BORRADOR') return false;
    if (effectivePill === 'CONFIRMADA' && docSt !== 'CONFIRMADA') return false;
    if (effectivePill === 'CXC' && (docSt === 'BORRADOR' || inv.pendingBalance <= 0)) {
      return false;
    }
    if (effectivePill === 'TALLER' && !isWorkshopInvoice(inv)) return false;

    const invDate = extractInvoiceDateKey(inv.issueDate || inv.date);
    if (dateFrom && invDate && invDate < dateFrom) return false;
    if (dateTo && invDate && invDate > dateTo) return false;

    const q = invoiceSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      inv.id.toLowerCase().includes(q) ||
      inv.customerName.toLowerCase().includes(q) ||
      (inv.customerNit || '').toLowerCase().includes(q) ||
      (inv.plate || '').toLowerCase().includes(q) ||
      (inv.linkedTableId || '').toLowerCase().includes(q) ||
      (inv.linkedRoomId || '').toLowerCase().includes(q) ||
      (inv.purchaseOrderRef || '').toLowerCase().includes(q) ||
      (inv.actor || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="pk-stack">
      <PkKpiRow
        items={[
          { label: 'Facturas Confirmadas', value: String(confirmedCount), color: 'var(--pk-primary)' },
          { label: 'Facturación Neta Activa', value: formatCop(totalInvoicedAmount), color: 'var(--pk-navy)' },
          { label: 'Recaudo en Caja / Digital', value: formatCop(totalCollectedAmount), color: 'var(--pk-emerald)' },
          {
            label: 'Saldo en Cartera CxC',
            value: formatCop(totalPendingAmount),
            color: totalPendingAmount > 0 ? 'var(--pk-amber)' : 'var(--pk-muted)',
          },
          {
            label: 'Borradores Abiertos',
            value: String(draftsCount),
            color: draftsCount > 0 ? 'var(--pk-amber)' : 'var(--pk-muted)',
          },
        ]}
      />

      <PkDistributionStrip
        title="Composición Financiera de Cartera, Recaudo y Borradores"
        segments={[
          { label: 'Recaudado Pagado', value: totalCollectedAmount, displayValue: formatCop(totalCollectedAmount), color: '#10b981' },
          { label: 'Cartera CxC Pendiente', value: totalPendingAmount, displayValue: formatCop(totalPendingAmount), color: '#f59e0b' },
          { label: 'En Borrador (Sin afectar stock)', value: draftsTotalAmount, displayValue: formatCop(draftsTotalAmount), color: '#64748b' },
        ]}
      />

      <PkLiveHeader
        title="Facturas Comerciales"
        liveLabel="En vivo"
        subtitle="Ciclo comercial y fiscal de 4 etapas: 1. Borrador editable → 2. Confirmada (inventario y CxC) → 3. Envío DIAN → 4. Validación CUFE."
        pills={[
          { key: 'ALL', label: 'Todas', count: invoices.length },
          { key: 'BORRADOR', label: 'Borradores', count: draftsCount },
          { key: 'CONFIRMADA', label: 'Confirmadas', count: confirmedCount },
          { key: 'CXC', label: 'Con Saldo CxC', count: cxcCount },
          ...(hasTallerBilling
            ? [{ key: 'TALLER', label: 'Automotriz', count: workshopCount }]
            : []),
        ]}
        activePill={effectivePill}
        onPillChange={onInvoicePillChange}
        primaryActionLabel="+ Crear Factura"
        onPrimaryAction={onCreateInvoice}
        extraActions={
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <input
              type="date"
              className="pk-input"
              style={{ width: 145, minHeight: 38 }}
              aria-label="Desde fecha"
              title="Filtrar desde fecha"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
            />
            <input
              type="date"
              className="pk-input"
              style={{ width: 145, minHeight: 38 }}
              aria-label="Hasta fecha"
              title="Filtrar hasta fecha"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
            />
            {(dateFrom || dateTo) && (
              <button
                type="button"
                className="pk-btn pk-btn-ghost pk-btn-sm"
                onClick={() => {
                  setDateFrom('');
                  setDateTo('');
                }}
              >
                Limpiar fechas
              </button>
            )}
            <input
              className="pk-input"
              style={{ minWidth: 'min(100%, 220px)', minHeight: 38 }}
              placeholder="🔎 Buscar N°, cliente, NIT, comanda..."
              value={invoiceSearch}
              onChange={(e) => onInvoiceSearchChange(e.target.value)}
            />
            <button
              type="button"
              className="pk-btn pk-btn-outline pk-btn-sm"
              onClick={() =>
                downloadCsvUtf8(
                  'ventas_facturacion_4_etapas.csv',
                  [
                    'Consecutivo',
                    'Modalidad',
                    'EtapaComercial',
                    'EtapaDIAN',
                    'Fecha',
                    'Cliente',
                    'NIT',
                    'Total',
                    'Pagado',
                    'SaldoCxC',
                    'CUFE',
                  ],
                  invoices.map((inv) => [
                    inv.id,
                    inv.invoiceType || 'MOSTRADOR',
                    inv.docStatus || 'CONFIRMADA',
                    resolveDianStage(inv.dianStage, inv.cufe),
                    inv.issueDate || inv.date || '',
                    inv.customerName,
                    inv.customerNit,
                    inv.total,
                    inv.amountPaid,
                    inv.pendingBalance,
                    inv.cufe || '',
                  ])
                )
              }
            >
              📥 CSV
            </button>
          </div>
        }
      />

      <CommercialInvoicesTable
        invoices={filteredInvoices}
        customers={customers}
        nextInvoiceNumber={nextInvoiceNumber}
        busy={busy}
        hasDianModule={hasDianModule}
        hasNotasModule={hasNotasModule}
        hasClientes={hasClientes}
        onConfirmDraft={onConfirmDraft}
        onSendInvoiceToDian={onSendInvoiceToDian}
        onEditInvoice={onEditInvoice}
        onOpenNoteForInvoice={onOpenNoteForInvoice}
        onViewInvoice={onViewInvoice}
        onNavigateToReceivables={onNavigateToReceivables}
      />
    </div>
  );
};
