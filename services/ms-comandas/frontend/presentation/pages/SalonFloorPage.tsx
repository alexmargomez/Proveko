import React from 'react';
import { PkKpiRow, PkLiveHeader, formatCop } from '@platform/ui-sdk';
import type {
  AccountsSubTab,
  ChannelPillKey,
  DiningTable,
  OrderChannel,
  OrderHistoryRecord,
  OrderStage,
  SalonDisplayMode,
} from '../../domain/models';
import { resolveStage } from '../../domain/rules';
import { ActiveAccountsTable } from '../components/ActiveAccountsTable';
import { FloorPlanView } from '../components/FloorPlanView';

interface SalonFloorPageProps {
  salonView: SalonDisplayMode;
  onSalonViewChange: (mode: SalonDisplayMode) => void;
  accountsSubTab: AccountsSubTab;
  onAccountsSubTabChange: (tab: AccountsSubTab) => void;
  physicalTables: DiningTable[];
  filteredFloorTables: DiningTable[];
  activeOrders: DiningTable[];
  nonTableOrders: DiningTable[];
  orderHistory: OrderHistoryRecord[];
  totalLiveBilling: number;
  floorZoneList: string[];
  floorZonePill: string;
  onFloorZonePillChange: (zone: string) => void;
  channelFilter: ChannelPillKey;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  busy: boolean;
  canManageOrders: boolean;
  onRefresh: () => void;
  onExportCsv: () => void;
  onSelectTable: (tableId: string) => void;
  onStageChange: (tbl: DiningTable, nextStage: OrderStage) => void;
  onOpenOrderStudio: (preset?: { channel?: OrderChannel; table?: DiningTable }) => void;
  onPassToPos: (tbl: DiningTable) => void;
  onOpenInvoiceModule?: (invoiceNumber: string) => void;
}

export const SalonFloorPage: React.FC<SalonFloorPageProps> = ({
  salonView,
  onSalonViewChange,
  accountsSubTab,
  onAccountsSubTabChange,
  physicalTables,
  filteredFloorTables,
  activeOrders,
  nonTableOrders,
  orderHistory,
  totalLiveBilling,
  floorZoneList,
  floorZonePill,
  onFloorZonePillChange,
  channelFilter,
  searchQuery,
  onSearchChange,
  busy,
  canManageOrders,
  onRefresh,
  onExportCsv,
  onSelectTable,
  onStageChange,
  onOpenOrderStudio,
  onPassToPos,
  onOpenInvoiceModule,
}) => {
  const freeTablesCount = physicalTables.filter((t) => resolveStage(t) === 'LIBRE').length;
  const occupiedTablesCount = physicalTables.length - freeTablesCount;

  return (
    <>
      <PkLiveHeader
        title="Mapa de Mesas y Pedidos"
        liveLabel="En vivo"
        subtitle="Haz clic sobre cualquier mesa o pedido para consultar su cuenta en modal, agregar platos o liquidar en Caja POS."
        primaryActionLabel={canManageOrders ? '+ Nueva Comanda' : undefined}
        onPrimaryAction={canManageOrders ? () => onOpenOrderStudio() : undefined}
        extraActions={
          <>
            <div className="pk-segmented" role="tablist" aria-label="Vista de salón y cuentas">
              <button
                type="button"
                role="tab"
                aria-selected={salonView === 'floor'}
                className={`pk-segmented-btn${salonView === 'floor' ? ' active' : ''}`}
                onClick={() => onSalonViewChange('floor')}
              >
                Plano de Mesas
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={salonView === 'table'}
                className={`pk-segmented-btn${salonView === 'table' ? ' active' : ''}`}
                onClick={() => onSalonViewChange('table')}
              >
                Cuentas e Historial ({activeOrders.length} / {orderHistory.length})
              </button>
            </div>

            <button
              type="button"
              className="pk-btn pk-btn-outline pk-btn-sm"
              disabled={busy}
              onClick={onRefresh}
              title="Actualizar estado del salón"
            >
              Actualizar
            </button>
          </>
        }
      />

      <PkKpiRow
        items={[
          {
            label: 'Mesas Disponibles',
            value: `${freeTablesCount} / ${physicalTables.length}`,
            color: 'var(--pk-emerald)',
          },
          {
            label: 'Mesas Ocupadas',
            value: String(occupiedTablesCount),
            color: 'var(--pk-primary)',
          },
          {
            label: 'Domicilios y Para Llevar',
            value: String(nonTableOrders.length),
            color: 'var(--pk-amber)',
          },
          {
            label: 'Cuentas Abiertas',
            value: formatCop(totalLiveBilling),
            color: 'var(--pk-navy)',
          },
        ]}
      />

      {salonView === 'floor' ? (
        <FloorPlanView
          physicalTables={physicalTables}
          filteredFloorTables={filteredFloorTables}
          nonTableOrders={nonTableOrders}
          floorZoneList={floorZoneList}
          floorZonePill={floorZonePill}
          onFloorZonePillChange={onFloorZonePillChange}
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
          busy={busy}
          onSelectTable={onSelectTable}
          onStageChange={onStageChange}
          onOpenOrderStudio={onOpenOrderStudio}
        />
      ) : (
        <ActiveAccountsTable
          accountsSubTab={accountsSubTab}
          onAccountsSubTabChange={onAccountsSubTabChange}
          activeOrders={activeOrders}
          orderHistory={orderHistory}
          channelFilter={channelFilter}
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
          busy={busy}
          canManageOrders={canManageOrders}
          onExportCsv={onExportCsv}
          onRefresh={onRefresh}
          onSelectTable={onSelectTable}
          onStageChange={onStageChange}
          onPassToPos={onPassToPos}
          onOpenInvoiceModule={onOpenInvoiceModule}
        />
      )}
    </>
  );
};
