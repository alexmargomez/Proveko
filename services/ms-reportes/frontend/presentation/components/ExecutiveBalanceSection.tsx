import React from 'react';
import {
  PkDistributionStrip,
  PkKpiRow,
  PkLiveHeader,
  PkPrintButton,
  downloadCsvUtf8,
  formatCop,
} from '@platform/ui-sdk';
import type { ExecutiveSnapshot, FinancialSummary } from '../../domain/models';
import { buildBalancePrintPayload, formatDateTimeLabel } from '../../domain/rules';

export interface ExecutiveBalanceSectionProps {
  financialSummary: FinancialSummary;
  snapshots: ExecutiveSnapshot[];
  nextSnapshotCode: string;
  canExportCsv: boolean;
  serviceFlags: {
    hasFacturacion: boolean;
    hasInventario: boolean;
    hasClientes: boolean;
    hasCaja: boolean;
  };
  onRefresh: () => void;
  onOpenSnapshotModal: () => void;
}

export const ExecutiveBalanceSection: React.FC<ExecutiveBalanceSectionProps> = ({
  financialSummary,
  snapshots,
  nextSnapshotCode,
  canExportCsv,
  serviceFlags,
  onRefresh,
  onOpenSnapshotModal,
}) => {
  const { hasFacturacion, hasInventario, hasClientes, hasCaja } = serviceFlags;

  const kpiItems = [
    ...(hasFacturacion
      ? [
          {
            label: 'Ventas Facturadas',
            value: formatCop(financialSummary.totalSales),
            color: 'var(--pk-primary)',
          },
        ]
      : []),
    ...(hasFacturacion || hasCaja
      ? [
          {
            label: 'Recaudo Ingresado',
            value: formatCop(financialSummary.totalCollected),
            color: 'var(--pk-emerald)',
          },
        ]
      : []),
    ...(hasClientes || hasFacturacion
      ? [
          {
            label: 'Cartera por Cobrar',
            value: formatCop(financialSummary.totalPendingReceivables),
            color: 'var(--pk-amber)',
          },
        ]
      : []),
    ...(hasCaja
      ? [
          {
            label: 'Gastos y Egresos',
            value: formatCop(financialSummary.totalExpenses),
            color: 'var(--pk-rose)',
          },
        ]
      : []),
    ...(hasFacturacion || hasCaja
      ? [
          {
            label: 'Resultado Operativo',
            value: formatCop(financialSummary.netOperatingProfit),
            color:
              financialSummary.netOperatingProfit >= 0
                ? 'var(--pk-emerald)'
                : 'var(--pk-rose)',
          },
        ]
      : []),
    ...(hasInventario
      ? [
          {
            label: 'Inventario a Costo',
            value: formatCop(financialSummary.inventoryCostValue),
            color: 'var(--pk-navy)',
          },
        ]
      : []),
  ];

  const handleExportSnapshotsCsv = () => {
    downloadCsvUtf8(
      `cortes_gerenciales_${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Corte',
        'Fecha',
        'Ventas',
        'Recaudado',
        'Cartera CxC',
        'Egresos',
        'Utilidad Operativa',
        'Inventario Costo',
        'Observaciones',
      ],
      snapshots.map((s) => [
        s.code,
        s.createdAt,
        s.totalSales,
        s.totalCollected,
        s.totalPendingReceivables,
        s.totalExpenses,
        s.netOperatingProfit,
        s.inventoryCostValue,
        s.notes,
      ])
    );
  };

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Balance General Consolidado y Cortes Históricos"
        subtitle="Resumen financiero transversal de los módulos habilitados e historial inmutable de cierres gerenciales."
        primaryActionLabel="+ Guardar Corte Gerencial"
        onPrimaryAction={onOpenSnapshotModal}
        extraActions={
          <div className="pk-row-actions">
            <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={onRefresh}>
              Actualizar
            </button>
            {canExportCsv && (
              <button
                type="button"
                className="pk-btn pk-btn-outline pk-btn-sm"
                onClick={handleExportSnapshotsCsv}
              >
                CSV Cortes
              </button>
            )}
            <PkPrintButton
              label="Imprimir Balance"
              variant="primary"
              payload={buildBalancePrintPayload(
                `BAL-${new Date().toISOString().slice(0, 10)}`,
                new Date().toISOString().slice(0, 16).replace('T', ' '),
                financialSummary
              )}
            />
          </div>
        }
      />

      <PkKpiRow items={kpiItems} />

      {(hasFacturacion || hasCaja) && (
        <PkDistributionStrip
          title="Composición de Liquidez Consolidada"
          segments={[
            {
              label: 'Efectivo Recaudado',
              value: Math.max(financialSummary.cashCollected, 0),
              displayValue: formatCop(financialSummary.cashCollected),
              color: '#10b981',
            },
            {
              label: 'Bancos y Medios Digitales',
              value: Math.max(financialSummary.digitalCollected, 0),
              displayValue: formatCop(financialSummary.digitalCollected),
              color: '#0284c7',
            },
            {
              label: 'Cartera CxC Pendiente',
              value: Math.max(financialSummary.totalPendingReceivables, 0),
              displayValue: formatCop(financialSummary.totalPendingReceivables),
              color: '#f59e0b',
            },
          ]}
        />
      )}

      <div className="pk-card">
        <div className="pk-card-head">
          <div className="pk-card-title">
            Historial de Cortes Gerenciales Guardados ({snapshots.length})
          </div>
          <span className="pk-badge pk-badge-blue">Próximo corte: {nextSnapshotCode}</span>
        </div>
        <div className="pk-card-body">
          <div className="pk-table-wrap">
            <table className="pk-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Fecha / Responsable</th>
                  <th>Ventas</th>
                  <th>Recaudo</th>
                  <th>Egresos</th>
                  <th>Utilidad</th>
                  <th>Observaciones</th>
                  <th>Impresión</th>
                </tr>
              </thead>
              <tbody>
                {snapshots.map((s) => (
                  <tr key={s.id}>
                    <td style={{ fontWeight: 800 }}>{s.code}</td>
                    <td>
                      <div>{formatDateTimeLabel(s.createdAt)}</div>
                      <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>
                        Por: {s.createdBy}
                      </div>
                    </td>
                    <td>{formatCop(s.totalSales)}</td>
                    <td style={{ color: 'var(--pk-emerald)', fontWeight: 700 }}>
                      {formatCop(s.totalCollected)}
                    </td>
                    <td style={{ color: 'var(--pk-rose)' }}>{formatCop(s.totalExpenses)}</td>
                    <td style={{ fontWeight: 800 }}>{formatCop(s.netOperatingProfit)}</td>
                    <td style={{ fontSize: 12.5 }}>{s.notes}</td>
                    <td>
                      <PkPrintButton
                        label="Imprimir"
                        payload={buildBalancePrintPayload(
                          s.code,
                          formatDateTimeLabel(s.createdAt),
                          s
                        )}
                      />
                    </td>
                  </tr>
                ))}
                {snapshots.length === 0 && (
                  <tr>
                    <td
                      colSpan={8}
                      style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}
                    >
                      Aún no se han congelado cortes gerenciales. Usa &quot;+ Guardar Corte
                      Gerencial&quot; para registrar una instantánea auditable en el tiempo.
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
