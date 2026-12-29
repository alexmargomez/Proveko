import React, { useMemo, useState } from 'react';
import { PkKpiRow, PkLiveHeader, downloadCsvUtf8, formatCop } from '@platform/ui-sdk';
import { buildTablesCatalogCsv } from '../../domain/documents';
import type { DiningTable } from '../../domain/models';
import { resolveStage } from '../../domain/rules';

export interface TablesCatalogProps {
  tables: DiningTable[];
  busy: boolean;
  onOpenNewTable: () => void;
  onEditTable: (tbl: DiningTable) => void;
  onDeleteTable: (tbl: DiningTable) => void;
  onOpenTableDetail: (tbl: DiningTable) => void;
}

export const TablesCatalogSection: React.FC<TablesCatalogProps> = ({
  tables,
  busy,
  onOpenNewTable,
  onEditTable,
  onDeleteTable,
  onOpenTableDetail,
}) => {
  const [zonePill, setZonePill] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  const zones = useMemo(() => {
    const set = new Set<string>();
    for (const t of tables) {
      if (t.zone) set.add(t.zone);
    }
    return Array.from(set);
  }, [tables]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tables.filter((t) => {
      if (zonePill !== 'ALL' && t.zone !== zonePill) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.zone.toLowerCase().includes(q) ||
        (t.waiter || '').toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q)
      );
    });
  }, [tables, zonePill, search]);

  const totalSeats = useMemo(
    () => tables.reduce((acc, t) => acc + (t.guests && t.guests > 0 ? t.guests : 4), 0),
    [tables]
  );
  const freeCount = useMemo(
    () => tables.filter((t) => resolveStage(t) === 'LIBRE').length,
    [tables]
  );

  const handleExport = () => {
    const csv = buildTablesCatalogCsv(tables);
    downloadCsvUtf8(csv.filename, csv.headers, csv.rows);
  };

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Mesas y Ambientes"
        subtitle="Listado maestro de mesas físicas del establecimiento, capacidad de puestos, ambientes y mesero responsable."
        primaryActionLabel="+ Nueva Mesa"
        onPrimaryAction={onOpenNewTable}
        pills={[
          { key: 'ALL', label: 'Todos los Ambientes', count: tables.length },
          ...zones.map((z) => ({
            key: z,
            label: z,
            count: tables.filter((t) => t.zone === z).length,
          })),
        ]}
        activePill={zonePill}
        onPillChange={setZonePill}
        extraActions={
          <div className="pk-row-actions">
            <input
              className="pk-input"
              style={{ minWidth: 'min(100%, 230px)', minHeight: 38 }}
              placeholder="Buscar mesa, ambiente o mesero..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button
              type="button"
              className="pk-btn pk-btn-outline pk-btn-sm"
              onClick={handleExport}
            >
              CSV
            </button>
          </div>
        }
      />

      <PkKpiRow
        items={[
          { label: 'Mesas Registradas', value: String(tables.length), color: 'var(--pk-navy)' },
          { label: 'Aforo Total Instalado', value: `${totalSeats} puestos`, color: 'var(--pk-primary)' },
          { label: 'Disponibles Ahora', value: String(freeCount), color: 'var(--pk-emerald)' },
          {
            label: 'Con Cuenta Activa',
            value: String(tables.length - freeCount),
            color: 'var(--pk-amber)',
          },
        ]}
      />

      <div className="pk-card">
        <div className="pk-card-head">
          <div className="pk-card-title">Directorio de Mesas ({filtered.length})</div>
        </div>
        <div className="pk-card-body">
          <div className="pk-table-wrap">
            <table className="pk-table">
              <thead>
                <tr>
                  <th>Mesa / Ubicación</th>
                  <th>Ambiente / Zona</th>
                  <th>Capacidad</th>
                  <th>Mesero Base</th>
                  <th>Estado Operativo</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((tbl) => {
                  const isFree = resolveStage(tbl) === 'LIBRE';
                  return (
                    <tr key={tbl.id}>
                      <td>
                        <strong>{tbl.name}</strong>
                        <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>
                          {tbl.id.toUpperCase()}
                        </div>
                      </td>
                      <td>{tbl.zone}</td>
                      <td>{tbl.guests && tbl.guests > 0 ? `${tbl.guests} puestos` : '4 puestos'}</td>
                      <td>{tbl.waiter || 'Turno General'}</td>
                      <td>
                        <span className={`pk-badge ${isFree ? 'pk-badge-emerald' : 'pk-badge-blue'}`}>
                          {isFree
                            ? 'Disponible'
                            : `${tbl.orderCode ? `${tbl.orderCode} · ` : ''}${formatCop(tbl.total)}`}
                        </span>
                      </td>
                      <td>
                        <div className="pk-row-actions">
                          <button
                            type="button"
                            className="pk-btn pk-btn-outline pk-btn-sm"
                            onClick={() => onOpenTableDetail(tbl)}
                          >
                            Ver Cuenta
                          </button>
                          <button
                            type="button"
                            className="pk-btn pk-btn-outline pk-btn-sm"
                            disabled={busy}
                            onClick={() => onEditTable(tbl)}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            className="pk-btn pk-btn-danger pk-btn-sm"
                            disabled={busy || !isFree}
                            title={
                              isFree
                                ? 'Eliminar mesa'
                                : 'Liquida o retira la cuenta abierta antes de eliminar la mesa'
                            }
                            onClick={() => onDeleteTable(tbl)}
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 28 }}>
                      No hay mesas registradas para el filtro seleccionado.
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
