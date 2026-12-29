import React from 'react';
import {
  ModuleGate,
  PkDistributionStrip,
  PkLiveHeader,
  PkSimpleSelect,
  formatCop,
} from '@platform/ui-sdk';
import type { DisplayMode, OrderSummary, PurchaseOrder, Supplier } from '../../domain/models';
import { OrderBoardCards } from './OrderBoardCards';
import { OrderTable } from './OrderTable';

export interface OrdersSectionProps {
  readonly ordersCount: number;
  readonly filteredOrders: readonly PurchaseOrder[];
  readonly suppliers: readonly Supplier[];
  readonly orderSummary: OrderSummary;
  readonly orderPill: string;
  readonly onOrderPillChange: (pill: string) => void;
  readonly displayMode: DisplayMode;
  readonly onDisplayModeChange: (mode: DisplayMode) => void;
  readonly search: string;
  readonly onSearchChange: (val: string) => void;
  readonly supplierFilter: string;
  readonly onSupplierFilterChange: (val: string) => void;
  readonly cajaEnabled: boolean;
  readonly onOpenOrderStudio: () => void;
  readonly onExportCsv: () => void;
  readonly onConciliateTreasury: (ord: PurchaseOrder) => void;
}

export const OrdersSection: React.FC<OrdersSectionProps> = ({
  ordersCount,
  filteredOrders,
  suppliers,
  orderSummary,
  orderPill,
  onOrderPillChange,
  displayMode,
  onDisplayModeChange,
  search,
  onSearchChange,
  supplierFilter,
  onSupplierFilterChange,
  cajaEnabled,
  onOpenOrderStudio,
  onExportCsv,
  onConciliateTreasury,
}) => (
  <ModuleGate module="ordenes_compra">
    <div className="pk-stack">
      <PkLiveHeader
        title="Abastecimiento y Compras"
        liveLabel="Cadena activa"
        subtitle="Emisión de órdenes a proveedores, ingreso sincronizado a almacén y seguimiento de obligaciones CxP."
        pills={[
          { key: 'ALL', label: 'Todas', count: ordersCount },
          { key: 'CONTADO', label: 'Contado', count: orderSummary.contadoCount },
          { key: 'CXP', label: 'Crédito CxP', count: orderSummary.cxpCount },
        ]}
        activePill={orderPill}
        onPillChange={onOrderPillChange}
        displayMode={displayMode}
        onDisplayModeChange={onDisplayModeChange}
        boardLabel="🎛️ Tablero de Órdenes"
        tableLabel="📋 Vista Tabla"
        primaryActionLabel="+ Nueva Orden de Compra"
        onPrimaryAction={onOpenOrderStudio}
        extraActions={
          <button type="button" className="pk-btn pk-btn-outline" onClick={onExportCsv}>
            📥 Exportar CSV
          </button>
        }
      />

      <PkDistributionStrip
        title="Estructura Financiera de Abastecimiento: Compras de Contado vs Cuentas por Pagar CxP"
        segments={[
          {
            label: 'Compras de Contado / Liquidación Directa',
            value: orderSummary.contadoTotal,
            displayValue: formatCop(orderSummary.contadoTotal),
            color: '#10b981',
          },
          {
            label: 'Cuentas por Pagar Proveedores (CxP)',
            value: orderSummary.cxpTotal,
            displayValue: formatCop(orderSummary.cxpTotal),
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
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="🔎 Buscar orden por consecutivo, proveedor, NIT o referencia..."
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ minWidth: 'min(100%, 250px)' }}>
              <PkSimpleSelect
                ariaLabel="Filtrar por proveedor"
                value={supplierFilter}
                onChange={onSupplierFilterChange}
                allowClear
                placeholder="Todos los proveedores"
                options={[
                  { value: '', label: 'Todos los proveedores' },
                  ...suppliers.map((s) => ({
                    value: s.id,
                    label: `${s.code} — ${s.name}`,
                    sublabel: s.nit,
                  })),
                ]}
              />
            </div>
            <span className="pk-badge pk-badge-slate">{filteredOrders.length} órdenes</span>
          </div>
        </div>

        {displayMode === 'table' && <OrderTable orders={filteredOrders} />}
      </div>

      {displayMode === 'board' && (
        <OrderBoardCards
          orders={filteredOrders}
          cajaEnabled={cajaEnabled}
          onConciliateTreasury={onConciliateTreasury}
        />
      )}
    </div>
  </ModuleGate>
);
