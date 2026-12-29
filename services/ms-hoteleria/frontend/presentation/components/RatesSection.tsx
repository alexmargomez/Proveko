import React from 'react';
import {
  ModuleGate,
  PkLiveHeader,
  PkProgressBar,
  PkTicketCard,
  formatCop,
} from '@platform/ui-sdk';
import type { useHoteleriaWorkspace } from '../hooks/useHoteleriaWorkspace';
import { RoomStudioDialog } from './RoomStudioDialog';

export interface RatesSectionProps {
  readonly ws: ReturnType<typeof useHoteleriaWorkspace>;
}

export const RatesSection: React.FC<RatesSectionProps> = ({ ws }) => {
  const { forms } = ws;

  return (
    <ModuleGate module="tarifas_temporadas">
      <div className="pk-stack">
        <PkLiveHeader
          title="Inventario de Suites y Tarifario Hotelero"
          liveLabel="Tarifario vigente"
          subtitle="Administra el catálogo oficial de habitaciones, acomodaciones por piso y tarifas por noche."
          displayMode={ws.ratesDisplayMode}
          onDisplayModeChange={ws.setRatesDisplayMode}
          boardLabel="🎛️ Catálogo Visual"
          tableLabel="📋 Vista Tabla"
          primaryActionLabel="+ Agregar Habitación"
          onPrimaryAction={() => forms.setRoomStudioOpen(true)}
          extraActions={
            <button
              type="button"
              className="pk-btn pk-btn-outline"
              onClick={ws.handleExportRoomsCsv}
            >
              📥 Exportar Tarifario CSV
            </button>
          }
        />

        <div className="pk-card" style={{ padding: '12px 18px' }}>
          <input
            className="pk-input pk-datatable-search"
            style={{ width: '100%' }}
            placeholder="🔎 Buscar en el tarifario por código, habitación, acomodación o piso..."
            value={ws.roomSearch}
            onChange={(e) => ws.setRoomSearch(e.target.value)}
          />
        </div>

        {ws.ratesDisplayMode === 'board' ? (
          <div className="pk-cards-showcase">
            {ws.filteredRooms.map((r) => (
              <PkTicketCard
                key={r.id}
                code={`Hab. ${r.roomNumber}`}
                timeAgo={r.id.toUpperCase()}
                channelBadge={{
                  label: r.floor,
                  tone: r.status === 'Ocupada' ? 'blue' : 'emerald',
                }}
                title={r.roomType}
                subtitle={`Ubicación: ${r.floor}`}
                extraBody={
                  <PkProgressBar
                    label="Posicionamiento tarifario"
                    valueLabel={`${formatCop(r.nightlyRate)} / noche`}
                    pct={Math.min(100, Math.round((r.nightlyRate / 450000) * 100))}
                    tone={r.status === 'Ocupada' ? 'blue' : 'emerald'}
                  />
                }
                totalLabel="TARIFA OFICIAL NOCHE"
                totalValue={formatCop(r.nightlyRate)}
                statusPill={{
                  label: r.status,
                  tone: r.status === 'Ocupada' ? 'blue' : 'emerald',
                }}
              />
            ))}
          </div>
        ) : (
          <div className="pk-card">
            <div className="pk-card-head">
              <div className="pk-card-title">📋 Inventario de Habitaciones y Tarifas Vigentes</div>
            </div>
            <div className="pk-card-body">
              <div className="pk-table-wrap">
                <table className="pk-table">
                  <thead>
                    <tr>
                      <th>Código</th>
                      <th>Habitación</th>
                      <th>Acomodación</th>
                      <th>Ubicación</th>
                      <th>Tarifa / Noche</th>
                      <th>Estado Actual</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ws.filteredRooms.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 24 }}>
                          No se encontraron habitaciones con ese criterio.
                        </td>
                      </tr>
                    ) : (
                      ws.filteredRooms.map((r) => (
                        <tr key={r.id}>
                          <td style={{ fontWeight: 700 }}>{r.id.toUpperCase()}</td>
                          <td style={{ fontWeight: 700 }}>{r.roomNumber}</td>
                          <td>{r.roomType}</td>
                          <td>{r.floor}</td>
                          <td style={{ fontWeight: 800 }}>{formatCop(r.nightlyRate)}</td>
                          <td>
                            <span
                              className={
                                r.status === 'Ocupada' ? 'pk-badge pk-badge-blue' : 'pk-badge pk-badge-emerald'
                              }
                            >
                              {r.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        <RoomStudioDialog
          open={forms.roomStudioOpen}
          busy={ws.busy}
          roomNumber={forms.roomNumber}
          roomType={forms.roomType}
          floor={forms.floor}
          nightlyRate={forms.nightlyRate}
          onRoomNumberChange={forms.setRoomNumber}
          onRoomTypeChange={forms.setRoomType}
          onFloorChange={forms.setFloor}
          onNightlyRateChange={forms.setNightlyRate}
          onClose={() => forms.setRoomStudioOpen(false)}
          onSubmit={forms.submitCreateRoom('studio')}
        />
      </div>
    </ModuleGate>
  );
};
