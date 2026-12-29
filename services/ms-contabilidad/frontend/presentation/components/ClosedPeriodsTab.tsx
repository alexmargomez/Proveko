import React, { useState } from 'react';
import type { ClosedPeriod } from '../../domain/models';

interface ClosedPeriodsTabProps {
  todayYM: string;
  closedPeriods: ClosedPeriod[];
  busy: boolean;
  onClosePeriod: (periodYm: string, notes: string) => Promise<void>;
  onReopenPeriod: (periodYm: string) => Promise<void>;
}

export const ClosedPeriodsTab: React.FC<ClosedPeriodsTabProps> = ({
  todayYM,
  closedPeriods,
  busy,
  onClosePeriod,
  onReopenPeriod,
}) => {
  const [closePeriodYm, setClosePeriodYm] = useState(todayYM);
  const [closeNotes, setCloseNotes] = useState(
    'Cierre contable mensual conciliado y bloqueado para modificaciones'
  );

  return (
    <div className="pk-grid-2">
      <div className="pk-card">
        <div className="pk-card-head">
          <div className="pk-card-title">Bloquear / Cerrar Periodo Contable Mensual</div>
        </div>
        <div className="pk-card-body">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void onClosePeriod(closePeriodYm, closeNotes);
            }}
            className="pk-stack"
          >
            <div className="pk-field">
              <label>Periodo Fiscal (AAAA-MM) *</label>
              <input
                type="month"
                required
                value={closePeriodYm}
                onChange={(e) => setClosePeriodYm(e.target.value)}
              />
            </div>
            <div className="pk-field">
              <label>Acta / Observación de Cierre Contable *</label>
              <input
                required
                value={closeNotes}
                onChange={(e) => setCloseNotes(e.target.value)}
              />
            </div>
            <div style={{ fontSize: 12, color: 'var(--pk-muted)' }}>
              Al cerrar un periodo mensual, el motor contable impedirá registrar o alterar comprobantes en ese mes para proteger los estados financieros e impuestos presentados.
            </div>
            <div>
              <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
                Cerrar y Bloquear Periodo {closePeriodYm}
              </button>
            </div>
          </form>
        </div>
      </div>

      <div className="pk-card">
        <div className="pk-card-head">
          <div className="pk-card-title">Periodos Cerrados ({closedPeriods.length})</div>
        </div>
        <div className="pk-card-body">
          {closedPeriods.length === 0 ? (
            <div style={{ color: 'var(--pk-muted)', fontSize: 13 }}>
              Todos los periodos se encuentran abiertos actualmente.
            </div>
          ) : (
            <div className="pk-table-wrap">
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Periodo</th>
                    <th>Cerrado por</th>
                    <th>Observación</th>
                    <th>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {closedPeriods.map((cp) => (
                    <tr key={cp.periodYm}>
                      <td style={{ fontWeight: 800 }}>{cp.periodYm}</td>
                      <td>
                        <div>{cp.closedBy}</div>
                        <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>{cp.closedAt}</div>
                      </td>
                      <td style={{ fontSize: 12 }}>{cp.notes}</td>
                      <td>
                        <button
                          type="button"
                          className="pk-btn pk-btn-outline pk-btn-sm"
                          disabled={busy}
                          onClick={() => void onReopenPeriod(cp.periodYm)}
                        >
                          Reabrir
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
