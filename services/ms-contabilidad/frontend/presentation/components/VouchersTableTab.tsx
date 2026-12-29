import React from 'react';
import { PkPrintButton, downloadCsvUtf8, formatCop } from '@platform/ui-sdk';
import type { AccountingVoucher } from '../../domain/models';
import { effectiveVoucherLines, type VoucherTemplateKind } from '../../domain/rules';
import { buildVoucherPrintPayload } from '../utils/printPayloads';

interface VouchersTableTabProps {
  todayYM: string;
  vouchers: AccountingVoucher[];
  search: string;
  periodFilter: string;
  onSearchChange: (val: string) => void;
  onPeriodFilterChange: (val: string) => void;
  onOpenTemplate: (template: VoucherTemplateKind) => void;
  onSelectVoucher: (voucher: AccountingVoucher) => void;
}

export const VouchersTableTab: React.FC<VouchersTableTabProps> = ({
  todayYM,
  vouchers,
  search,
  periodFilter,
  onSearchChange,
  onPeriodFilterChange,
  onOpenTemplate,
  onSelectVoucher,
}) => (
  <div className="pk-card">
    <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 12 }}>
      <div>
        <div className="pk-card-title">Libro de Comprobantes Contables ({vouchers.length})</div>
        <div style={{ fontSize: 12, color: 'var(--pk-muted)', marginTop: 2 }}>
          Haz clic en cualquier comprobante para auditar todas sus líneas PUC e imprimirlo.
        </div>
      </div>
      <div className="pk-row-actions" style={{ flexWrap: 'wrap', gap: 8 }}>
        <button
          type="button"
          className="pk-btn pk-btn-ghost pk-btn-sm"
          onClick={() => onOpenTemplate('venta_iva')}
        >
          + Plantilla Venta IVA
        </button>
        <button
          type="button"
          className="pk-btn pk-btn-ghost pk-btn-sm"
          onClick={() => onOpenTemplate('honorarios')}
        >
          + Plantilla Honorarios
        </button>
        <input
          type="month"
          className="pk-input"
          style={{ width: 155, minHeight: 36 }}
          aria-label="Filtrar periodo"
          value={periodFilter}
          onChange={(e) => onPeriodFilterChange(e.target.value)}
        />
        {periodFilter && (
          <button
            type="button"
            className="pk-btn pk-btn-ghost pk-btn-sm"
            onClick={() => onPeriodFilterChange('')}
          >
            Todos
          </button>
        )}
        <input
          className="pk-input"
          style={{ minWidth: 'min(100%, 220px)', minHeight: 36 }}
          placeholder="Buscar CMP, cuenta PUC, NIT o concepto..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        <button
          type="button"
          className="pk-btn pk-btn-outline pk-btn-sm"
          onClick={() =>
            downloadCsvUtf8(
              `comprobantes_puc_${todayYM}.csv`,
              ['Comprobante', 'Tipo', 'Periodo', 'Fecha', 'Tercero', 'NIT', 'Centro Costo', 'Líneas', 'Concepto', 'Total Cuadrado'],
              vouchers.map((v) => [
                v.code,
                v.voucherType || 'CD',
                v.periodYm || v.createdAt.slice(0, 7),
                v.createdAt,
                v.thirdPartyName,
                v.thirdPartyNit,
                v.costCenter || 'General',
                effectiveVoucherLines(v).length,
                v.concept,
                v.amount,
              ])
            )
          }
        >
          CSV
        </button>
      </div>
    </div>

    <div className="pk-card-body">
      <div className="pk-table-wrap">
        <table className="pk-table">
          <thead>
            <tr>
              <th>Comprobante</th>
              <th>Tipo / Periodo</th>
              <th>Tercero / NIT</th>
              <th>Concepto y Cuentas</th>
              <th>Líneas</th>
              <th>Débito = Crédito</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {vouchers.map((v) => {
              const vLines = effectiveVoucherLines(v);
              return (
                <tr key={v.id}>
                  <td>
                    <strong>{v.code}</strong>
                    <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>{v.createdAt}</div>
                  </td>
                  <td>
                    <span className="pk-badge pk-badge-blue">{v.voucherType || 'CD'}</span>
                    <div style={{ fontSize: 11, color: 'var(--pk-muted)', marginTop: 2 }}>
                      {v.periodYm || v.createdAt.slice(0, 7)} · {v.costCenter || 'General'}
                    </div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 700 }}>{v.thirdPartyName}</div>
                    <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>NIT {v.thirdPartyNit}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{v.concept}</div>
                    <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>
                      {vLines.map((l) => l.accountCode).join(' · ')}
                    </div>
                  </td>
                  <td>
                    <span className="pk-badge pk-badge-emerald">{vLines.length} líneas</span>
                  </td>
                  <td style={{ fontWeight: 800 }}>{formatCop(v.amount)}</td>
                  <td>
                    <div className="pk-row-actions">
                      <button
                        type="button"
                        className="pk-btn pk-btn-outline pk-btn-sm"
                        onClick={() => onSelectVoucher(v)}
                      >
                        Ver Asiento
                      </button>
                      <PkPrintButton label="Imprimir" payload={buildVoucherPrintPayload(v)} />
                    </div>
                  </td>
                </tr>
              );
            })}
            {vouchers.length === 0 && (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                  No hay comprobantes contables para los filtros seleccionados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  </div>
);
