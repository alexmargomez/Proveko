import React, { useMemo, useState } from 'react';
import { PkKpiRow, PkLiveHeader, downloadCsvUtf8, formatCop } from '@platform/ui-sdk';
import {
  buildSectionPrintPayload,
  matchesDateRange,
  mergeCashAndPosIncomes,
} from '../../domain/rules';
import { CajaReportTables } from '../components/CajaReportTables';
import { ReportFilterToolbar } from '../components/ReportFilterToolbar';
import { ReportSectionActions } from '../components/ReportSectionActions';
import type { CommonSectionProps } from '../components/sectionProps';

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

  const unifiedIncomes = useMemo(() => mergeCashAndPosIncomes(data), [data]);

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
      [
        'Consecutivo',
        'Fecha',
        'Categoría',
        'Descripción',
        'Origen Fondos',
        'Responsable',
        'Valor COP',
      ],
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
          <ReportSectionActions
            canExportCsv={canExportCsv}
            onRefresh={onRefresh}
            onExportCsv={exportCsv}
            printPayload={printPayload}
            onOpenModule={onOpenModule}
            openModuleLabel="Ir a Caja →"
          />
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
          <ReportFilterToolbar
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
            <CajaReportTables
              subTab={subTab}
              expenses={filteredExpenses}
              incomes={filteredIncomes}
              bankMovements={data.bankMovements}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
