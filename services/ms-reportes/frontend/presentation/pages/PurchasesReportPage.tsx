import React, { useMemo, useState } from 'react';
import { PkKpiRow, PkLiveHeader, downloadCsvUtf8, formatCop } from '@platform/ui-sdk';
import {
  buildSectionPrintPayload,
  formatDateTimeLabel,
  matchesDateRange,
} from '../../domain/rules';
import { ReportFilterToolbar } from '../components/ReportFilterToolbar';
import { ReportSectionActions } from '../components/ReportSectionActions';
import type { CommonSectionProps } from '../components/sectionProps';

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
      [
        'Orden Compra',
        'Fecha',
        'Proveedor',
        'NIT',
        'Producto',
        'Bodega',
        'Cantidad',
        'Costo Unit.',
        'Total COP',
      ],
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
          <ReportSectionActions
            canExportCsv={canExportCsv}
            onRefresh={onRefresh}
            onExportCsv={exportCsv}
            printPayload={printPayload}
            onOpenModule={onOpenModule}
            openModuleLabel="Ir a Compras →"
          />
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
          <ReportFilterToolbar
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
