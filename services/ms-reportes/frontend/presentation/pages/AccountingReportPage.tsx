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

export const ContabilidadReportSection: React.FC<CommonSectionProps> = ({
  data,
  canExportCsv,
  onRefresh,
  onOpenModule,
}) => {
  const [subTab, setSubTab] = useState<'libro' | 'balances'>('libro');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [search, setSearch] = useState('');

  const filteredVouchers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.vouchers.filter((v) => {
      if (!matchesDateRange(v.createdAt, dateFrom, dateTo)) return false;
      if (!q) return true;
      return (
        v.code.toLowerCase().includes(q) ||
        v.concept.toLowerCase().includes(q) ||
        v.thirdPartyName.toLowerCase().includes(q) ||
        v.debitAccountCode.toLowerCase().includes(q) ||
        v.creditAccountCode.toLowerCase().includes(q)
      );
    });
  }, [data.vouchers, dateFrom, dateTo, search]);

  const totalMoved = filteredVouchers.reduce((s, v) => s + Number(v.amount || 0), 0);

  const printPayload = buildSectionPrintPayload({
    reportTitle: 'Reporte Contable PUC — Libro Diario y Partida Doble',
    docPrefix: 'RPT-PUC',
    extraFields: {
      'Comprobantes Asentados': String(filteredVouchers.length),
      'Cuentas PUC con Movimiento': String(data.accountBalances.length),
      'Suma Débitos': formatCop(totalMoved),
      'Suma Créditos': formatCop(totalMoved),
    },
    rows: filteredVouchers.map((v) => ({
      code: v.code,
      description: `${v.concept} [DB ${v.debitAccountCode} / CR ${v.creditAccountCode}]`,
      qty: 1,
      unitPrice: v.amount,
      subtotal: v.amount,
    })),
    grandTotal: totalMoved,
  });

  const exportCsv = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    if (subTab === 'balances') {
      downloadCsvUtf8(
        `reporte_balance_prueba_puc_${stamp}.csv`,
        ['Cuenta PUC', 'Nombre Cuenta', 'Categoría', 'Total Débitos', 'Total Créditos', 'Saldo Neto'],
        data.accountBalances.map((b) => [
          b.code,
          b.name,
          b.category,
          b.totalDebits,
          b.totalCredits,
          b.netBalance,
        ])
      );
      return;
    }
    downloadCsvUtf8(
      `reporte_libro_diario_puc_${stamp}.csv`,
      ['Comprobante', 'Fecha', 'Cuenta Débito', 'Cuenta Crédito', 'Tercero', 'NIT', 'Concepto', 'Valor COP'],
      filteredVouchers.map((v) => [
        v.code,
        v.createdAt,
        `${v.debitAccountCode} ${v.debitAccountName}`,
        `${v.creditAccountCode} ${v.creditAccountName}`,
        v.thirdPartyName,
        v.thirdPartyNit,
        v.concept,
        v.amount,
      ])
    );
  };

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Reporte Contable y Balance PUC"
        subtitle="Libro diario de comprobantes en partida doble y balance de prueba acumulado por cuenta PUC."
        pills={[
          { key: 'libro', label: 'Libro Diario (Comprobantes)', count: data.vouchers.length },
          { key: 'balances', label: 'Balance de Prueba PUC', count: data.accountBalances.length },
        ]}
        activePill={subTab}
        onPillChange={(k) => setSubTab(k as 'libro' | 'balances')}
        extraActions={
          <ReportSectionActions
            canExportCsv={canExportCsv}
            onRefresh={onRefresh}
            onExportCsv={exportCsv}
            printPayload={printPayload}
            onOpenModule={onOpenModule}
            openModuleLabel="Ir a Contabilidad →"
          />
        }
      />

      <PkKpiRow
        items={[
          { label: 'Asientos Contables', value: String(filteredVouchers.length), color: 'var(--pk-primary)' },
          { label: 'Sumas Débito', value: formatCop(totalMoved), color: 'var(--pk-emerald)' },
          { label: 'Sumas Crédito', value: formatCop(totalMoved), color: 'var(--pk-navy)' },
          { label: 'Cuentas PUC Activas', value: String(data.accountBalances.length), color: 'var(--pk-amber)' },
        ]}
      />

      <div className="pk-card">
        <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div className="pk-card-title">
            {subTab === 'libro'
              ? `Libro Diario de Comprobantes (${filteredVouchers.length})`
              : `Saldos por Cuenta PUC (${data.accountBalances.length})`}
          </div>
          {subTab === 'libro' && (
            <ReportFilterToolbar
              dateFrom={dateFrom}
              dateTo={dateTo}
              onDateFrom={setDateFrom}
              onDateTo={setDateTo}
              search={search}
              onSearch={setSearch}
              placeholder="Buscar comprobante, cuenta PUC o tercero..."
            />
          )}
        </div>
        <div className="pk-card-body">
          <div className="pk-table-wrap">
            {subTab === 'libro' ? (
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Comprobante</th>
                    <th>Fecha</th>
                    <th>Débito (PUC)</th>
                    <th>Crédito (PUC)</th>
                    <th>Tercero</th>
                    <th>Concepto</th>
                    <th>Valor</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredVouchers.map((v) => (
                    <tr key={v.id}>
                      <td style={{ fontWeight: 800 }}>{v.code}</td>
                      <td>{formatDateTimeLabel(v.createdAt)}</td>
                      <td>
                        <strong>{v.debitAccountCode}</strong> · {v.debitAccountName}
                      </td>
                      <td>
                        <strong>{v.creditAccountCode}</strong> · {v.creditAccountName}
                      </td>
                      <td>{v.thirdPartyName}</td>
                      <td>{v.concept}</td>
                      <td style={{ fontWeight: 800 }}>{formatCop(v.amount)}</td>
                    </tr>
                  ))}
                  {filteredVouchers.length === 0 && (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                        Sin comprobantes contables para los filtros actuales.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            ) : (
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Código PUC</th>
                    <th>Nombre de la Cuenta</th>
                    <th>Naturaleza</th>
                    <th>Total Débitos</th>
                    <th>Total Créditos</th>
                    <th>Saldo Neto</th>
                  </tr>
                </thead>
                <tbody>
                  {data.accountBalances.map((b) => (
                    <tr key={b.accountId}>
                      <td style={{ fontWeight: 800 }}>{b.code}</td>
                      <td>{b.name}</td>
                      <td>
                        <span className="pk-badge pk-badge-blue">{b.category}</span>
                      </td>
                      <td>{formatCop(b.totalDebits)}</td>
                      <td>{formatCop(b.totalCredits)}</td>
                      <td style={{ fontWeight: 800 }}>{formatCop(b.netBalance)}</td>
                    </tr>
                  ))}
                  {data.accountBalances.length === 0 && (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                        No hay saldos PUC calculados aún.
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
