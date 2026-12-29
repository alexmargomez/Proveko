import React from 'react';
import { PkPrintButton } from '@platform/ui-sdk';
import type { Appointment } from '../../domain/models';
import { buildAppointmentReceiptPayload } from '../../domain/rules';

export interface AgendaTableViewProps {
  readonly filteredAppointments: readonly Appointment[];
  readonly totalAppointmentsCount: number;
  readonly busy: boolean;
  readonly onCancelAppointment: (apt: Appointment) => void;
}

export const AgendaTableView: React.FC<AgendaTableViewProps> = ({
  filteredAppointments,
  totalAppointmentsCount,
  busy,
  onCancelAppointment,
}) => {
  return (
    <div className="pk-card">
      <div className="pk-card-head">
        <div className="pk-card-title">📋 Agenda Tabular de Citas Programadas</div>
      </div>
      <div className="pk-card-body">
        <div className="pk-table-wrap">
          <table className="pk-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Fecha y Hora</th>
                <th>Cliente / Paciente</th>
                <th>Teléfono</th>
                <th>Profesional / Recurso</th>
                <th>Servicio / Motivo</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredAppointments.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 28 }}
                  >
                    {totalAppointmentsCount === 0
                      ? 'No hay citas programadas todavía. Haz clic en "+ Programar Cita" para crear una nueva reserva.'
                      : 'No se encontraron citas con el filtro seleccionado.'}
                  </td>
                </tr>
              ) : (
                filteredAppointments.map((apt) => (
                  <tr key={apt.id}>
                    <td>
                      <span className="pk-badge pk-badge-blue">{apt.code}</span>
                    </td>
                    <td style={{ fontWeight: 800 }}>{apt.dateTime}</td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{apt.customerName}</div>
                      {apt.customerNit && (
                        <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>
                          {apt.customerNit}
                        </div>
                      )}
                    </td>
                    <td>{apt.customerPhone || '—'}</td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{apt.resourceName}</div>
                      <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>
                        {apt.resourceSpecialty}
                      </div>
                    </td>
                    <td>
                      <div>{apt.serviceName}</div>
                      {apt.notes && (
                        <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>{apt.notes}</div>
                      )}
                    </td>
                    <td>
                      <span className="pk-badge pk-badge-emerald">{apt.status}</span>
                    </td>
                    <td>
                      <div className="pk-row-actions">
                        <PkPrintButton
                          label="🖨️ Comprobante"
                          payload={buildAppointmentReceiptPayload(apt)}
                        />
                        <button
                          type="button"
                          className="pk-btn pk-btn-danger pk-btn-sm"
                          onClick={() => onCancelAppointment(apt)}
                          disabled={busy}
                        >
                          ✕ Cancelar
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
    </div>
  );
};
