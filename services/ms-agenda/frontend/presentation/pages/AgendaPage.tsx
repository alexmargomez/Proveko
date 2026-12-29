import React from 'react';
import {
  ModuleGate,
  PkConfirmModal,
  PkKpiRow,
  PkLiveHeader,
  PkSimpleSelect,
} from '@platform/ui-sdk';
import type { TimePillFilter } from '../../domain/models';
import type { AgendaRepository } from '../../domain/ports';
import { useAgendaWorkspace } from '../hooks/useAgendaWorkspace';
import { ResourceOccupancyGrid } from '../components/ResourceOccupancyGrid';
import { AgendaBoardView } from '../components/AgendaBoardView';
import { AgendaTableView } from '../components/AgendaTableView';
import { AppointmentStudioDialog } from '../components/AppointmentStudioDialog';
import { ResourceModal } from '../components/ResourceModal';

export interface AgendaPageProps {
  readonly repository: AgendaRepository;
}

export const AgendaPage: React.FC<AgendaPageProps> = ({ repository }) => {
  const vm = useAgendaWorkspace(repository);

  return (
    <ModuleGate module="calendario_citas">
      <div className="pk-stack">
        <PkKpiRow
          items={[
            { label: 'Citas Activas', value: String(vm.counts.total), color: 'var(--pk-primary)' },
            {
              label: 'En Agenda para Hoy',
              value: String(vm.counts.today),
              color: 'var(--pk-emerald)',
            },
            {
              label: 'Consultorios y Especialistas',
              value: String(vm.resources.length),
              color: 'var(--pk-amber)',
            },
            { label: 'Próximo Consecutivo', value: vm.nextCode, color: '#0f172a' },
          ]}
        />

        <ResourceOccupancyGrid
          items={vm.resourceOccupancy}
          resourceFilter={vm.resourceFilter}
          onSelectResource={vm.setResourceFilter}
        />

        <PkLiveHeader
          title="Central de Citas y Consultorios"
          liveLabel="Agenda en vivo"
          subtitle="Coordina la atención diaria en sala, próximas fechas programadas y disponibilidad por especialista o recurso."
          displayMode={vm.displayMode}
          onDisplayModeChange={vm.setDisplayMode}
          boardLabel="🎛️ Tablero de Atención"
          tableLabel="📋 Vista Tabla"
          primaryActionLabel="+ Programar Cita"
          onPrimaryAction={() => vm.openStudioForResource()}
          pills={[
            { key: 'ALL', label: 'Todas', count: vm.counts.total },
            { key: 'TODAY', label: 'Para Hoy', count: vm.counts.today },
            { key: 'UPCOMING', label: 'Próximas', count: vm.counts.upcoming },
          ]}
          activePill={vm.timePillFilter}
          onPillChange={(k) => vm.setTimePillFilter(k as TimePillFilter)}
          extraActions={
            <>
              <button
                type="button"
                className="pk-btn pk-btn-outline"
                onClick={() => vm.setResourceModalOpen(true)}
              >
                + Nuevo Profesional / Recurso
              </button>
              <button
                type="button"
                className="pk-btn pk-btn-outline"
                onClick={vm.handleExportCsv}
              >
                📥 Exportar CSV
              </button>
            </>
          }
        />

        <div className="pk-card" style={{ padding: '12px 18px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 14,
              flexWrap: 'wrap',
            }}
          >
            <input
              className="pk-input pk-datatable-search"
              style={{ flex: 1, minWidth: 'min(100%, 260px)' }}
              placeholder="🔎 Buscar por código de cita, paciente/cliente, documento, especialista o motivo..."
              value={vm.searchQuery}
              onChange={(e) => vm.setSearchQuery(e.target.value)}
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <div style={{ minWidth: 'min(100%, 270px)' }}>
                <PkSimpleSelect
                  ariaLabel="Filtrar por profesional o recurso"
                  value={vm.resourceFilter}
                  onChange={vm.setResourceFilter}
                  allowClear
                  placeholder="Todos los profesionales y recursos"
                  options={[
                    { value: '', label: 'Todos los profesionales y recursos' },
                    ...vm.resources.map((r) => ({
                      value: r.id,
                      label: `${r.code} — ${r.name}`,
                      sublabel: r.specialty,
                    })),
                  ]}
                />
              </div>
              <span className="pk-badge pk-badge-slate">
                {vm.filteredAppointments.length} citas
              </span>
            </div>
          </div>
        </div>

        {vm.displayMode === 'board' ? (
          <AgendaBoardView
            todayAppointments={vm.todayLaneAppointments}
            upcomingAppointments={vm.upcomingLaneAppointments}
            allAppointments={vm.appointments}
            visibleResources={vm.visibleResources}
            todayPrefix={vm.todayPrefix}
            busy={vm.busy}
            onCancelAppointment={vm.setCancelTarget}
            onScheduleForResource={vm.openStudioForResource}
          />
        ) : (
          <AgendaTableView
            filteredAppointments={vm.filteredAppointments}
            totalAppointmentsCount={vm.appointments.length}
            busy={vm.busy}
            onCancelAppointment={vm.setCancelTarget}
          />
        )}
      </div>

      <AppointmentStudioDialog
        open={vm.studioOpen}
        busy={vm.busy}
        nextCode={vm.nextCode}
        appointmentType={vm.appointmentType}
        onAppointmentTypeChange={vm.handleAppointmentTypeChange}
        form={vm.studioForm}
        onChangeForm={vm.updateStudioForm}
        resources={vm.resources}
        selectedStudioResource={vm.selectedStudioResource}
        onOpenCreateResource={() => vm.setResourceModalOpen(true)}
        clientesEnabled={vm.clientesEnabled}
        customers={vm.customers}
        showClientDirectory={vm.showClientDirectory}
        useManualClient={vm.useManualClient}
        onToggleManualClient={() => vm.setUseManualClient((v) => !v)}
        onSubmit={vm.handleSchedule}
        onClose={() => vm.setStudioOpen(false)}
      />

      <ResourceModal
        open={vm.resourceModalOpen}
        busy={vm.busy}
        nextResourceCode={vm.nextResourceCode}
        form={vm.resourceForm}
        onChangeForm={vm.updateResourceForm}
        onSubmit={vm.handleCreateResource}
        onClose={() => vm.setResourceModalOpen(false)}
      />

      <PkConfirmModal
        open={Boolean(vm.cancelTarget)}
        title="Cancelar Cita Programada"
        message={
          vm.cancelTarget
            ? `¿Deseas cancelar la cita ${vm.cancelTarget.code} de ${vm.cancelTarget.customerName} programada para el ${vm.cancelTarget.dateTime} con ${vm.cancelTarget.resourceName}?`
            : ''
        }
        confirmLabel="Confirmar Cancelación"
        onConfirm={vm.handleConfirmCancel}
        onCancel={() => vm.setCancelTarget(null)}
        busy={vm.busy}
      />
    </ModuleGate>
  );
};
