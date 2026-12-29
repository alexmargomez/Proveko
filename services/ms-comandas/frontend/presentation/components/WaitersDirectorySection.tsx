import React, { useMemo, useState } from 'react';
import { PkKpiRow, PkLiveHeader, downloadCsvUtf8 } from '@platform/ui-sdk';
import { buildWaitersCsv } from '../../domain/documents';
import type { DiningTable, WaiterRecord } from '../../domain/models';
import { resolveStage } from '../../domain/rules';

export interface WaitersDirectoryProps {
  waiters: WaiterRecord[];
  tables: DiningTable[];
  nextWaiterCode: string;
  busy: boolean;
  onOpenNewWaiter: () => void;
  onEditWaiter: (waiter: WaiterRecord) => void;
  onDeleteWaiter: (waiter: WaiterRecord) => void;
}

export const WaitersDirectorySection: React.FC<WaitersDirectoryProps> = ({
  waiters,
  tables,
  nextWaiterCode,
  busy,
  onOpenNewWaiter,
  onEditWaiter,
  onDeleteWaiter,
}) => {
  const [statusPill, setStatusPill] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  const [search, setSearch] = useState('');

  const activeOrderCountByWaiter = useMemo(() => {
    const map = new Map<string, number>();
    for (const t of tables) {
      if (resolveStage(t) === 'LIBRE' || (t.items || []).length === 0) continue;
      const key = (t.waiter || '').trim().toLowerCase();
      if (!key) continue;
      map.set(key, (map.get(key) || 0) + 1);
    }
    return map;
  }, [tables]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return waiters.filter((w) => {
      if (statusPill === 'ACTIVE' && !w.active) return false;
      if (statusPill === 'INACTIVE' && w.active) return false;
      if (!q) return true;
      return (
        w.fullName.toLowerCase().includes(q) ||
        w.code.toLowerCase().includes(q) ||
        (w.docId || '').toLowerCase().includes(q) ||
        (w.phone || '').toLowerCase().includes(q) ||
        (w.zone || '').toLowerCase().includes(q)
      );
    });
  }, [waiters, statusPill, search]);

  const activeWaitersCount = useMemo(
    () => waiters.filter((w) => w.active).length,
    [waiters]
  );

  const handleExport = () => {
    const csv = buildWaitersCsv(waiters);
    downloadCsvUtf8(csv.filename, csv.headers, csv.rows);
  };

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Meseros y Personal de Atención"
        subtitle="Directorio operativo de meseros, anfitriones y baristas con asignación de ambiente, turno y cuentas en atención."
        primaryActionLabel="+ Nuevo Mesero"
        onPrimaryAction={onOpenNewWaiter}
        pills={[
          { key: 'ALL', label: 'Todo el Personal', count: waiters.length },
          { key: 'ACTIVE', label: 'Activos en Turno', count: activeWaitersCount },
          { key: 'INACTIVE', label: 'Inactivos', count: waiters.length - activeWaitersCount },
        ]}
        activePill={statusPill}
        onPillChange={(k) => setStatusPill(k as 'ALL' | 'ACTIVE' | 'INACTIVE')}
        extraActions={
          <div className="pk-row-actions">
            <input
              className="pk-input"
              style={{ minWidth: 'min(100%, 230px)', minHeight: 38 }}
              placeholder="Buscar mesero, documento o zona..."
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
          { label: 'Personal Registrado', value: String(waiters.length), color: 'var(--pk-navy)' },
          { label: 'Meseros Activos', value: String(activeWaitersCount), color: 'var(--pk-emerald)' },
          {
            label: 'Cuentas Atendidas Hoy',
            value: String(Array.from(activeOrderCountByWaiter.values()).reduce((a, b) => a + b, 0)),
            color: 'var(--pk-primary)',
          },
          {
            label: 'Inactivos / Descanso',
            value: String(waiters.length - activeWaitersCount),
            color: 'var(--pk-amber)',
          },
        ]}
      />

      <div className="pk-card">
        <div className="pk-card-head">
          <div className="pk-card-title">Listado de Meseros ({filtered.length})</div>
          <span className="pk-badge pk-badge-slate">Próximo Código: {nextWaiterCode}</span>
        </div>
        <div className="pk-card-body">
          <div className="pk-table-wrap">
            <table className="pk-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Mesero / Documento</th>
                  <th>Contacto</th>
                  <th>Ambiente / Turno</th>
                  <th>Cuentas en Vivo</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((w) => {
                  const liveCount =
                    activeOrderCountByWaiter.get(w.fullName.trim().toLowerCase()) || 0;
                  return (
                    <tr key={w.id}>
                      <td>
                        <strong>{w.code}</strong>
                      </td>
                      <td>
                        <strong>{w.fullName}</strong>
                        {w.docId && (
                          <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>
                            ID: {w.docId}
                          </div>
                        )}
                      </td>
                      <td>{w.phone || '—'}</td>
                      <td>
                        <div>{w.zone}</div>
                        <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>{w.shift}</div>
                      </td>
                      <td>
                        {liveCount > 0 ? (
                          <span className="pk-badge pk-badge-blue">{liveCount} activa(s)</span>
                        ) : (
                          <span style={{ fontSize: 12, color: 'var(--pk-muted)' }}>Sin cuentas</span>
                        )}
                      </td>
                      <td>
                        <span
                          className={`pk-badge ${w.active ? 'pk-badge-emerald' : 'pk-badge-slate'}`}
                        >
                          {w.active ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td>
                        <div className="pk-row-actions">
                          <button
                            type="button"
                            className="pk-btn pk-btn-outline pk-btn-sm"
                            disabled={busy}
                            onClick={() => onEditWaiter(w)}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            className="pk-btn pk-btn-danger pk-btn-sm"
                            disabled={busy}
                            onClick={() => onDeleteWaiter(w)}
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
                    <td colSpan={7} style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 28 }}>
                      No hay meseros registrados para el filtro actual. Usa &quot;+ Nuevo Mesero&quot; para registrar personal.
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
