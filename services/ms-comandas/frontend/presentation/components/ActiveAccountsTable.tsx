import React from 'react';
import { PkProcessNodes, formatCop } from '@platform/ui-sdk';
import type {
  AccountsSubTab,
  ChannelPillKey,
  DiningTable,
  OrderHistoryRecord,
  OrderStage,
} from '../../domain/models';
import {
  buildOrderProcessSteps,
  channelBadgeFor,
  resolveChannel,
  resolveStage,
} from '../../domain/rules';
import { ComandasHistorySection } from './ComandasHistorySection';

interface ActiveAccountsTableProps {
  accountsSubTab: AccountsSubTab;
  onAccountsSubTabChange: (tab: AccountsSubTab) => void;
  activeOrders: DiningTable[];
  orderHistory: OrderHistoryRecord[];
  channelFilter: ChannelPillKey;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  busy: boolean;
  canManageOrders: boolean;
  onExportCsv: () => void;
  onRefresh: () => void;
  onSelectTable: (tableId: string) => void;
  onStageChange: (tbl: DiningTable, nextStage: OrderStage) => void;
  onPassToPos: (tbl: DiningTable) => void;
  onOpenInvoiceModule?: (invoiceNumber: string) => void;
}

export const ActiveAccountsTable: React.FC<ActiveAccountsTableProps> = ({
  accountsSubTab,
  onAccountsSubTabChange,
  activeOrders,
  orderHistory,
  channelFilter,
  searchQuery,
  onSearchChange,
  busy,
  canManageOrders,
  onExportCsv,
  onRefresh,
  onSelectTable,
  onStageChange,
  onPassToPos,
  onOpenInvoiceModule,
}) => {
  const rows = activeOrders.filter((t) => {
    const ch = resolveChannel(t);
    if (channelFilter !== 'ALL' && ch !== channelFilter) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      (t.orderCode || '').toLowerCase().includes(q) ||
      t.name.toLowerCase().includes(q) ||
      (t.customerName || '').toLowerCase().includes(q) ||
      (t.deliveryAddress || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="pk-stack">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div className="pk-segmented" role="tablist" aria-label="Estado de comandas">
          <button
            type="button"
            role="tab"
            aria-selected={accountsSubTab === 'live'}
            className={`pk-segmented-btn${accountsSubTab === 'live' ? ' active' : ''}`}
            onClick={() => onAccountsSubTabChange('live')}
          >
            En Curso ({activeOrders.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={accountsSubTab === 'history'}
            className={`pk-segmented-btn${accountsSubTab === 'history' ? ' active' : ''}`}
            onClick={() => onAccountsSubTabChange('history')}
          >
            Facturadas / Historial ({orderHistory.length})
          </button>
        </div>
      </div>

      {accountsSubTab === 'history' ? (
        <ComandasHistorySection
          history={orderHistory}
          busy={busy}
          embedded
          onRefresh={onRefresh}
          onOpenInvoiceModule={onOpenInvoiceModule}
        />
      ) : (
        <div className="pk-card">
          <div className="pk-card-head">
            <div className="pk-card-title">Consolidado de Cuentas y Pedidos Activos</div>
            <div className="pk-row-actions">
              <input
                className="pk-input"
                style={{ minWidth: 'min(100%, 230px)' }}
                placeholder="Buscar código, cliente o mesa..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
              />
              <button
                type="button"
                className="pk-btn pk-btn-outline pk-btn-sm"
                onClick={onExportCsv}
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
                    <th>Comanda</th>
                    <th>Canal</th>
                    <th>Mesa / Cliente</th>
                    <th>Ubicación / Entrega</th>
                    <th>Flujo en Vivo</th>
                    <th>Total</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((tbl) => {
                    const ch = resolveChannel(tbl);
                    const stg = resolveStage(tbl);
                    const badge = channelBadgeFor(ch);
                    return (
                      <tr key={tbl.id}>
                        <td style={{ fontWeight: 800 }}>{tbl.orderCode || '—'}</td>
                        <td>
                          <span className={`pk-ticket-channel ${badge.tone}`}>{badge.label}</span>
                        </td>
                        <td>
                          <div style={{ fontWeight: 700 }}>{tbl.name}</div>
                          {tbl.customerName && (
                            <div style={{ fontSize: 12, color: 'var(--pk-muted)' }}>
                              {tbl.customerName}
                              {tbl.customerPhone ? ` · ${tbl.customerPhone}` : ''}
                            </div>
                          )}
                        </td>
                        <td style={{ fontSize: 12.5 }}>
                          {ch === 'MESA'
                            ? `${tbl.zone} · ${tbl.waiter}`
                            : tbl.deliveryAddress || tbl.zone}
                        </td>
                        <td style={{ minWidth: 230 }}>
                          <PkProcessNodes
                            compact
                            steps={buildOrderProcessSteps(stg, (next) => onStageChange(tbl, next))}
                          />
                        </td>
                        <td style={{ fontWeight: 800 }}>{formatCop(tbl.total)}</td>
                        <td>
                          <div className="pk-row-actions">
                            <button
                              type="button"
                              className="pk-btn pk-btn-outline pk-btn-sm"
                              onClick={() => onSelectTable(tbl.id)}
                            >
                              Ver Cuenta
                            </button>
                            {canManageOrders && (
                              <button
                                type="button"
                                className="pk-btn pk-btn-emerald pk-btn-sm"
                                disabled={busy}
                                onClick={() => onPassToPos(tbl)}
                              >
                                Facturar POS
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {activeOrders.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 28 }}
                      >
                        No hay cuentas activas en este momento. Consulta &quot;Facturadas / Historial&quot; para revisar comandas liquidadas.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
