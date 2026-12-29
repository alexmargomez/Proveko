import React, { useMemo, useState } from 'react';
import {
  ModuleGate,
  PkDistributionStrip,
  PkKanbanBoard,
  PkKpiRow,
  PkLiveHeader,
  PkPrintButton,
  downloadCsvUtf8,
  formatCop,
} from '@platform/ui-sdk';
import type { DisplayMode, Receivable } from '../../domain/models';
import { buildGlobalPortfolioPrintPayload } from '../../domain/printPayloads';
import {
  buildReceivablesCsvData,
  filterReceivables,
  type ClientesPortfolioSummary,
} from '../../domain/rules';
import { ReceivablesTableView } from '../components/ReceivablesTableView';
import { ReceivableTicketCard } from '../components/ReceivableTicketCard';

export interface ReceivablesPageProps {
  readonly pendingInvoices: readonly Receivable[];
  readonly summary: ClientesPortfolioSummary;
  readonly searchQuery: string;
  readonly onSearchQueryChange: (value: string) => void;
  readonly busy: boolean;
  readonly onOpenAbono: (receivable: Receivable) => void;
}

export const ReceivablesPage: React.FC<ReceivablesPageProps> = ({
  pendingInvoices,
  summary,
  searchQuery,
  onSearchQueryChange,
  busy,
  onOpenAbono,
}) => {
  const [displayMode, setDisplayMode] = useState<DisplayMode>('board');
  const [activePill, setActivePill] = useState<string>('ALL');

  const filteredReceivables = useMemo(
    () => filterReceivables(pendingInvoices, activePill, searchQuery),
    [pendingInvoices, activePill, searchQuery]
  );

  const cxcNoAbonos = useMemo(
    () => filteredReceivables.filter((inv) => (inv.abonos || []).length === 0),
    [filteredReceivables]
  );

  const cxcWithAbonos = useMemo(
    () => filteredReceivables.filter((inv) => (inv.abonos || []).length > 0),
    [filteredReceivables]
  );

  const globalPortfolioPrintPayload = useMemo(
    () =>
      buildGlobalPortfolioPrintPayload(
        pendingInvoices,
        summary.totalPendingReceivables,
        new Date().toISOString().slice(0, 10)
      ),
    [pendingInvoices, summary.totalPendingReceivables]
  );

  const exportCsv = () => {
    const csv = buildReceivablesCsvData(pendingInvoices);
    downloadCsvUtf8(csv.filename, csv.headers, csv.rows);
  };

  return (
    <ModuleGate module="cartera_cxc">
      <div className="pk-stack">
        <PkLiveHeader
          title="Central de Recaudo y Cartera CxC"
          liveLabel="Recaudo en vivo"
          subtitle="Seguimiento de obligaciones por cobrar, aplicación de abonos parciales y estados de cuenta."
          pills={[
            { key: 'ALL', label: 'Todas', count: pendingInvoices.length },
            { key: 'NO_ABONOS', label: 'Sin Abonos Previos', count: summary.receivablesNoAbonosCount },
            { key: 'PARTIAL', label: 'En Recaudo Parcial', count: summary.receivablesPartialCount },
          ]}
          activePill={activePill}
          onPillChange={setActivePill}
          displayMode={displayMode}
          onDisplayModeChange={setDisplayMode}
          boardLabel="🎛️ Tablero de Cobro"
          tableLabel="📋 Vista Tabla"
          extraActions={
            <>
              <button type="button" className="pk-btn pk-btn-outline" onClick={exportCsv}>
                📥 Exportar Cartera CSV
              </button>
              <PkPrintButton
                label="🖨️ Estado de Cuenta General"
                payload={globalPortfolioPrintPayload}
                variant="primary"
              />
            </>
          }
        />

        <PkKpiRow
          items={[
            {
              label: 'Total Cartera por Cobrar',
              value: formatCop(summary.totalPendingReceivables),
              color: 'var(--pk-amber)',
            },
            {
              label: 'Facturas con Saldo Pendiente',
              value: String(pendingInvoices.length),
            },
            {
              label: 'Abonos Aplicados en Cartera Activa',
              value: formatCop(summary.totalAbonosActive),
              color: 'var(--pk-emerald)',
            },
            {
              label: 'Clientes con Cupo Asignado',
              value: String(summary.customersWithCreditCount),
              color: 'var(--pk-primary)',
            },
          ]}
        />

        <PkDistributionStrip
          title="Salud de Recaudo sobre Facturación a Crédito Activa"
          segments={[
            {
              label: 'Abonos Recaudados',
              value: summary.totalAbonosActive,
              displayValue: formatCop(summary.totalAbonosActive),
              color: '#10b981',
            },
            {
              label: 'Saldo Pendiente por Cobrar',
              value: summary.totalPendingReceivables,
              displayValue: formatCop(summary.totalPendingReceivables),
              color: '#f59e0b',
            },
          ]}
        />

        <div className="pk-card" style={{ overflow: 'visible' }}>
          <div
            className="pk-datatable-toolbar"
            style={{ borderBottom: displayMode === 'table' ? undefined : 'none' }}
          >
            <input
              type="search"
              className="pk-input pk-datatable-search"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="🔎 Buscar obligación por número de factura, cliente o NIT..."
              aria-label="Filtrar obligaciones de cartera"
            />
            <span className="pk-badge pk-badge-slate">{filteredReceivables.length} facturas</span>
          </div>

          {displayMode === 'table' && (
            <ReceivablesTableView
              receivables={filteredReceivables}
              busy={busy}
              onOpenAbono={onOpenAbono}
            />
          )}
        </div>

        {displayMode === 'board' && (
          <PkKanbanBoard
            columns={[
              {
                key: 'no_abonos',
                title: 'Pendientes de Primer Abono',
                dotColor: 'amber',
                count: cxcNoAbonos.length,
                emptyText: 'Sin facturas pendientes de primer recaudo',
                children: cxcNoAbonos.map((inv) => (
                  <ReceivableTicketCard
                    key={inv.invoiceId}
                    receivable={inv}
                    busy={busy}
                    onOpenAbono={onOpenAbono}
                  />
                )),
              },
              {
                key: 'with_abonos',
                title: 'En Recaudo Parcial Activo',
                dotColor: 'blue',
                count: cxcWithAbonos.length,
                emptyText: 'Sin obligaciones con abonos parciales en curso',
                children: cxcWithAbonos.map((inv) => (
                  <ReceivableTicketCard
                    key={inv.invoiceId}
                    receivable={inv}
                    busy={busy}
                    onOpenAbono={onOpenAbono}
                  />
                )),
              },
            ]}
          />
        )}
      </div>
    </ModuleGate>
  );
};
