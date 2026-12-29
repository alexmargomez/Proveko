import React, { useMemo, useState } from 'react';
import {
  ModuleGate,
  PkDistributionStrip,
  PkKpiRow,
  PkLiveHeader,
  downloadCsvUtf8,
  formatCop,
} from '@platform/ui-sdk';
import type { Customer, DisplayMode } from '../../domain/models';
import {
  buildCustomersCsvData,
  computeCustomerPillCounts,
  filterCustomers,
  type ClientesPortfolioSummary,
} from '../../domain/rules';
import { CustomersBoardView } from '../components/CustomersBoardView';
import { CustomersTableView } from '../components/CustomersTableView';

export interface CustomersDirectoryPageProps {
  readonly customers: readonly Customer[];
  readonly summary: ClientesPortfolioSummary;
  readonly busy: boolean;
  readonly canBill: boolean;
  readonly onOpenNewCustomer: () => void;
  readonly onQuickDebtAction: (customer: Customer) => void;
  readonly onBillCustomer: (customer: Customer) => void;
  readonly onRequestDelete: (customer: Customer) => void;
}

export const CustomersDirectoryPage: React.FC<CustomersDirectoryPageProps> = ({
  customers,
  summary,
  busy,
  canBill,
  onOpenNewCustomer,
  onQuickDebtAction,
  onBillCustomer,
  onRequestDelete,
}) => {
  const [displayMode, setDisplayMode] = useState<DisplayMode>('board');
  const [activePill, setActivePill] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const pillCounts = useMemo(() => computeCustomerPillCounts(customers), [customers]);
  const filteredCustomers = useMemo(
    () => filterCustomers(customers, activePill, searchQuery),
    [customers, activePill, searchQuery]
  );

  const exportCsv = () => {
    const csv = buildCustomersCsvData(filteredCustomers);
    downloadCsvUtf8(csv.filename, csv.headers, csv.rows);
  };

  return (
    <ModuleGate module="directorio_clientes">
      <div className="pk-stack">
        <PkLiveHeader
          title="CRM Comercial y Terceros 360°"
          liveLabel="Sincronizado"
          subtitle="Directorio inteligente de clientes, convenios activos, tarifas preferenciales y salud crediticia."
          pills={[
            { key: 'ALL', label: 'Todos', count: customers.length },
            { key: 'CLEAN', label: 'Al Día', count: pillCounts.clean },
            { key: 'DEBT', label: 'Con Cartera Activa', count: pillCounts.debt },
            { key: 'CONTRACT', label: 'Con Convenio', count: pillCounts.withContract },
          ]}
          activePill={activePill}
          onPillChange={setActivePill}
          displayMode={displayMode}
          onDisplayModeChange={setDisplayMode}
          boardLabel="🎛️ Tarjetas 360°"
          tableLabel="📋 Vista Tabla"
          primaryActionLabel="+ Nuevo Cliente"
          onPrimaryAction={onOpenNewCustomer}
          extraActions={
            <button type="button" className="pk-btn pk-btn-outline" onClick={exportCsv}>
              📥 Exportar CSV
            </button>
          }
        />

        <PkKpiRow
          items={[
            { label: 'Clientes en Directorio', value: String(customers.length) },
            {
              label: 'Clientes con Convenio',
              value: String(pillCounts.withContract),
              color: 'var(--pk-primary)',
            },
            {
              label: 'Cartera Utilizada',
              value: formatCop(summary.totalCustomersDebt),
              color: 'var(--pk-amber)',
            },
            {
              label: 'Cupo Total Autorizado',
              value: formatCop(summary.totalCreditLimit),
              color: 'var(--pk-emerald)',
            },
          ]}
        />

        <PkDistributionStrip
          title="Exposición Crediticia Global: Cupo Total Disponible vs Cartera Utilizada"
          segments={[
            {
              label: 'Cupo Total Disponible',
              value: summary.availableGlobalCredit,
              displayValue: formatCop(summary.availableGlobalCredit),
              color: '#10b981',
            },
            {
              label: 'Cartera Utilizada',
              value: summary.totalCustomersDebt,
              displayValue: formatCop(summary.totalCustomersDebt),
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
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="🔎 Buscar cliente por código, razón social, NIT, ciudad o convenio..."
              aria-label="Filtrar clientes"
            />
            <span className="pk-badge pk-badge-slate">{filteredCustomers.length} terceros visibles</span>
          </div>

          {displayMode === 'table' && (
            <CustomersTableView
              customers={filteredCustomers}
              busy={busy}
              canBill={canBill}
              onQuickDebtAction={onQuickDebtAction}
              onBillCustomer={onBillCustomer}
              onRequestDelete={onRequestDelete}
            />
          )}
        </div>

        {displayMode === 'board' && (
          <CustomersBoardView
            customers={filteredCustomers}
            busy={busy}
            canBill={canBill}
            onQuickDebtAction={onQuickDebtAction}
            onBillCustomer={onBillCustomer}
            onRequestDelete={onRequestDelete}
          />
        )}
      </div>
    </ModuleGate>
  );
};
