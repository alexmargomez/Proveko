import React from 'react';
import {
  PkAutoCodeInput,
  PkFullscreenDialog,
  PkSelect,
  PkTypeCards,
} from '@platform/ui-sdk';
import {
  APPOINTMENT_TYPE_CARDS,
  QUICK_SERVICES_BY_TYPE,
  type AppointmentModalType,
  type ExternalCustomerItem,
  type ProfResource,
  type ScheduleAppointmentDraft,
} from '../../domain/models';

export interface AppointmentStudioDialogProps {
  readonly open: boolean;
  readonly busy: boolean;
  readonly nextCode: string;
  readonly appointmentType: AppointmentModalType;
  readonly onAppointmentTypeChange: (key: string) => void;
  readonly form: ScheduleAppointmentDraft;
  readonly onChangeForm: (patch: Partial<ScheduleAppointmentDraft>) => void;
  readonly resources: ProfResource[];
  readonly selectedStudioResource?: ProfResource;
  readonly onOpenCreateResource: () => void;
  readonly clientesEnabled: boolean;
  readonly customers: ExternalCustomerItem[];
  readonly showClientDirectory: boolean;
  readonly useManualClient: boolean;
  readonly onToggleManualClient: () => void;
  readonly onSubmit: (e: React.FormEvent) => void;
  readonly onClose: () => void;
}

