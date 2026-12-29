import React from 'react';
import {
  ModuleGate,
  PkDistributionStrip,
  PkKpiRow,
  PkLiveHeader,
  formatCop,
} from '@platform/ui-sdk';
import type { useHoteleriaWorkspace } from '../hooks/useHoteleriaWorkspace';
import { CheckInStudioDialog } from './CheckInStudioDialog';
import { ExtraChargeModal } from './ExtraChargeModal';
import { ReceptionRoomsBoard } from './ReceptionRoomsBoard';
import { ReceptionRoomsTable } from './ReceptionRoomsTable';

export interface ReceptionSectionProps {
  readonly ws: ReturnType<typeof useHoteleriaWorkspace>;
}

export const ReceptionSection: React.FC<ReceptionSectionProps> = ({ ws }) => {
  const { forms } = ws;

  return (
    <ModuleGate module="recepcion_habitaciones">
      <div className="pk-stack">
        <PkKpiRow
          items={[
            { label: 'Total Suites y Habitaciones', value: String(ws.rooms.length) },
            { label: 'Disponibles Ahora', value: String(ws.availableRooms.length), color: 'var(--pk-emerald)' },
            {
              label: 'Ocupación Actual',
              value: `${ws.occupiedRooms.length} (${ws.occupancyPct}%)`,
              color: 'var(--pk-primary)',
            },
            {
              label: 'Cartera Huéspedes en Casa',
              value: formatCop(ws.activeHotelTotal),
              color: 'var(--pk-amber)',
            },
          ]}
        />

        <PkDistributionStrip
          title="Panorama de Ocupación Hotelera por Estado"
          segments={[
            {
              label: 'Disponibles',
              value: ws.availableRooms.length,
              displayValue: `${ws.availableRooms.length} hab.`,
              color: '#10b981',
            },
            {
              label: 'Ocupadas (Huéspedes en casa)',
              value: ws.occupiedRooms.length,
              displayValue: `${ws.occupiedRooms.length} hab.`,
              color: '#2563eb',
            },
            {
              label: 'Mantenimiento / Alistamiento',
              value: ws.maintenanceRooms.length,
              displayValue: `${ws.maintenanceRooms.length} hab.`,
              color: '#f59e0b',
            },
          ]}
        />

        <PkLiveHeader
          title="Recepción y Suites"
          liveLabel="Ocupación en vivo"
          subtitle="Gestiona entradas de huéspedes, cargos de minibar o restaurante y cierres de cuenta hacia facturación electrónica."
          displayMode={ws.receptionDisplayMode}
          onDisplayModeChange={ws.setReceptionDisplayMode}
          boardLabel="🎛️ Rack Visual"
          tableLabel="📋 Vista Tabla"
          primaryActionLabel="+ Nuevo Check-In"
          onPrimaryAction={() => forms.openCheckInStudio()}
          pills={[
            { key: 'ALL', label: 'Todas', count: ws.rooms.length },
            { key: 'Disponible', label: 'Disponibles', count: ws.availableRooms.length },
            { key: 'Ocupada', label: 'Ocupadas', count: ws.occupiedRooms.length },
            { key: 'Mantenimiento', label: 'Mantenimiento', count: ws.maintenanceRooms.length },
          ]}
          activePill={ws.statusPillFilter}
          onPillChange={ws.setStatusPillFilter}
          extraActions={
            <>
              {ws.hasModule('historial_estadias') && (
                <button
                  type="button"
                  className="pk-btn pk-btn-outline"
                  onClick={() => ws.setActiveModuleKey('historial_estadias')}
                >
                  🕒 Historial ({ws.stayHistory.length})
                </button>
              )}
              <button
                type="button"
                className="pk-btn pk-btn-outline"
                onClick={() => forms.setShowNewRoomModal(true)}
              >
                + Nueva Habitación
              </button>
              <button
                type="button"
                className="pk-btn pk-btn-outline"
                onClick={ws.handleExportRoomsCsv}
              >
                📥 Exportar CSV
              </button>
            </>
          }
        />

        <div className="pk-card" style={{ padding: '12px 18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap' }}>
            <div className="pk-pill-tabs" role="tablist" aria-label="Filtrar por piso">
              <button
                type="button"
                className={`pk-pill-tab${ws.floorPillFilter === 'ALL' ? ' active' : ''}`}
                onClick={() => ws.setFloorPillFilter('ALL')}
              >
                🏢 Todos los Pisos
              </button>
              {ws.distinctFloors.map((fl) => (
                <button
                  key={fl}
                  type="button"
                  className={`pk-pill-tab${ws.floorPillFilter === fl ? ' active' : ''}`}
                  onClick={() => ws.setFloorPillFilter(fl)}
                >
                  {fl}
                </button>
              ))}
            </div>
            <input
              className="pk-input pk-datatable-search"
              style={{ minWidth: 'min(100%, 280px)', flex: '1 1 280px', maxWidth: 440 }}
              placeholder="🔎 Buscar suite, piso, acomodación, folio o huésped..."
              value={ws.roomSearch}
              onChange={(e) => ws.setRoomSearch(e.target.value)}
            />
          </div>
        </div>

        {ws.receptionDisplayMode === 'board' ? (
          <ReceptionRoomsBoard
            rooms={ws.filteredRooms}
            customers={ws.customers}
            busy={ws.busy}
            onCheckoutToPos={ws.handleCheckoutToPos}
            onOpenChargeModal={forms.openChargeModal}
            onOpenCheckInStudio={forms.openCheckInStudio}
          />
        ) : (
          <ReceptionRoomsTable
            rooms={ws.filteredRooms}
            customers={ws.customers}
            busy={ws.busy}
            onCheckoutToPos={ws.handleCheckoutToPos}
            onOpenChargeModal={forms.openChargeModal}
            onOpenCheckInStudio={forms.openCheckInStudio}
          />
        )}

        <CheckInStudioDialog
          open={forms.checkInStudioOpen}
          busy={ws.busy}
          nextCheckInCode={ws.nextCheckInCode}
          availableRooms={ws.availableRooms}
          customers={ws.customers}
          hasCustomerDirectory={ws.hasCustomerDirectory}
          effectiveManualMode={forms.effectiveManualMode}
          guestProfileType={forms.guestProfileType}
          selectedRoomId={forms.selectedRoomId}
          activeStudioRoom={forms.activeStudioRoom}
          estimatedCheckInSubtotal={forms.estimatedCheckInSubtotal}
          nights={forms.nights}
          selectedGuestId={forms.selectedGuestId}
          manualGuestName={forms.manualGuestName}
          manualGuestDoc={forms.manualGuestDoc}
          companionsCount={forms.companionsCount}
          corporateCompanyRef={forms.corporateCompanyRef}
          onClose={() => forms.setCheckInStudioOpen(false)}
          onGuestProfileChange={forms.handleGuestProfileChange}
          onSelectRoomId={forms.setSelectedRoomId}
          onOpenNewRoomModal={() => forms.setShowNewRoomModal(true)}
          onNightsChange={forms.setNights}
          onToggleManualGuest={() => forms.setUseManualGuest((v) => !v)}
          onSelectGuestId={forms.setSelectedGuestId}
          onManualGuestNameChange={forms.setManualGuestName}
          onManualGuestDocChange={forms.setManualGuestDoc}
          onCompanionsCountChange={forms.setCompanionsCount}
          onCorporateCompanyRefChange={forms.setCorporateCompanyRef}
          onSubmit={forms.handleCheckIn}
        />

        <ExtraChargeModal
          room={forms.chargeModalRoom}
          busy={ws.busy}
          concept={forms.chargeConcept}
          amount={forms.chargeAmount}
          onConceptChange={forms.setChargeConcept}
          onAmountChange={forms.setChargeAmount}
          onClose={() => forms.setChargeModalRoom(null)}
          onSubmit={forms.handleSubmitExtraCharge}
        />
      </div>
    </ModuleGate>
  );
};
