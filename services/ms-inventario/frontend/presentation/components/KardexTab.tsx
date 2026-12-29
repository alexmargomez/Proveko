import React, { useMemo, useState } from 'react';
import { formatCop, PkLiveHeader, PkTicketCard } from '@platform/ui-sdk';
import { DisplayMode, KardexMovement } from '../../domain/models';
import { classifyKardex, countKardexByKind, filterKardex } from '../../domain/rules';

interface KardexTabProps {
  kardex: readonly KardexMovement[];
}

export const KardexTab: React.FC<KardexTabProps> = ({ kardex }) => {
  const [displayMode, setDisplayMode] = useState<DisplayMode>('board');
  const [pill, setPill] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  const counts = useMemo(() => countKardexByKind(kardex), [kardex]);
  const filteredKardex = useMemo(() => filterKardex(kardex, pill, search), [kardex, pill, search]);

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Auditoría Kardex Valorizado y Trazabilidad"
        liveLabel="Kardex continuo"
        subtitle="Secuencia cronológica de entradas, despachos, ajustes de inventario y traslados inter-bodega."
        pills={[
          { key: 'ALL', label: 'Todos', count: kardex.length },
          { key: 'IN', label: 'Entradas / Ingresos', count: counts.inCount },
          { key: 'OUT', label: 'Salidas / Consumos', count: counts.outCount },
          { key: 'TRANSFER', label: 'Traslados', count: counts.transferCount },
        ]}
        activePill={pill}
        onPillChange={setPill}
        displayMode={displayMode}
        onDisplayModeChange={setDisplayMode}
        boardLabel="🎛️ Línea de Tiempo"
        tableLabel="📋 Libro Kardex"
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
            placeholder="🔎 Buscar movimiento por SKU, producto, tipo o documento referencia..."
          />
          <span className="pk-badge pk-badge-slate">{filteredKardex.length} movimientos</span>
        </div>

        {displayMode === 'table' && (
          <div className="pk-card-body">
            <div className="pk-table-wrap">
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Tipo Movimiento</th>
                    <th>Producto</th>
                    <th>Bodega</th>
                    <th className="num">Cantidad</th>
                    <th className="num">Costo Unitario</th>
                    <th className="num">Saldo</th>
                    <th>Referencia</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredKardex.map((k) => (
                    <tr key={k.id}>
                      <td>{k.date}</td>
                      <td>
                        <strong>{k.type}</strong>
                      </td>
                      <td>
                        {k.productCode} — {k.productName}
                      </td>
                      <td>{k.warehouseName}</td>
                      <td className="num">{k.qty}</td>
                      <td className="num">{formatCop(k.unitCost)}</td>
                      <td className="num">
                        <strong>{k.balanceAfter}</strong>
                      </td>
                      <td>{k.reference}</td>
                    </tr>
                  ))}
                  {filteredKardex.length === 0 && (
                    <tr>
                      <td
                        colSpan={8}
                        style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 28 }}
                      >
                        No se encontraron movimientos de Kardex para el criterio consultado.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {displayMode === 'board' &&
        (filteredKardex.length === 0 ? (
          <div className="pk-kanban-empty">
            No existen registros en la línea de tiempo de Kardex para el filtro actual.
          </div>
        ) : (
          <div className="pk-cards-showcase">
            {filteredKardex.map((k) => {
              const kind = classifyKardex(k.type);
              return (
                <PkTicketCard
                  key={k.id}
                  code={k.productCode}
                  timeAgo={k.date}
                  channelBadge={{
                    label: k.type,
                    tone: kind === 'IN' ? 'emerald' : kind === 'TRANSFER' ? 'purple' : 'amber',
                  }}
                  title={k.productName}
                  subtitle={`🏢 ${k.warehouseName} · Ref: ${k.reference || 'Control interno'}`}
                  items={[
                    { name: 'Unidades Movidas', amount: `${k.qty}` },
                    { name: 'Costo Unitario Ponderado', amount: formatCop(k.unitCost) },
                  ]}
                  processNodes={[
                    { step: 1, label: 'Registro', sublabel: k.date.slice(0, 10), status: 'done' },
                    { step: 2, label: k.type, sublabel: `${k.qty} uds`, status: 'done' },
                    { step: 3, label: 'Saldo Final', sublabel: `${k.balanceAfter} uds`, status: 'done' },
                  ]}
                  totalLabel="SALDO POSTERIOR"
                  totalValue={`${k.balanceAfter} uds`}
                />
              );
            })}
          </div>
        ))}
    </div>
  );
};
