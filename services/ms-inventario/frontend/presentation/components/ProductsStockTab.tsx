import React, { useMemo, useState } from 'react';
import {
  PkDistributionStrip,
  PkLiveHeader,
  PkPrintButton,
  PkSimpleSelect,
} from '@platform/ui-sdk';
import {
  DisplayMode,
  InventoryMetrics,
  Product,
  ValuationSegment,
  Warehouse,
} from '../../domain/models';
import { filterProducts } from '../../domain/rules';
import { ProductsBoardView, ProductsTableView } from './ProductsListViews';

interface ProductsStockTabProps {
  products: readonly Product[];
  warehouses: readonly Warehouse[];
  metrics: InventoryMetrics;
  valuationSegments: readonly ValuationSegment[];
  printPayload: Record<string, unknown>;
  busy: boolean;
  onOpenNewProduct: () => void;
  onExportCsv: () => void;
  onDelta: (product: Product, delta: number) => void;
  onRestock: (product: Product) => void;
  onTransfer: (product: Product) => void;
  onDelete: (product: Product) => void;
}

export const ProductsStockTab: React.FC<ProductsStockTabProps> = ({
  products,
  warehouses,
  metrics,
  valuationSegments,
  printPayload,
  busy,
  onOpenNewProduct,
  onExportCsv,
  onDelta,
  onRestock,
  onTransfer,
  onDelete,
}) => {
  const [displayMode, setDisplayMode] = useState<DisplayMode>('board');
  const [pill, setPill] = useState<string>('ALL');
  const [search, setSearch] = useState('');
  const [warehouseFilter, setWarehouseFilter] = useState('');

  const filteredProducts = useMemo(
    () => filterProducts(products, warehouseFilter, pill, search),
    [products, warehouseFilter, pill, search]
  );

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Centro Logístico y Existencias"
        liveLabel="Stock en vivo"
        subtitle="Galería operativa de referencias, semáforo de punto de reorden, valorización ponderada y traslados."
        pills={[
          { key: 'ALL', label: 'Todos', count: products.length },
          { key: 'OPTIMAL', label: 'Stock Óptimo', count: metrics.optimalCount },
          { key: 'REORDER', label: 'Alerta Reorden', count: metrics.reorderCount },
          { key: 'OUT', label: 'Agotados', count: metrics.outCount },
        ]}
        activePill={pill}
        onPillChange={setPill}
        displayMode={displayMode}
        onDisplayModeChange={setDisplayMode}
        boardLabel="🎛️ Galería de Stock"
        tableLabel="📋 Vista Tabla"
        primaryActionLabel="+ Nuevo Producto"
        onPrimaryAction={onOpenNewProduct}
        extraActions={
          <>
            <button type="button" className="pk-btn pk-btn-outline" onClick={onExportCsv}>
              📥 Exportar CSV
            </button>
            <PkPrintButton
              label="🖨️ Imprimir Inventario Valorizado"
              payload={printPayload}
              variant="primary"
            />
          </>
        }
      />

      <PkDistributionStrip
        title={
          warehouses.length > 1
            ? 'Valorización de Inventario Distribuida por Bodega'
            : 'Valorización de Inventario por Nivel de Disponibilidad'
        }
        segments={valuationSegments}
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
            onChange={(e) => setSearch(e.target.value)}
            placeholder="🔎 Buscar referencia por SKU, nombre, categoría o lote..."
          />
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ minWidth: 'min(100%, 240px)' }}>
              <PkSimpleSelect
                ariaLabel="Filtrar por bodega"
                value={warehouseFilter}
                onChange={setWarehouseFilter}
                allowClear
                placeholder="Todas las bodegas"
                options={[
                  { value: '', label: 'Todas las bodegas' },
                  ...warehouses.map((w) => ({
                    value: w.id,
                    label: `${w.code} — ${w.name}`,
                    sublabel: w.location,
                  })),
                ]}
              />
            </div>
            <span className="pk-badge pk-badge-slate">{filteredProducts.length} referencias</span>
          </div>
        </div>

        {displayMode === 'table' && (
          <ProductsTableView
            products={filteredProducts}
            busy={busy}
            onDelta={onDelta}
            onRestock={onRestock}
            onTransfer={onTransfer}
            onDelete={onDelete}
          />
        )}
      </div>

      {displayMode === 'board' && (
        <ProductsBoardView
          products={filteredProducts}
          busy={busy}
          onDelta={onDelta}
          onRestock={onRestock}
          onTransfer={onTransfer}
          onDelete={onDelete}
        />
      )}
    </div>
  );
};
