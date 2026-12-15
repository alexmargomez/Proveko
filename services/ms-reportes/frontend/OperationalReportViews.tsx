import React, { useMemo, useState } from 'react';
import {
  PkKpiRow,
  PkLiveHeader,
  PkPrintButton,
  PkSimpleSelect,
  downloadCsvUtf8,
  formatCop,
} from '@platform/ui-sdk';
import {
  AllModulesDataset,
  buildSectionPrintPayload,
  formatDateTimeLabel,
  matchesDateRange,
} from './reportesTypes';

interface CommonSectionProps {
  data: AllModulesDataset;
  canExportCsv: boolean;
  onRefresh: () => void;
  onOpenModule: () => void;
}

const DateAndSearchToolbar: React.FC<{
  dateFrom?: string;
  dateTo?: string;
  onDateFrom?: (v: string) => void;
  onDateTo?: (v: string) => void;
  search: string;
  onSearch: (v: string) => void;
  placeholder: string;
  extraFilter?: React.ReactNode;
}> = ({
  dateFrom,
  dateTo,
  onDateFrom,
  onDateTo,
  search,
  onSearch,
  placeholder,
  extraFilter,
}) => (
  <div className="pk-row-actions" style={{ flexWrap: 'wrap', gap: 8 }}>
    {onDateFrom && onDateTo && (
      <>
        <input
          type="date"
          className="pk-input"
          style={{ width: 145, minHeight: 36 }}
          aria-label="Desde fecha"
          title="Desde fecha"
          value={dateFrom || ''}
          onChange={(e) => onDateFrom(e.target.value)}
        />
        <input
          type="date"
          className="pk-input"
          style={{ width: 145, minHeight: 36 }}
          aria-label="Hasta fecha"
          title="Hasta fecha"
          value={dateTo || ''}
          onChange={(e) => onDateTo(e.target.value)}
        />
        {(dateFrom || dateTo) && (
          <button
            type="button"
            className="pk-btn pk-btn-ghost pk-btn-sm"
            onClick={() => {
              onDateFrom('');
              onDateTo('');
            }}
          >
            Limpiar fechas
          </button>
        )}
      </>
    )}
    {extraFilter}
    <input
      className="pk-input"
      style={{ minWidth: 'min(100%, 230px)', minHeight: 36 }}
      placeholder={placeholder}
      value={search}
      onChange={(e) => onSearch(e.target.value)}
    />
  </div>
);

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
      'Recaudado': formatCop(totalCollected),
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
          <div className="pk-row-actions">
            <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={onRefresh}>
              Actualizar
            </button>
            {canExportCsv && (
              <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={exportCsv}>
                Exportar CSV
              </button>
            )}
            <PkPrintButton label="Imprimir" variant="primary" payload={printPayload} />
            <button type="button" className="pk-btn pk-btn-ghost pk-btn-sm" onClick={onOpenModule}>
              Ir a Facturación →
            </button>
          </div>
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
          <DateAndSearchToolbar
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
            {subTab === 'facturas' ? (
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Documento</th>
                    <th>Fecha</th>
                    <th>Cliente / NIT</th>
                    <th>Medio de Pago</th>
                    <th>Total</th>
                    <th>Recaudado</th>
                    <th>Saldo CxC</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInvoices.map((iv) => (
                    <tr key={iv.id}>
                      <td style={{ fontWeight: 800 }}>{iv.code || iv.id}</td>
                      <td>{formatDateTimeLabel(iv.issueDate || iv.date || iv.createdAt)}</td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{iv.customerName}</div>
                        <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>{iv.customerNit || '—'}</div>
                      </td>
                      <td>{iv.paymentMethod || 'Contado'}</td>
                      <td style={{ fontWeight: 800 }}>{formatCop(iv.total)}</td>
                      <td style={{ color: 'var(--pk-emerald)', fontWeight: 700 }}>
                        {formatCop(iv.amountPaid)}
                      </td>
                      <td
                        style={{
                          color: iv.pendingBalance > 0 ? 'var(--pk-amber)' : 'var(--pk-muted)',
                          fontWeight: iv.pendingBalance > 0 ? 700 : 400,
                        }}
                      >
                        {formatCop(iv.pendingBalance)}
                      </td>
                      <td>
                        <span
                          className={`pk-badge ${
                            iv.docStatus === 'BORRADOR'
                              ? 'pk-badge-slate'
                              : iv.pendingBalance > 0
                              ? 'pk-badge-amber'
                              : 'pk-badge-emerald'
                          }`}
                        >
                          {iv.cufe ? 'Aceptada DIAN' : iv.status || iv.docStatus || 'Confirmada'}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {filteredInvoices.length === 0 && (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                        No se encontraron facturas para los criterios seleccionados.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            ) : subTab === 'notas' ? (
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Nota</th>
                    <th>Tipo</th>
                    <th>Factura Origen</th>
                    <th>Fecha</th>
                    <th>Cliente</th>
                    <th>Causal</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredNotes.map((n) => (
                    <tr key={n.id}>
                      <td style={{ fontWeight: 800 }}>{n.id}</td>
                      <td>
                        <span
                          className={`pk-badge ${
                            n.noteKind === 'DEBIT' ? 'pk-badge-blue' : 'pk-badge-amber'
                          }`}
                        >
                          {n.noteKind === 'DEBIT' ? 'Nota Débito' : 'Nota Crédito'}
                        </span>
                      </td>
                      <td>{n.invoiceId}</td>
                      <td>{n.issueDate}</td>
                      <td>{n.customerName}</td>
                      <td>{n.reasonDescription || 'Ajuste comercial'}</td>
                      <td style={{ fontWeight: 800 }}>{formatCop(n.total)}</td>
                    </tr>
                  ))}
                  {filteredNotes.length === 0 && (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                        No hay notas crédito o débito en el rango seleccionado.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            ) : (
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Cotización</th>
                    <th>Fecha</th>
                    <th>Cliente / NIT</th>
                    <th>Vigencia</th>
                    <th>Estado</th>
                    <th>Total Cotizado</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredQuotes.map((qt) => (
                    <tr key={qt.id}>
                      <td style={{ fontWeight: 800 }}>{qt.id}</td>
                      <td>{qt.createdAt}</td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{qt.customerName}</div>
                        <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>{qt.customerNit || '—'}</div>
                      </td>
                      <td>{qt.validUntil || '—'}</td>
                      <td>
                        <span className="pk-badge pk-badge-blue">{qt.status || 'Activa'}</span>
                      </td>
                      <td style={{ fontWeight: 800 }}>{formatCop(qt.total)}</td>
                    </tr>
                  ))}
                  {filteredQuotes.length === 0 && (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                        No hay cotizaciones registradas para los filtros seleccionados.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const InventarioReportSection: React.FC<CommonSectionProps> = ({
  data,
  canExportCsv,
  onRefresh,
  onOpenModule,
}) => {
  const [subTab, setSubTab] = useState<'valorizado' | 'kardex'>('valorizado');
  const [stockFilter, setStockFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [search, setSearch] = useState('');

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.products.filter((p) => {
      const isLow = Number(p.stock || 0) <= Number(p.minStock || 0);
      if (stockFilter === 'LOW' && !isLow) return false;
      if (stockFilter === 'OK' && isLow) return false;
      if (!q) return true;
      return (
        p.code.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q) ||
        (p.warehouseName || '').toLowerCase().includes(q)
      );
    });
  }, [data.products, stockFilter, search]);

  const filteredKardex = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.kardex.filter((k) => {
      if (!matchesDateRange(k.date, dateFrom, dateTo)) return false;
      if (!q) return true;
      return (
        (k.productCode || '').toLowerCase().includes(q) ||
        (k.productName || '').toLowerCase().includes(q) ||
        (k.type || '').toLowerCase().includes(q) ||
        (k.reference || '').toLowerCase().includes(q)
      );
    });
  }, [data.kardex, dateFrom, dateTo, search]);

  const totalCost = filteredProducts.reduce((s, p) => s + p.costPrice * p.stock, 0);
  const totalSale = filteredProducts.reduce((s, p) => s + p.salePrice * p.stock, 0);
  const lowAlerts = filteredProducts.filter((p) => p.stock <= p.minStock).length;

  const printPayload = buildSectionPrintPayload({
    reportTitle: 'Reporte de Inventario Valorizado y Existencias',
    docPrefix: 'RPT-INV',
    extraFields: {
      'Referencias Listadas': String(filteredProducts.length),
      'Valorizado a Costo': formatCop(totalCost),
      'Valorizado a Venta': formatCop(totalSale),
      'Utilidad Bruta Potencial': formatCop(totalSale - totalCost),
      'Alertas Stock Mínimo': String(lowAlerts),
    },
    rows: filteredProducts.map((p) => ({
      code: p.code,
      description: `${p.name} (${p.category})`,
      qty: p.stock,
      unitPrice: p.costPrice,
      subtotal: p.costPrice * p.stock,
    })),
    grandTotal: totalCost,
  });

  const exportCsv = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    if (subTab === 'kardex') {
      downloadCsvUtf8(
        `reporte_kardex_${stamp}.csv`,
        ['Fecha', 'Movimiento', 'SKU', 'Producto', 'Bodega', 'Cantidad', 'Costo Unit.', 'Saldo Final', 'Referencia'],
        filteredKardex.map((k) => [
          k.date,
          k.type,
          k.productCode,
          k.productName,
          k.warehouseName || 'Principal',
          k.qty,
          k.unitCost,
          k.balanceAfter,
          k.reference || '',
        ])
      );
      return;
    }
    downloadCsvUtf8(
      `reporte_inventario_valorizado_${stamp}.csv`,
      [
        'SKU',
        'Producto',
        'Categoría',
        'Bodega',
        'Stock Actual',
        'Stock Mínimo',
        'Costo Unitario',
        'Precio Venta',
        'Valorizado Costo',
        'Valorizado Venta',
      ],
      filteredProducts.map((p) => [
        p.code,
        p.name,
        p.category,
        p.warehouseName || 'Principal',
        p.stock,
        p.minStock,
        p.costPrice,
        p.salePrice,
        p.costPrice * p.stock,
        p.salePrice * p.stock,
      ])
    );
  };

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Reporte de Inventario y Kardex"
        subtitle="Valorización de existencias a costo y precio comercial, margen bruto potencial, alertas de reposición y trazabilidad Kardex."
        pills={[
          { key: 'valorizado', label: 'Inventario Valorizado', count: data.products.length },
          { key: 'kardex', label: 'Movimientos de Kardex', count: data.kardex.length },
        ]}
        activePill={subTab}
        onPillChange={(k) => setSubTab(k as 'valorizado' | 'kardex')}
        extraActions={
          <div className="pk-row-actions">
            <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={onRefresh}>
              Actualizar
            </button>
            {canExportCsv && (
              <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={exportCsv}>
                Exportar CSV
              </button>
            )}
            <PkPrintButton label="Imprimir" variant="primary" payload={printPayload} />
            <button type="button" className="pk-btn pk-btn-ghost pk-btn-sm" onClick={onOpenModule}>
              Ir a Inventario →
            </button>
          </div>
        }
      />

      <PkKpiRow
        items={[
          { label: 'Capital en Costo', value: formatCop(totalCost), color: 'var(--pk-navy)' },
          { label: 'Valor Comercial Venta', value: formatCop(totalSale), color: 'var(--pk-primary)' },
          {
            label: 'Margen Bruto Potencial',
            value: formatCop(totalSale - totalCost),
            color: 'var(--pk-emerald)',
          },
          {
            label: 'Alertas Bajo Mínimo',
            value: `${lowAlerts} ref.`,
            color: lowAlerts > 0 ? 'var(--pk-rose)' : 'var(--pk-emerald)',
          },
        ]}
      />

      <div className="pk-card">
        <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div className="pk-card-title">
            {subTab === 'valorizado'
              ? `Catálogo Valorizado (${filteredProducts.length})`
              : `Bitácora de Kardex (${filteredKardex.length})`}
          </div>
          <DateAndSearchToolbar
            dateFrom={subTab === 'kardex' ? dateFrom : undefined}
            dateTo={subTab === 'kardex' ? dateTo : undefined}
            onDateFrom={subTab === 'kardex' ? setDateFrom : undefined}
            onDateTo={subTab === 'kardex' ? setDateTo : undefined}
            search={search}
            onSearch={setSearch}
            placeholder={
              subTab === 'valorizado'
                ? 'Buscar SKU, producto, categoría o bodega...'
                : 'Buscar SKU, producto, tipo o documento...'
            }
            extraFilter={
              subTab === 'valorizado' ? (
                <div style={{ minWidth: 195 }}>
                  <PkSimpleSelect
                    compact
                    ariaLabel="Nivel de stock"
                    value={stockFilter}
                    onChange={setStockFilter}
                    options={[
                      { value: 'ALL', label: 'Todas las existencias' },
                      { value: 'LOW', label: 'Solo alertas bajo mínimo' },
                      { value: 'OK', label: 'Solo nivel óptimo' },
                    ]}
                  />
                </div>
              ) : undefined
            }
          />
        </div>
        <div className="pk-card-body">
          <div className="pk-table-wrap">
            {subTab === 'valorizado' ? (
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Producto / Categoría</th>
                    <th>Bodega</th>
                    <th>Stock / Mín.</th>
                    <th>Costo Unit.</th>
                    <th>Precio Venta</th>
                    <th>Valorizado Costo</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((p) => {
                    const low = p.stock <= p.minStock;
                    return (
                      <tr key={p.id}>
                        <td style={{ fontWeight: 800 }}>{p.code}</td>
                        <td>
                          <div style={{ fontWeight: 700 }}>{p.name}</div>
                          <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>{p.category}</div>
                        </td>
                        <td>{p.warehouseName || 'Principal'}</td>
                        <td style={{ fontWeight: 700 }}>
                          {p.stock} <span style={{ color: 'var(--pk-muted)', fontWeight: 400 }}>/ {p.minStock}</span>
                        </td>
                        <td>{formatCop(p.costPrice)}</td>
                        <td>{formatCop(p.salePrice)}</td>
                        <td style={{ fontWeight: 800 }}>{formatCop(p.costPrice * p.stock)}</td>
                        <td>
                          <span className={`pk-badge ${low ? 'pk-badge-rose' : 'pk-badge-emerald'}`}>
                            {low ? 'Reponer' : 'Óptimo'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredProducts.length === 0 && (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                        No se encontraron referencias para el filtro actual.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            ) : (
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Tipo Movimiento</th>
                    <th>Producto</th>
                    <th>Bodega</th>
                    <th>Cant.</th>
                    <th>Saldo Final</th>
                    <th>Referencia</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredKardex.map((k) => (
                    <tr key={k.id}>
                      <td>{formatDateTimeLabel(k.date)}</td>
                      <td>
                        <span className="pk-badge pk-badge-blue">{k.type}</span>
                      </td>
                      <td>
                        <strong>{k.productCode}</strong> · {k.productName}
                      </td>
                      <td>{k.warehouseName || 'Principal'}</td>
                      <td style={{ fontWeight: 700 }}>{k.qty}</td>
                      <td>{k.balanceAfter}</td>
                      <td>{k.reference || '—'}</td>
                    </tr>
                  ))}
                  {filteredKardex.length === 0 && (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                        No hay movimientos de Kardex en el periodo consultado.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const ClientesReportSection: React.FC<CommonSectionProps> = ({
  data,
  canExportCsv,
  onRefresh,
  onOpenModule,
}) => {
  const [subTab, setSubTab] = useState<'clientes' | 'cxc' | 'convenios'>('clientes');
  const [debtFilter, setDebtFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const getDebt = (c: { currentDebt?: number; balance?: number }) =>
    Math.max(0, Number(c.currentDebt ?? c.balance ?? 0));

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.customers.filter((c) => {
      const debt = getDebt(c);
      if (debtFilter === 'DEBT' && debt <= 0) return false;
      if (debtFilter === 'CLEAN' && debt > 0) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.nit || '').toLowerCase().includes(q) ||
        (c.code || '').toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q)
      );
    });
  }, [data.customers, debtFilter, search]);

  const totalDebt = data.customers.reduce((s, c) => s + getDebt(c), 0);
  const totalCreditLimit = data.customers.reduce((s, c) => s + Number(c.creditLimit || 0), 0);
  const debtorsCount = data.customers.filter((c) => getDebt(c) > 0).length;

  const printPayload = buildSectionPrintPayload({
    reportTitle: 'Reporte de Clientes y Estado de Cartera CxC',
    docPrefix: 'RPT-CLI',
    extraFields: {
      'Clientes Registrados': String(data.customers.length),
      'Clientes con Saldo CxC': String(debtorsCount),
      'Cartera Total por Cobrar': formatCop(totalDebt),
      'Cupo Total Otorgado': formatCop(totalCreditLimit),
    },
    rows: filteredCustomers.map((c) => ({
      code: c.code || c.nit || c.id,
      description: `${c.name} (${c.nit})`,
      qty: 1,
      unitPrice: getDebt(c),
      subtotal: getDebt(c),
    })),
    grandTotal: totalDebt,
  });

  const exportCsv = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    if (subTab === 'cxc') {
      downloadCsvUtf8(
        `reporte_facturas_cxc_${stamp}.csv`,
        ['Factura', 'Fecha Emisión', 'Cliente', 'NIT', 'Total Factura', 'Saldo Pendiente COP'],
        data.pendingInvoices.map((r) => [
          r.invoiceNumber || r.invoiceId,
          r.issueDate,
          r.customerName,
          r.customerNit,
          r.invoiceTotal,
          r.pendingBalance,
        ])
      );
      return;
    }
    downloadCsvUtf8(
      `reporte_clientes_cartera_${stamp}.csv`,
      ['Código', 'Cliente / Razón Social', 'NIT / Documento', 'Teléfono', 'Correo', 'Cupo Crédito', 'Deuda Actual CxC'],
      filteredCustomers.map((c) => [
        c.code || c.id,
        c.name,
        c.nit,
        c.phone || '',
        c.email || '',
        c.creditLimit || 0,
        getDebt(c),
      ])
    );
  };

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Reporte de Clientes y Cartera CxC"
        subtitle="Directorio comercial, exposición crediticia, cuentas por cobrar activas y ejecución de convenios corporativos."
        pills={[
          { key: 'clientes', label: 'Clientes y Cupos', count: data.customers.length },
          { key: 'cxc', label: 'Facturas por Cobrar', count: data.pendingInvoices.length },
          { key: 'convenios', label: 'Convenios y Contratos', count: data.contracts.length },
        ]}
        activePill={subTab}
        onPillChange={(k) => setSubTab(k as 'clientes' | 'cxc' | 'convenios')}
        extraActions={
          <div className="pk-row-actions">
            <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={onRefresh}>
              Actualizar
            </button>
            {canExportCsv && (
              <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={exportCsv}>
                Exportar CSV
              </button>
            )}
            <PkPrintButton label="Imprimir" variant="primary" payload={printPayload} />
            <button type="button" className="pk-btn pk-btn-ghost pk-btn-sm" onClick={onOpenModule}>
              Ir a Clientes →
            </button>
          </div>
        }
      />

      <PkKpiRow
        items={[
          { label: 'Directorio Total', value: `${data.customers.length} clientes`, color: 'var(--pk-primary)' },
          { label: 'Cartera CxC Activa', value: formatCop(totalDebt), color: 'var(--pk-amber)' },
          { label: 'Cuentas con Saldo', value: String(debtorsCount), color: 'var(--pk-rose)' },
          { label: 'Convenios Vigentes', value: String(data.contracts.length), color: 'var(--pk-emerald)' },
        ]}
      />

      <div className="pk-card">
        <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div className="pk-card-title">
            {subTab === 'clientes'
              ? `Estado de Clientes (${filteredCustomers.length})`
              : subTab === 'cxc'
              ? `Facturas Pendientes de Recaudo (${data.pendingInvoices.length})`
              : `Convenios Corporativos (${data.contracts.length})`}
          </div>
          <DateAndSearchToolbar
            search={search}
            onSearch={setSearch}
            placeholder="Buscar cliente, NIT o teléfono..."
            extraFilter={
              subTab === 'clientes' ? (
                <div style={{ minWidth: 185 }}>
                  <PkSimpleSelect
                    compact
                    ariaLabel="Filtro cartera"
                    value={debtFilter}
                    onChange={setDebtFilter}
                    options={[
                      { value: 'ALL', label: 'Todos los clientes' },
                      { value: 'DEBT', label: 'Con deuda CxC activa' },
                      { value: 'CLEAN', label: 'Al día ($0 saldo)' },
                    ]}
                  />
                </div>
              ) : undefined
            }
          />
        </div>
        <div className="pk-card-body">
          <div className="pk-table-wrap">
            {subTab === 'clientes' ? (
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Cliente / Razón Social</th>
                    <th>Contacto</th>
                    <th>Cupo Crédito</th>
                    <th>Deuda Actual CxC</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCustomers.map((c) => {
                    const debt = getDebt(c);
                    return (
                      <tr key={c.id}>
                        <td style={{ fontWeight: 800 }}>{c.code || c.id.toUpperCase()}</td>
                        <td>
                          <div style={{ fontWeight: 700 }}>{c.name}</div>
                          <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>NIT: {c.nit}</div>
                        </td>
                        <td>{c.phone || c.email || '—'}</td>
                        <td>{formatCop(c.creditLimit || 0)}</td>
                        <td style={{ fontWeight: 800, color: debt > 0 ? 'var(--pk-amber)' : 'var(--pk-navy)' }}>
                          {formatCop(debt)}
                        </td>
                        <td>
                          <span className={`pk-badge ${debt > 0 ? 'pk-badge-amber' : 'pk-badge-emerald'}`}>
                            {debt > 0 ? 'Con Saldo CxC' : 'Al Día'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredCustomers.length === 0 && (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                        No se encontraron clientes para el filtro aplicado.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            ) : subTab === 'cxc' ? (
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Factura</th>
                    <th>Fecha Emisión</th>
                    <th>Cliente / NIT</th>
                    <th>Total Original</th>
                    <th>Saldo Pendiente</th>
                  </tr>
                </thead>
                <tbody>
                  {data.pendingInvoices.map((r) => (
                    <tr key={r.invoiceId}>
                      <td style={{ fontWeight: 800 }}>{r.invoiceNumber || r.invoiceId}</td>
                      <td>{r.issueDate}</td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{r.customerName}</div>
                        <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>{r.customerNit}</div>
                      </td>
                      <td>{formatCop(r.invoiceTotal)}</td>
                      <td style={{ fontWeight: 800, color: 'var(--pk-amber)' }}>
                        {formatCop(r.pendingBalance)}
                      </td>
                    </tr>
                  ))}
                  {data.pendingInvoices.length === 0 && (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                        Sin facturas pendientes por cobrar actualmente.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            ) : (
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Convenio / Entidad</th>
                    <th>Techo Presupuestal</th>
                    <th>Ejecutado</th>
                    <th>Disponible</th>
                  </tr>
                </thead>
                <tbody>
                  {data.contracts.map((ct) => (
                    <tr key={ct.id}>
                      <td style={{ fontWeight: 800 }}>{ct.code}</td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{ct.name}</div>
                        <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>NIT {ct.entityNit}</div>
                      </td>
                      <td>{formatCop(ct.budgetCeiling)}</td>
                      <td>{formatCop(ct.consumedAmount)}</td>
                      <td style={{ fontWeight: 800, color: 'var(--pk-emerald)' }}>
                        {formatCop(ct.availableBalance)}
                      </td>
                    </tr>
                  ))}
                  {data.contracts.length === 0 && (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                        No hay convenios corporativos registrados.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const CajaReportSection: React.FC<CommonSectionProps> = ({
  data,
  canExportCsv,
  onRefresh,
  onOpenModule,
}) => {
  const [subTab, setSubTab] = useState<'egresos' | 'ingresos' | 'bancos'>('egresos');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [search, setSearch] = useState('');

  const unifiedIncomes = useMemo(() => {
    const list = [...data.incomes];
    const seenIds = new Set(list.map((i) => (i.code || i.id).toUpperCase()));
    for (const inv of data.invoices) {
      if ((inv.docStatus || 'CONFIRMADA').toUpperCase() === 'BORRADOR') continue;
      if (Number(inv.amountPaid || 0) <= 0) continue;
      const key = (inv.code || inv.id).toUpperCase();
      if (seenIds.has(key)) continue;
      list.push({
        id: `pos-${inv.id}`,
        code: inv.code || inv.id,
        date: inv.issueDate || inv.date || inv.createdAt,
        concept: `Recaudo Factura ${inv.code || inv.id}`,
        customerName: inv.customerName,
        paymentMethod: inv.paymentMethod || 'Efectivo',
        amount: inv.amountPaid,
      });
    }
    return list;
  }, [data.incomes, data.invoices]);

  const filteredExpenses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.expenses.filter((e) => {
      if (!matchesDateRange(e.date || e.createdAt, dateFrom, dateTo)) return false;
      if (!q) return true;
      return (
        (e.code || e.id).toLowerCase().includes(q) ||
        (e.category || '').toLowerCase().includes(q) ||
        (e.description || '').toLowerCase().includes(q) ||
        (e.responsible || '').toLowerCase().includes(q)
      );
    });
  }, [data.expenses, dateFrom, dateTo, search]);

  const filteredIncomes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return unifiedIncomes.filter((inc) => {
      if (!matchesDateRange(inc.date || inc.createdAt, dateFrom, dateTo)) return false;
      if (!q) return true;
      return (
        (inc.code || inc.id).toLowerCase().includes(q) ||
        (inc.concept || '').toLowerCase().includes(q) ||
        (inc.customerName || '').toLowerCase().includes(q) ||
        (inc.paymentMethod || '').toLowerCase().includes(q)
      );
    });
  }, [unifiedIncomes, dateFrom, dateTo, search]);

  const totalIn = filteredIncomes.reduce((s, i) => s + Number(i.amount || 0), 0);
  const totalOut = filteredExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const netBalance = totalIn - totalOut;

  const printPayload = buildSectionPrintPayload({
    reportTitle: 'Reporte de Caja, Ingresos y Gastos Operativos',
    docPrefix: 'RPT-CAJ',
    extraFields: {
      'Total Ingresos': formatCop(totalIn),
      'Total Egresos y Gastos': formatCop(totalOut),
      'Flujo Neto de Tesorería': formatCop(netBalance),
      'Comprobantes de Gasto': String(filteredExpenses.length),
    },
    rows: [
      ...filteredIncomes.slice(0, 30).map((i) => ({
        code: i.code || i.id,
        description: `[INGRESO] ${i.concept || i.customerName || 'Recaudo'} (${i.paymentMethod || 'Caja'})`,
        qty: 1,
        unitPrice: i.amount,
        subtotal: i.amount,
      })),
      ...filteredExpenses.slice(0, 30).map((e) => ({
        code: e.code || e.id,
        description: `[EGRESO] ${e.category} — ${e.description}`,
        qty: 1,
        unitPrice: -e.amount,
        subtotal: -e.amount,
      })),
    ],
    grandTotal: netBalance,
  });

  const exportCsv = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    if (subTab === 'ingresos') {
      downloadCsvUtf8(
        `reporte_ingresos_caja_${stamp}.csv`,
        ['Comprobante', 'Fecha', 'Concepto / Tercero', 'Medio de Pago', 'Valor COP'],
        filteredIncomes.map((i) => [
          i.code || i.id,
          i.date || i.createdAt || '',
          i.concept || i.customerName || 'Recaudo',
          i.paymentMethod || i.channel || 'Efectivo',
          i.amount,
        ])
      );
      return;
    }
    downloadCsvUtf8(
      `reporte_gastos_caja_${stamp}.csv`,
      ['Consecutivo', 'Fecha', 'Categoría', 'Descripción', 'Origen Fondos', 'Responsable', 'Valor COP'],
      filteredExpenses.map((e) => [
        e.code || e.id,
        e.date || e.createdAt || '',
        e.category,
        e.description,
        e.paymentSource || 'Caja',
        e.responsible || 'Operador',
        e.amount,
      ])
    );
  };

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Reporte de Caja, Ingresos y Gastos"
        subtitle="Arqueo de ingresos en efectivo y medios digitales frente a comprobantes de egreso y conciliación bancaria."
        pills={[
          { key: 'egresos', label: 'Gastos y Egresos', count: data.expenses.length },
          { key: 'ingresos', label: 'Ingresos Consolidados', count: unifiedIncomes.length },
          { key: 'bancos', label: 'Movimientos Bancarios', count: data.bankMovements.length },
        ]}
        activePill={subTab}
        onPillChange={(k) => setSubTab(k as 'egresos' | 'ingresos' | 'bancos')}
        extraActions={
          <div className="pk-row-actions">
            <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={onRefresh}>
              Actualizar
            </button>
            {canExportCsv && (
              <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={exportCsv}>
                Exportar CSV
              </button>
            )}
            <PkPrintButton label="Imprimir" variant="primary" payload={printPayload} />
            <button type="button" className="pk-btn pk-btn-ghost pk-btn-sm" onClick={onOpenModule}>
              Ir a Caja →
            </button>
          </div>
        }
      />

      <PkKpiRow
        items={[
          { label: 'Ingresos del Periodo', value: formatCop(totalIn), color: 'var(--pk-emerald)' },
          { label: 'Gastos y Egresos', value: formatCop(totalOut), color: 'var(--pk-rose)' },
          {
            label: 'Flujo Neto de Caja',
            value: formatCop(netBalance),
            color: netBalance >= 0 ? 'var(--pk-primary)' : 'var(--pk-rose)',
          },
          {
            label: 'Movimientos Bancarios',
            value: String(data.bankMovements.length),
            color: 'var(--pk-navy)',
          },
        ]}
      />

      <div className="pk-card">
        <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div className="pk-card-title">
            {subTab === 'egresos'
              ? `Comprobantes de Egreso (${filteredExpenses.length})`
              : subTab === 'ingresos'
              ? `Libro de Ingresos (${filteredIncomes.length})`
              : `Conciliación Bancaria (${data.bankMovements.length})`}
          </div>
          <DateAndSearchToolbar
            dateFrom={dateFrom}
            dateTo={dateTo}
            onDateFrom={setDateFrom}
            onDateTo={setDateTo}
            search={search}
            onSearch={setSearch}
            placeholder="Buscar comprobante, concepto o categoría..."
          />
        </div>
        <div className="pk-card-body">
          <div className="pk-table-wrap">
            {subTab === 'egresos' ? (
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Comprobante</th>
                    <th>Fecha</th>
                    <th>Categoría</th>
                    <th>Concepto</th>
                    <th>Origen</th>
                    <th>Responsable</th>
                    <th>Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredExpenses.map((e) => (
                    <tr key={e.id}>
                      <td style={{ fontWeight: 800 }}>{e.code || e.id}</td>
                      <td>{formatDateTimeLabel(e.date || e.createdAt)}</td>
                      <td>
                        <span className="pk-badge pk-badge-amber">{e.category}</span>
                      </td>
                      <td>{e.description}</td>
                      <td>{e.paymentSource || 'Caja Principal'}</td>
                      <td>{e.responsible || 'Turno'}</td>
                      <td style={{ fontWeight: 800, color: 'var(--pk-rose)' }}>
                        {formatCop(e.amount)}
                      </td>
                    </tr>
                  ))}
                  {filteredExpenses.length === 0 && (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                        No se encontraron egresos para los filtros seleccionados.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            ) : subTab === 'ingresos' ? (
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Documento</th>
                    <th>Fecha</th>
                    <th>Concepto / Cliente</th>
                    <th>Medio de Pago</th>
                    <th>Valor Ingresado</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredIncomes.map((inc) => (
                    <tr key={inc.id}>
                      <td style={{ fontWeight: 800 }}>{inc.code || inc.id}</td>
                      <td>{formatDateTimeLabel(inc.date || inc.createdAt)}</td>
                      <td>{inc.concept || inc.customerName || 'Recaudo comercial'}</td>
                      <td>{inc.paymentMethod || inc.channel || 'Efectivo'}</td>
                      <td style={{ fontWeight: 800, color: 'var(--pk-emerald)' }}>
                        {formatCop(inc.amount)}
                      </td>
                    </tr>
                  ))}
                  {filteredIncomes.length === 0 && (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                        Sin ingresos registrados en este filtro.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            ) : (
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Fecha</th>
                    <th>Cuenta / Banco</th>
                    <th>Concepto</th>
                    <th>Tipo</th>
                    <th>Monto</th>
                  </tr>
                </thead>
                <tbody>
                  {data.bankMovements.map((bm) => (
                    <tr key={bm.id}>
                      <td style={{ fontWeight: 800 }}>{bm.code || bm.id}</td>
                      <td>{formatDateTimeLabel(bm.date)}</td>
                      <td>{bm.accountName || bm.bankName || 'Cuenta Empresarial'}</td>
                      <td>{bm.concept || bm.reference || 'Movimiento'}</td>
                      <td>{bm.movementType || bm.type || 'CONCILIACIÓN'}</td>
                      <td style={{ fontWeight: 800 }}>{formatCop(bm.amount)}</td>
                    </tr>
                  ))}
                  {data.bankMovements.length === 0 && (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                        No hay movimientos bancarios registrados.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const ComprasReportSection: React.FC<CommonSectionProps> = ({
  data,
  canExportCsv,
  onRefresh,
  onOpenModule,
}) => {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [search, setSearch] = useState('');

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.purchaseOrders.filter((o) => {
      if (!matchesDateRange(o.createdAt, dateFrom, dateTo)) return false;
      if (!q) return true;
      return (
        o.code.toLowerCase().includes(q) ||
        o.supplierName.toLowerCase().includes(q) ||
        o.productName.toLowerCase().includes(q)
      );
    });
  }, [data.purchaseOrders, dateFrom, dateTo, search]);

  const totalPurchased = filteredOrders.reduce((s, o) => s + Number(o.totalCost || 0), 0);
  const totalUnits = filteredOrders.reduce((s, o) => s + Number(o.qty || 0), 0);

  const printPayload = buildSectionPrintPayload({
    reportTitle: 'Reporte de Compras y Abastecimiento a Proveedores',
    docPrefix: 'RPT-CMP',
    extraFields: {
      'Órdenes de Compra': String(filteredOrders.length),
      'Proveedores Homologados': String(data.suppliers.length),
      'Unidades Ingresadas': String(totalUnits),
      'Inversión Total': formatCop(totalPurchased),
    },
    rows: filteredOrders.map((o) => ({
      code: o.code,
      description: `${o.productName} — Prov: ${o.supplierName}`,
      qty: o.qty,
      unitPrice: o.unitCost,
      subtotal: o.totalCost,
    })),
    grandTotal: totalPurchased,
  });

  const exportCsv = () => {
    downloadCsvUtf8(
      `reporte_compras_${new Date().toISOString().slice(0, 10)}.csv`,
      ['Orden Compra', 'Fecha', 'Proveedor', 'NIT', 'Producto', 'Bodega', 'Cantidad', 'Costo Unit.', 'Total COP'],
      filteredOrders.map((o) => [
        o.code,
        o.createdAt,
        o.supplierName,
        o.supplierNit,
        o.productName,
        o.warehouseName,
        o.qty,
        o.unitCost,
        o.totalCost,
      ])
    );
  };

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Reporte de Compras y Proveedores"
        subtitle="Órdenes de compra recibidas en bodega, costos unitarios de abastecimiento y volumen por proveedor."
        extraActions={
          <div className="pk-row-actions">
            <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={onRefresh}>
              Actualizar
            </button>
            {canExportCsv && (
              <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={exportCsv}>
                Exportar CSV
              </button>
            )}
            <PkPrintButton label="Imprimir" variant="primary" payload={printPayload} />
            <button type="button" className="pk-btn pk-btn-ghost pk-btn-sm" onClick={onOpenModule}>
              Ir a Compras →
            </button>
          </div>
        }
      />

      <PkKpiRow
        items={[
          { label: 'Inversión en Compras', value: formatCop(totalPurchased), color: 'var(--pk-primary)' },
          { label: 'Órdenes Registradas', value: String(filteredOrders.length), color: 'var(--pk-navy)' },
          { label: 'Unidades Abastecidas', value: String(totalUnits), color: 'var(--pk-emerald)' },
          { label: 'Proveedores Activos', value: String(data.suppliers.length), color: 'var(--pk-amber)' },
        ]}
      />

      <div className="pk-card">
        <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div className="pk-card-title">Órdenes de Compra y Entradas ({filteredOrders.length})</div>
          <DateAndSearchToolbar
            dateFrom={dateFrom}
            dateTo={dateTo}
            onDateFrom={setDateFrom}
            onDateTo={setDateTo}
            search={search}
            onSearch={setSearch}
            placeholder="Buscar OC, proveedor o producto..."
          />
        </div>
        <div className="pk-card-body">
          <div className="pk-table-wrap">
            <table className="pk-table">
              <thead>
                <tr>
                  <th>N° Orden</th>
                  <th>Fecha</th>
                  <th>Proveedor</th>
                  <th>Producto</th>
                  <th>Bodega</th>
                  <th>Cant.</th>
                  <th>Costo Unit.</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((o) => (
                  <tr key={o.id}>
                    <td style={{ fontWeight: 800 }}>{o.code}</td>
                    <td>{formatDateTimeLabel(o.createdAt)}</td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{o.supplierName}</div>
                      <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>NIT {o.supplierNit}</div>
                    </td>
                    <td>{o.productName}</td>
                    <td>{o.warehouseName}</td>
                    <td>{o.qty}</td>
                    <td>{formatCop(o.unitCost)}</td>
                    <td style={{ fontWeight: 800 }}>{formatCop(o.totalCost)}</td>
                  </tr>
                ))}
                {filteredOrders.length === 0 && (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                      No hay órdenes de compra para los filtros actuales.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export const ComandasReportSection: React.FC<CommonSectionProps> = ({
  data,
  canExportCsv,
  onRefresh,
  onOpenModule,
}) => {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [search, setSearch] = useState('');

  const filteredHistory = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.orderHistory.filter((h) => {
      if (!matchesDateRange(h.closedAt, dateFrom, dateTo)) return false;
      if (!q) return true;
      return (
        (h.orderCode || '').toLowerCase().includes(q) ||
        (h.invoiceNumber || '').toLowerCase().includes(q) ||
        (h.tableName || '').toLowerCase().includes(q) ||
        (h.waiter || '').toLowerCase().includes(q) ||
        (h.customerName || '').toLowerCase().includes(q)
      );
    });
  }, [data.orderHistory, dateFrom, dateTo, search]);

  const activeOrders = data.diningTables.filter((t) => t.status !== 'Libre' && t.total > 0);
  const billedTotal = filteredHistory.reduce((s, h) => s + Number(h.total || 0), 0);
  const liveTotal = activeOrders.reduce((s, t) => s + Number(t.total || 0), 0);
  const avgTicket = filteredHistory.length > 0 ? Math.round(billedTotal / filteredHistory.length) : 0;

  const printPayload = buildSectionPrintPayload({
    reportTitle: 'Reporte Gastronómico de Comandas y Atención',
    docPrefix: 'RPT-GAS',
    extraFields: {
      'Comandas Liquidadas': String(filteredHistory.length),
      'Ventas Facturadas Comandas': formatCop(billedTotal),
      'Ticket Promedio': formatCop(avgTicket),
      'Cuentas Abiertas en Salón': `${activeOrders.length} (${formatCop(liveTotal)})`,
    },
    rows: filteredHistory.map((h) => ({
      code: h.orderCode || h.id,
      description: `${h.tableName} · Mesero: ${h.waiter || 'Turno'} (${h.invoiceNumber})`,
      qty: 1,
      unitPrice: h.total,
      subtotal: h.total,
    })),
    grandTotal: billedTotal,
  });

  const exportCsv = () => {
    downloadCsvUtf8(
      `reporte_comandas_restaurante_${new Date().toISOString().slice(0, 10)}.csv`,
      ['Fecha Cierre', 'Comanda', 'Canal', 'Mesa / Orden', 'Ambiente', 'Mesero', 'Cliente', 'Factura POS', 'Total COP'],
      filteredHistory.map((h) => [
        formatDateTimeLabel(h.closedAt),
        h.orderCode,
        h.channel,
        h.tableName,
        h.zone,
        h.waiter,
        h.customerName || 'Salón',
        h.invoiceNumber,
        h.total,
      ])
    );
  };

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Reporte de Restaurante y Comandas"
        subtitle="Desempeño gastronómico en el tiempo: comandas facturadas, ventas por canal, productividad de meseros y cuentas en curso."
        extraActions={
          <div className="pk-row-actions">
            <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={onRefresh}>
              Actualizar
            </button>
            {canExportCsv && (
              <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={exportCsv}>
                Exportar CSV
              </button>
            )}
            <PkPrintButton label="Imprimir" variant="primary" payload={printPayload} />
            <button type="button" className="pk-btn pk-btn-ghost pk-btn-sm" onClick={onOpenModule}>
              Ir a Comandas →
            </button>
          </div>
        }
      />

      <PkKpiRow
        items={[
          { label: 'Comandas Facturadas', value: String(filteredHistory.length), color: 'var(--pk-primary)' },
          { label: 'Facturación Gastronómica', value: formatCop(billedTotal), color: 'var(--pk-emerald)' },
          { label: 'Ticket Promedio', value: formatCop(avgTicket), color: 'var(--pk-navy)' },
          {
            label: 'En Curso Ahora',
            value: `${activeOrders.length} (${formatCop(liveTotal)})`,
            color: 'var(--pk-amber)',
          },
        ]}
      />

      <div className="pk-card">
        <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div className="pk-card-title">Comandas Liquidadas en el Tiempo ({filteredHistory.length})</div>
          <DateAndSearchToolbar
            dateFrom={dateFrom}
            dateTo={dateTo}
            onDateFrom={setDateFrom}
            onDateTo={setDateTo}
            search={search}
            onSearch={setSearch}
            placeholder="Buscar #comanda, FEVP, mesero o mesa..."
          />
        </div>
        <div className="pk-card-body">
          <div className="pk-table-wrap">
            <table className="pk-table">
              <thead>
                <tr>
                  <th>Fecha Liquidación</th>
                  <th>Comanda</th>
                  <th>Canal</th>
                  <th>Mesa / Cliente</th>
                  <th>Mesero</th>
                  <th>Factura POS</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {filteredHistory.map((h) => (
                  <tr key={h.id}>
                    <td>{formatDateTimeLabel(h.closedAt)}</td>
                    <td style={{ fontWeight: 800 }}>{h.orderCode || h.id}</td>
                    <td>
                      <span className="pk-badge pk-badge-blue">{h.channel || 'MESA'}</span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{h.tableName}</div>
                      <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>
                        {h.customerName || h.zone}
                      </div>
                    </td>
                    <td>{h.waiter || 'Turno General'}</td>
                    <td>
                      <span className="pk-badge pk-badge-emerald">{h.invoiceNumber}</span>
                    </td>
                    <td style={{ fontWeight: 800 }}>{formatCop(h.total)}</td>
                  </tr>
                ))}
                {filteredHistory.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                      No se registran comandas liquidadas para los filtros aplicados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export const HoteleriaReportSection: React.FC<CommonSectionProps> = ({
  data,
  canExportCsv,
  onRefresh,
  onOpenModule,
}) => {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [search, setSearch] = useState('');

  const filteredStays = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.stayHistory.filter((s) => {
      if (!matchesDateRange(s.checkOutAt, dateFrom, dateTo)) return false;
      if (!q) return true;
      return (
        (s.checkInCode || '').toLowerCase().includes(q) ||
        (s.invoiceNumber || '').toLowerCase().includes(q) ||
        (s.roomNumber || '').toLowerCase().includes(q) ||
        (s.guestName || '').toLowerCase().includes(q)
      );
    });
  }, [data.stayHistory, dateFrom, dateTo, search]);

  const occupiedCount = data.hotelRooms.filter((r) => r.status === 'Ocupada').length;
  const occupancyPct =
    data.hotelRooms.length > 0 ? Math.round((occupiedCount / data.hotelRooms.length) * 100) : 0;
  const totalRevenue = filteredStays.reduce((s, r) => s + Number(r.grandTotal || 0), 0);
  const totalNights = filteredStays.reduce((s, r) => s + Math.max(1, r.nights || 1), 0);

  const printPayload = buildSectionPrintPayload({
    reportTitle: 'Reporte de Ocupación Hotelera y Check-Outs',
    docPrefix: 'RPT-HOT',
    extraFields: {
      'Ocupación Actual': `${occupiedCount} / ${data.hotelRooms.length} (${occupancyPct}%)`,
      'Check-Outs Liquidados': String(filteredStays.length),
      'Noches Vendidas': String(totalNights),
      'Facturación Alojamiento + Extras': formatCop(totalRevenue),
    },
    rows: filteredStays.map((s) => ({
      code: s.checkInCode || s.id,
      description: `${s.roomNumber} — ${s.guestName} (${s.invoiceNumber})`,
      qty: s.nights,
      unitPrice: Math.round(s.grandTotal / Math.max(1, s.nights)),
      subtotal: s.grandTotal,
    })),
    grandTotal: totalRevenue,
  });

  const exportCsv = () => {
    downloadCsvUtf8(
      `reporte_hoteleria_estadias_${new Date().toISOString().slice(0, 10)}.csv`,
      ['Check-Out', 'Ingreso', 'Folio', 'Habitación', 'Huésped', 'Documento', 'Noches', 'Alojamiento', 'Extras', 'Total', 'Factura POS'],
      filteredStays.map((s) => [
        formatDateTimeLabel(s.checkOutAt),
        s.checkInDate,
        s.checkInCode,
        s.roomNumber,
        s.guestName,
        s.guestDoc,
        s.nights,
        s.lodgingTotal,
        s.extrasTotal,
        s.grandTotal,
        s.invoiceNumber,
      ])
    );
  };

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Reporte de Hotelería y Estadías"
        subtitle="Indicadores de ocupación hotelera, noches alojadas, consumos a la habitación e historial de Check-Outs facturados."
        extraActions={
          <div className="pk-row-actions">
            <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={onRefresh}>
              Actualizar
            </button>
            {canExportCsv && (
              <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={exportCsv}>
                Exportar CSV
              </button>
            )}
            <PkPrintButton label="Imprimir" variant="primary" payload={printPayload} />
            <button type="button" className="pk-btn pk-btn-ghost pk-btn-sm" onClick={onOpenModule}>
              Ir a Hotelería →
            </button>
          </div>
        }
      />

      <PkKpiRow
        items={[
          {
            label: 'Ocupación en Vivo',
            value: `${occupiedCount} / ${data.hotelRooms.length} (${occupancyPct}%)`,
            color: 'var(--pk-primary)',
          },
          { label: 'Ingresos Check-Out', value: formatCop(totalRevenue), color: 'var(--pk-emerald)' },
          { label: 'Estadías Liquidadas', value: String(filteredStays.length), color: 'var(--pk-navy)' },
          { label: 'Noches Facturadas', value: String(totalNights), color: 'var(--pk-amber)' },
        ]}
      />

      <div className="pk-card">
        <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div className="pk-card-title">Estadías y Check-Outs Liquidados ({filteredStays.length})</div>
          <DateAndSearchToolbar
            dateFrom={dateFrom}
            dateTo={dateTo}
            onDateFrom={setDateFrom}
            onDateTo={setDateTo}
            search={search}
            onSearch={setSearch}
            placeholder="Buscar folio, huésped, habitación o factura..."
          />
        </div>
        <div className="pk-card-body">
          <div className="pk-table-wrap">
            <table className="pk-table">
              <thead>
                <tr>
                  <th>Fecha Check-Out</th>
                  <th>Folio</th>
                  <th>Habitación</th>
                  <th>Huésped</th>
                  <th>Noches</th>
                  <th>Extras</th>
                  <th>Factura</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {filteredStays.map((s) => (
                  <tr key={s.id}>
                    <td>{formatDateTimeLabel(s.checkOutAt)}</td>
                    <td style={{ fontWeight: 800 }}>{s.checkInCode}</td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{s.roomNumber}</div>
                      <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>{s.roomType}</div>
                    </td>
                    <td>{s.guestName}</td>
                    <td>{s.nights}</td>
                    <td>{formatCop(s.extrasTotal)}</td>
                    <td>
                      <span className="pk-badge pk-badge-emerald">{s.invoiceNumber}</span>
                    </td>
                    <td style={{ fontWeight: 800 }}>{formatCop(s.grandTotal)}</td>
                  </tr>
                ))}
                {filteredStays.length === 0 && (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                      No hay estadías finalizadas para los filtros seleccionados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
