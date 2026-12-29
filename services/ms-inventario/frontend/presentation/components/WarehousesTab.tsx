import React, { useState } from 'react';
import { formatCop, PkLiveHeader, PkProgressBar, PkTicketCard } from '@platform/ui-sdk';
import { DisplayMode, Product, Warehouse } from '../../domain/models';
import { computeWarehouseStats } from '../../domain/rules';

interface WarehousesTabProps {
  warehouses: readonly Warehouse[];
  products: readonly Product[];
  totalCostVal: number;
  onOpenNewWarehouse: () => void;
}

export const WarehousesTab: React.FC<WarehousesTabProps> = ({
  warehouses,
  products,
  totalCostVal,
  onOpenNewWarehouse,
}) => {
  const [displayMode, setDisplayMode] = useState<DisplayMode>('board');

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Red de Bodegas y Centros de Almacenamiento"
        liveLabel="Almacenes en línea"
        subtitle="Distribución física de mercancías, responsables de custodia y ocupación valorizada por centro."
        displayMode={displayMode}
        onDisplayModeChange={setDisplayMode}
        boardLabel="🎛️ Tarjetas de Bodega"
        tableLabel="📋 Vista Tabla"
        primaryActionLabel="+ Nueva Bodega"
        onPrimaryAction={onOpenNewWarehouse}
      />

      {displayMode === 'board' ? (
        <div className="pk-cards-showcase">
          {warehouses.map((w) => {
            const { skuCount, units, value, sharePct } = computeWarehouseStats(
              w,
              products,
              totalCostVal
            );

            return (
              <PkTicketCard
                key={w.id}
                code={w.code}
                channelBadge={{ label: `${skuCount} SKUs`, tone: 'blue' }}
                title={w.name}
                subtitle={`📍 ${w.location || 'Ubicación principal'}`}
                metaLine={`👤 Responsable: ${w.manager || 'Administración General'}`}
                items={[
                  { name: 'Unidades Almacenadas', amount: `${units} uds` },
                  { name: 'Referencias Vinculadas', amount: String(skuCount) },
                ]}
                extraBody={
                  <PkProgressBar
                    label="Participación en Capital de Inventario"
                    valueLabel={`${Math.round(sharePct)}%`}
                    pct={sharePct}
                    tone="blue"
                  />
                }
                totalLabel="VALORIZADO BODEGA"
                totalValue={formatCop(value)}
                statusPill={{ label: 'Centro Operativo Activo', tone: 'emerald' }}
              />
            );
          })}
        </div>
      ) : (
        <div className="pk-card">
          <div className="pk-card-head">
            <div className="pk-card-title">🏢 Bodegas y Centros de Almacenamiento</div>
          </div>
          <div className="pk-card-body">
            <div className="pk-table-wrap">
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Nombre de Bodega</th>
                    <th>Ubicación</th>
                    <th>Responsable</th>
                  </tr>
                </thead>
                <tbody>
                  {warehouses.map((w) => (
                    <tr key={w.id}>
                      <td>
                        <strong>{w.code}</strong>
                      </td>
                      <td>{w.name}</td>
                      <td>{w.location}</td>
                      <td>{w.manager || 'Administración General'}</td>
                    </tr>
                  ))}
                  {warehouses.length === 0 && (
                    <tr>
                      <td
                        colSpan={4}
                        style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 28 }}
                      >
                        No hay bodegas registradas todavía.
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
