import React, { useMemo, useState } from 'react';
import {
  PkKpiRow,
  PkLiveHeader,
  PkSimpleSelect,
  downloadCsvUtf8,
  formatCop,
} from '@platform/ui-sdk';
import { buildSectionPrintPayload, matchesDateRange } from '../../domain/rules';
import { InventarioReportTables } from '../components/InventarioReportTables';
import { ReportFilterToolbar } from '../components/ReportFilterToolbar';
import { ReportSectionActions } from '../components/ReportSectionActions';
import type { CommonSectionProps } from '../components/sectionProps';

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
        [
          'Fecha',
          'Movimiento',
          'SKU',
          'Producto',
          'Bodega',
          'Cantidad',
          'Costo Unit.',
          'Saldo Final',
          'Referencia',
        ],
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
          <ReportSectionActions
            canExportCsv={canExportCsv}
            onRefresh={onRefresh}
            onExportCsv={exportCsv}
            printPayload={printPayload}
            onOpenModule={onOpenModule}
            openModuleLabel="Ir a Inventario →"
          />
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
          <ReportFilterToolbar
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
            <InventarioReportTables
              subTab={subTab}
              products={filteredProducts}
              kardex={filteredKardex}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
