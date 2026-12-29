import React, { useMemo } from 'react';
import {
  ModuleGate,
  PkLiveHeader,
  PkPrintButton,
  PkProgressBar,
  PkTicketCard,
  formatCop,
} from '@platform/ui-sdk';
import {
  buildSupplierPrintPayload,
  buildSuppliersDirectoryPrintPayload,
} from '../../domain/documents';
import type { DisplayMode, Supplier, SupplierOrderStat } from '../../domain/models';

export interface SuppliersSectionProps {
  readonly suppliers: readonly Supplier[];
  readonly filteredSuppliers: readonly Supplier[];
  readonly ordersCount: number;
  readonly totalOrderVolume: number;
  readonly supplierOrderStats: Map<string, SupplierOrderStat>;
  readonly supplierPill: string;
  readonly onSupplierPillChange: (pill: string) => void;
  readonly displayMode: DisplayMode;
  readonly onDisplayModeChange: (mode: DisplayMode) => void;
  readonly search: string;
  readonly onSearchChange: (val: string) => void;
  readonly canCreateOrders: boolean;
  readonly busy: boolean;
  readonly onOpenSupplierStudio: () => void;
  readonly onEmitOrderForSupplier: (supplierId: string) => void;
  readonly onRequestDeleteSupplier: (sup: Supplier) => void;
}

export const SuppliersSection: React.FC<SuppliersSectionProps> = ({
  suppliers,
  filteredSuppliers,
  ordersCount,
  totalOrderVolume,
  supplierOrderStats,
  supplierPill,
  onSupplierPillChange,
  displayMode,
  onDisplayModeChange,
  search,
  onSearchChange,
  canCreateOrders,
  busy,
  onOpenSupplierStudio,
  onEmitOrderForSupplier,
  onRequestDeleteSupplier,
}) => {
  const directoryPrintPayload = useMemo(
    () => buildSuppliersDirectoryPrintPayload(suppliers, ordersCount),
    [suppliers, ordersCount]
  );

  const withOrdersCount = suppliers.filter((s) => (supplierOrderStats.get(s.id)?.count || 0) > 0).length;
  const withCxpCount = suppliers.filter((s) => (supplierOrderStats.get(s.id)?.cxpVolume || 0) > 0).length;

  return (
    <ModuleGate module="directorio_proveedores">
      <div className="pk-stack">
        <PkLiveHeader
          title="Abastecimiento y Proveedores Homologados"
          liveLabel="Cadena activa"
          subtitle="Directorio corporativo de aliados nacionales e importadores con historial de abastecimiento."
          pills={[
            { key: 'ALL', label: 'Todos', count: suppliers.length },
            { key: 'WITH_ORDERS', label: 'Con Órdenes Emitidas', count: withOrdersCount },
            { key: 'WITH_CXP', label: 'Con Crédito CxP', count: withCxpCount },
          ]}
          activePill={supplierPill}
          onPillChange={onSupplierPillChange}
          displayMode={displayMode}
          onDisplayModeChange={onDisplayModeChange}
          boardLabel="🎛️ Tarjetas Proveedor"
          tableLabel="📋 Vista Tabla"
          primaryActionLabel="+ Nuevo Proveedor"
          onPrimaryAction={onOpenSupplierStudio}
          extraActions={
            <PkPrintButton
              label="🖨️ Imprimir Directorio"
              payload={directoryPrintPayload}
              variant="primary"
            />
          }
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
              placeholder="🔎 Buscar proveedor por código, razón social, NIT o ciudad..."
            />
            <span className="pk-badge pk-badge-slate">{filteredSuppliers.length} proveedores</span>
          </div>

          {displayMode === 'table' && (
            <div className="pk-card-body">
              <div className="pk-table-wrap">
                <table className="pk-table">
                  <thead>
                    <tr>
                      <th>Código</th>
                      <th>NIT</th>
                      <th>Razón Social</th>
                      <th>Ciudad</th>
                      <th>Contacto</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSuppliers.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 28 }}>
                          No existen proveedores registrados para el criterio consultado.
                        </td>
                      </tr>
                    ) : (
                      filteredSuppliers.map((sup) => (
                        <tr key={sup.id}>
                          <td>
                            <span className="pk-badge pk-badge-blue">{sup.code}</span>
                          </td>
                          <td>{sup.nit}</td>
                          <td style={{ fontWeight: 700 }}>{sup.name}</td>
                          <td>{sup.city}</td>
                          <td>
                            <div>{sup.phone || '—'}</div>
                            {sup.email && (
                              <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>{sup.email}</div>
                            )}
                          </td>
                          <td>
                            <div className="pk-row-actions">
                              {canCreateOrders && (
                                <button
                                  type="button"
                                  className="pk-btn pk-btn-primary pk-btn-sm"
                                  onClick={() => onEmitOrderForSupplier(sup.id)}
                                >
                                  📥 Emitir OC
                                </button>
                              )}
                              <PkPrintButton label="🖨️ Ficha" payload={buildSupplierPrintPayload(sup)} />
                              <button
                                type="button"
                                className="pk-btn pk-btn-danger pk-btn-sm"
                                onClick={() => onRequestDeleteSupplier(sup)}
                                disabled={busy}
                              >
                                Eliminar
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {displayMode === 'board' && (
          <div className="pk-cards-showcase">
            {filteredSuppliers.map((sup) => {
              const st = supplierOrderStats.get(sup.id) || { count: 0, volume: 0, cxpVolume: 0 };
              const sharePct = totalOrderVolume > 0 ? (st.volume / totalOrderVolume) * 100 : 0;
              return (
                <PkTicketCard
                  key={sup.id}
                  code={sup.code}
                  timeAgo={`NIT ${sup.nit}`}
                  channelBadge={{ label: `📍 ${sup.city}`, tone: 'blue' }}
                  title={sup.name}
                  subtitle={`📞 ${sup.phone || 'Sin teléfono'} · ✉️ ${sup.email || 'Sin correo'}`}
                  items={[
                    { name: 'Órdenes Emitidas', amount: `${st.count} OC` },
                    { name: 'Saldo CxP Asociado', amount: formatCop(st.cxpVolume) },
                  ]}
                  extraBody={
                    <PkProgressBar
                      label="Participación en Compras"
                      valueLabel={`${Math.round(sharePct)}% del volumen`}
                      pct={sharePct}
                      tone={st.cxpVolume > 0 ? 'amber' : 'emerald'}
                    />
                  }
                  totalLabel="VOLUMEN ACUMULADO"
                  totalValue={formatCop(st.volume)}
                  statusPill={{ label: 'Proveedor Homologado', tone: 'emerald' }}
                  primaryAction={
                    canCreateOrders
                      ? {
                          label: '+ Emitir Orden a este Proveedor',
                          tone: 'navy',
                          onClick: () => onEmitOrderForSupplier(sup.id),
                        }
                      : undefined
                  }
                  secondaryActions={
                    <>
                      <PkPrintButton label="🖨️ Ficha" payload={buildSupplierPrintPayload(sup)} />
                      <button
                        type="button"
                        className="pk-btn pk-btn-danger pk-btn-sm"
                        onClick={() => onRequestDeleteSupplier(sup)}
                        disabled={busy}
                      >
                        Eliminar
                      </button>
                    </>
                  }
                />
              );
            })}
          </div>
        )}
      </div>
    </ModuleGate>
  );
};