export const AppointmentStudioDialog: React.FC<AppointmentStudioDialogProps> = ({
  open,
  busy,
  nextCode,
  appointmentType,
  onAppointmentTypeChange,
  form,
  onChangeForm,
  resources,
  selectedStudioResource,
  onOpenCreateResource,
  clientesEnabled,
  customers,
  showClientDirectory,
  useManualClient,
  onToggleManualClient,
  onSubmit,
  onClose,
}) => {
  return (
    <PkFullscreenDialog
      open={open}
      title="Estudio de Agendamiento de Citas y Consultorios"
      subtitle="Elige el tipo de reserva, asigna especialista o sala y genera comprobante inmediato."
      badge={{ label: nextCode, tone: 'blue' }}
      onClose={onClose}
      subheader={
        <PkTypeCards
          label="1. Modalidad de Atención o Reserva"
          options={APPOINTMENT_TYPE_CARDS}
          value={appointmentType}
          onChange={onAppointmentTypeChange}
          disabled={busy}
        />
      }
      footerLeft={
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: 11, color: 'var(--pk-muted)', fontWeight: 700 }}>CITA</div>
            <div style={{ fontWeight: 900, color: 'var(--pk-navy)' }}>{nextCode}</div>
          </div>
          {selectedStudioResource && (
            <span className="pk-badge pk-badge-blue">
              🩺 {selectedStudioResource.name} ({selectedStudioResource.specialty})
            </span>
          )}
          <span className="pk-badge pk-badge-emerald">🕒 {form.dateTime.replace('T', ' ')}</span>
        </div>
      }
      footerActions={
        <>
          <button
            type="button"
            className="pk-btn pk-btn-outline"
            onClick={onClose}
            disabled={busy}
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="agenda-appointment-studio-form"
            className="pk-btn pk-btn-primary"
            disabled={busy}
          >
            {busy ? 'Agendando...' : '🕒 Confirmar y Programar Cita'}
          </button>
        </>
      }
    >
      <form id="agenda-appointment-studio-form" onSubmit={onSubmit} className="pk-stack">
        <div className="pk-card">
          <div className="pk-card-head">
            <div className="pk-card-title">
              2. Horario y Asignación de Especialista / Consultorio
            </div>
          </div>
          <div className="pk-card-body">
            <div className="pk-form-grid">
              <PkAutoCodeInput label="Código Cita" value={nextCode} />

              <div className="pk-field">
                <label>Fecha y Hora Programada *</label>
                <input
                  required
                  type="datetime-local"
                  value={form.dateTime}
                  onChange={(e) => onChangeForm({ dateTime: e.target.value })}
                />
              </div>

              <PkSelect
                label="Profesional / Consultorio / Recurso *"
                items={resources}
                value={form.resourceId}
                onChange={(resourceId) => onChangeForm({ resourceId })}
                getValue={(r) => r.id}
                getLabel={(r) => `${r.code} — ${r.name} (${r.specialty})`}
                onCreateNew={onOpenCreateResource}
                createLabel="+ Nuevo Profesional / Recurso"
                searchable
              />
            </div>
          </div>
        </div>

        <div className="pk-card">
          <div className="pk-card-head">
            <div className="pk-card-title">
              3. Identificación del{' '}
              {appointmentType === 'recurso' ? 'Solicitante / Responsable' : 'Paciente o Cliente'}
            </div>
            {clientesEnabled && customers.length > 0 && (
              <button
                type="button"
                className="pk-btn pk-btn-outline pk-btn-sm"
                onClick={onToggleManualClient}
              >
                {useManualClient
                  ? '👥 Elegir del Directorio'
                  : '✍️ Ingreso Directo Paciente/Cliente'}
              </button>
            )}
          </div>
          <div className="pk-card-body">
            <div className="pk-form-grid">
              {showClientDirectory ? (
                <div className="pk-col-span-full">
                  <PkSelect
                    label="Cliente / Paciente Registrado *"
                    items={customers}
                    value={form.customerId}
                    onChange={(customerId) => onChangeForm({ customerId })}
                    getValue={(c) => c.id}
                    getLabel={(c) => `${c.name} (${c.nit})`}
                    searchable
                  />
                </div>
              ) : (
                <>
                  <div className="pk-field">
                    <label>Nombre Completo Cliente / Paciente *</label>
                    <input
                      required
                      value={form.manualCustomerName}
                      onChange={(e) => onChangeForm({ manualCustomerName: e.target.value })}
                      placeholder="Ej: Mariana López Giraldo"
                    />
                  </div>
                  <div className="pk-field">
                    <label>Documento / NIT</label>
                    <input
                      value={form.manualCustomerNit}
                      onChange={(e) => onChangeForm({ manualCustomerNit: e.target.value })}
                      placeholder="Ej: 1020778410"
                    />
                  </div>
                  <div className="pk-field">
                    <label>Teléfono Móvil Contacto</label>
                    <input
                      value={form.manualCustomerPhone}
                      onChange={(e) => onChangeForm({ manualCustomerPhone: e.target.value })}
                      placeholder="Ej: 3154409980"
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="pk-card">
          <div className="pk-card-head">
            <div className="pk-card-title">
              4. Motivo de Atención, Servicio e Indicaciones Previas
            </div>
          </div>
          <div className="pk-card-body pk-stack">
            <div>
              <div className="pk-label" style={{ marginBottom: 8 }}>
                Motivos frecuentes para esta modalidad
              </div>
              <div className="pk-row-actions">
                {QUICK_SERVICES_BY_TYPE[appointmentType].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    className="pk-btn pk-btn-outline pk-btn-sm"
                    onClick={() =>
                      onChangeForm({ serviceName: preset.service, notes: preset.note })
                    }
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="pk-form-grid cols-2">
              <div className="pk-field">
                <label>Motivo / Servicio Solicitado *</label>
                <input
                  required
                  value={form.serviceName}
                  onChange={(e) => onChangeForm({ serviceName: e.target.value })}
                  placeholder="Ej: Valoración especializada"
                />
              </div>

              <div className="pk-field">
                <label>Observaciones e Indicaciones al Paciente</label>
                <input
                  value={form.notes}
                  onChange={(e) => onChangeForm({ notes: e.target.value })}
                  placeholder="Preparación previa o recomendaciones"
                />
              </div>
            </div>
          </div>
        </div>
      </form>
    </PkFullscreenDialog>
  );
};
