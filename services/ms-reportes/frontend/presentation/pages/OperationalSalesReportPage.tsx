import React, { useMemo, useState } from 'react';
import {
  PkKpiRow,
  PkLiveHeader,
  PkSimpleSelect,
  downloadCsvUtf8,
  formatCop,
} from '@platform/ui-sdk';
import { buildSectionPrintPayload, matchesDateRange } from '../../domain/rules';
import { ReportFilterToolbar } from '../components/ReportFilterToolbar';
import { ReportSectionActions } from '../components/ReportSectionActions';
import type { CommonSectionProps } from '../components/sectionProps';
import { VentasReportTables } from '../components/VentasReportTables';

export const VentasReportSection: React.FC<CommonSectionProps> = ({
  data,
  canExportCsv,
  onRefresh,
  onOpenModule,
}) => {
  const [subTab, setSubTab] = useState<'facturas' | 'notas' | 'cotizaciones'>('facturas');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [search, setSearch] = useState('');

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.invoices.filter((inv) => {
      const rawDate = inv.issueDate || inv.date || inv.createdAt;
      if (!matchesDateRange(rawDate, dateFrom, dateTo)) return false;
      const docSt = (inv.docStatus || 'CONFIRMADA').toUpperCase();
      if (statusFilter === 'PAID' && (docSt === 'BORRADOR' || inv.pendingBalance > 0)) return false;
      if (statusFilter === 'CXC' && (docSt === 'BORRADOR' || inv.pendingBalance <= 0)) return false;
      if (statusFilter === 'DRAFT' && docSt !== 'BORRADOR') return false;
      if (!q) return true;
      return (
        (inv.code || inv.id).toLowerCase().includes(q) ||
        (inv.customerName || '').toLowerCase().includes(q) ||
        (inv.customerNit || '').toLowerCase().includes(q) ||
        (inv.paymentMethod || '').toLowerCase().includes(q)
      );
    });
  }, [data.invoices, dateFrom, dateTo, statusFilter, search]);

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.adjustmentNotes.filter((n) => {
      if (!matchesDateRange(n.issueDate, dateFrom, dateTo)) return false;
      if (!q) return true;
      return (
        n.id.toLowerCase().includes(q) ||
        n.invoiceId.toLowerCase().includes(q) ||
        (n.customerName || '').toLowerCase().includes(q)
      );
    });
  }, [data.adjustmentNotes, dateFrom, dateTo, search]);

  const filteredQuotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.quotes.filter((qt) => {
      if (!matchesDateRange(qt.createdAt, dateFrom, dateTo)) return false;
      if (!q) return true;
      return (
        qt.id.toLowerCase().includes(q) ||
        (qt.customerName || '').toLowerCase().includes(q) ||
        (qt.customerNit || '').toLowerCase().includes(q)
      );
    });
  }, [data.quotes, dateFrom, dateTo, search]);

  const confirmedInvoices = filteredInvoices.filter(
    (iv) => (iv.docStatus || 'CONFIRMADA').toUpperCase() !== 'BORRADOR'
  );
  const totalBilled = confirmedInvoices.reduce((s, iv) => s + Number(iv.total || 0), 0);
  const totalCollected = confirmedInvoices.reduce((s, iv) => s + Number(iv.amountPaid || 0), 0);
  const totalCxc = confirmedInvoices.reduce((s, iv) => s + Number(iv.pendingBalance || 0), 0);
  const dianAccepted = confirmedInvoices.filter(
    (iv) => Boolean(iv.cufe) || (iv.dianStage || '').toUpperCase() === 'ACEPTADA'
  ).length;

  const printPayload = buildSectionPrintPayload({
    reportTitle: 'Reporte de Ventas y Facturación Comercial',
    docPrefix: 'RPT-VEN',
    extraFields: {
      'Facturas Confirmadas': String(confirmedInvoices.length),
      'Ventas Facturadas': formatCop(totalBilled),
      Recaudado: formatCop(totalCollected),
      'Saldo Cartera CxC': formatCop(totalCxc),
      'Aceptadas DIAN': String(dianAccepted),
    },
    rows: confirmedInvoices.map((iv) => ({
      code: iv.code || iv.id,
      description: `${iv.customerName} (${iv.issueDate || iv.date || '—'})`,
      qty: 1,
      unitPrice: iv.total,
      subtotal: iv.total,
    })),
    grandTotal: totalBilled,
  });

  const exportCsv = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    if (subTab === 'notas') {
      downloadCsvUtf8(
        `reporte_notas_ajuste_${stamp}.csv`,
        ['Nota', 'Tipo', 'Factura Origen', 'Fecha', 'Cliente', 'Motivo', 'Total COP'],
        filteredNotes.map((n) => [
          n.id,
          n.noteKind === 'DEBIT' ? 'Nota Débito' : 'Nota Crédito',
          n.invoiceId,
          n.issueDate,
          n.customerName,
          n.reasonDescription || '',
          n.total,
        ])
      );
      return;
    }
    if (subTab === 'cotizaciones') {
      downloadCsvUtf8(
        `reporte_cotizaciones_${stamp}.csv`,
        ['Cotización', 'Fecha', 'Cliente', 'NIT', 'Vigencia', 'Estado', 'Total COP'],
        filteredQuotes.map((q) => [
          q.id,
          q.createdAt,
          q.customerName,
          q.customerNit || '',
          q.validUntil || '',
          q.status || 'Activa',
          q.total,
        ])
      );
      return;
    }
    downloadCsvUtf8(
      `reporte_ventas_facturacion_${stamp}.csv`,
      [
        'Documento',
        'Fecha',
        'Cliente',
        'NIT',
        'Medio de Pago',
        'Subtotal',
        'Impuestos',
        'Total',
        'Recaudado',
        'Saldo CxC',
        'Estado Fiscal',
      ],
      filteredInvoices.map((iv) => [
        iv.code || iv.id,
        iv.issueDate || iv.date || iv.createdAt || '',
        iv.customerName,
        iv.customerNit || '',
        iv.paymentMethod || 'Contado',
        iv.subtotal ?? iv.total,
        iv.taxTotal ?? 0,
        iv.total,
        iv.amountPaid,
        iv.pendingBalance,
        iv.cufe ? 'ACEPTADA DIAN' : iv.docStatus || 'CONFIRMADA',
      ])
    );
  };

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Reporte de Ventas y Facturación"
        subtitle="Facturas emitidas, recaudo por medio de pago, cartera generada, validación DIAN, notas de ajuste y cotizaciones."
        pills={[
          { key: 'facturas', label: 'Facturas de Venta', count: data.invoices.length },
          { key: 'notas', label: 'Notas Crédito / Débito', count: data.adjustmentNotes.length },
          { key: 'cotizaciones', label: 'Cotizaciones', count: data.quotes.length },
        ]}
        activePill={subTab}
        onPillChange={(k) => setSubTab(k as 'facturas' | 'notas' | 'cotizaciones')}
        extraActions={
          <ReportSectionActions
            canExportCsv={canExportCsv}
            onRefresh={onRefresh}
            onExportCsv={exportCsv}
            printPayload={printPayload}
            onOpenModule={onOpenModule}
            openModuleLabel="Ir a Facturación →"
          />
        }
      />

      <PkKpiRow
        items={[
          { label: 'Facturación Confirmada', value: formatCop(totalBilled), color: 'var(--pk-primary)' },
          { label: 'Recaudo Ingresado', value: formatCop(totalCollected), color: 'var(--pk-emerald)' },
          { label: 'Saldo Cartera CxC', value: formatCop(totalCxc), color: 'var(--pk-amber)' },
          {
            label: 'Validadas DIAN (CUFE)',
            value: `${dianAccepted} / ${confirmedInvoices.length}`,
            color: 'var(--pk-navy)',
          },
        ]}
      />

      <div className="pk-card">
        <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div className="pk-card-title">
            {subTab === 'facturas'
              ? `Detalle de Facturas (${filteredInvoices.length})`
              : subTab === 'notas'
              ? `Notas Crédito y Débito (${filteredNotes.length})`
              : `Cotizaciones Emitidas (${filteredQuotes.length})`}
          </div>
          <ReportFilterToolbar
            dateFrom={dateFrom}
            dateTo={dateTo}
            onDateFrom={setDateFrom}
            onDateTo={setDateTo}
            search={search}
            onSearch={setSearch}
            placeholder="Buscar N°, cliente, NIT o pago..."
            extraFilter={
              subTab === 'facturas' ? (
                <div style={{ minWidth: 185 }}>
                  <PkSimpleSelect
                    compact
                    ariaLabel="Estado de factura"
                    value={statusFilter}
                    onChange={setStatusFilter}
                    options={[
                      { value: 'ALL', label: 'Todos los estados' },
                      { value: 'PAID', label: 'Pagadas al 100%' },
                      { value: 'CXC', label: 'Con Saldo CxC' },
                      { value: 'DRAFT', label: 'En Borrador' },
                    ]}
                  />
                </div>
              ) : undefined
            }
          />
        </div>
        <div className="pk-card-body">
          <div className="pk-table-wrap">
            <VentasReportTables
              subTab={subTab}
              invoices={filteredInvoices}
              notes={filteredNotes}
              quotes={filteredQuotes}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
