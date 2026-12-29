import React, { useMemo } from 'react';
import {
  PkKanbanBoard,
  PkPrintButton,
  PkProgressBar,
  PkTicketCard,
} from '@platform/ui-sdk';
import {
  DAILY_SLOT_TARGET,
  type Appointment,
  type ProfResource,
} from '../../domain/models';
import {
  buildAppointmentReceiptPayload,
  buildAppointmentSteps,
  formatAppointmentClock,
  isAppointmentToday,
} from '../../domain/rules';

export interface AgendaBoardViewProps {
  readonly todayAppointments: readonly Appointment[];
  readonly upcomingAppointments: readonly Appointment[];
  readonly allAppointments: readonly Appointment[];
  readonly visibleResources: readonly ProfResource[];
  readonly todayPrefix: string;
  readonly busy: boolean;
  readonly onCancelAppointment: (apt: Appointment) => void;
  readonly onScheduleForResource: (resourceId: string) => void;
}

export const AgendaBoardView: React.FC<AgendaBoardViewProps> = ({
  todayAppointments,
  upcomingAppointments,
  allAppointments,
  visibleResources,
  todayPrefix,
  busy,
  onCancelAppointment,
  onScheduleForResource,
}) => {
  const countsByResource = useMemo(() => {
    const map = new Map<string, number>();
    for (const apt of allAppointments) {
      map.set(apt.resourceId, (map.get(apt.resourceId) || 0) + 1);
    }
    return map;
  }, [allAppointments]);

  const renderAppointmentCard = (apt: Appointment) => {
    const isToday = isAppointmentToday(apt, todayPrefix);
    const formattedClock = formatAppointmentClock(apt.dateTime);

    return (
      <PkTicketCard
        key={apt.id}
        code={apt.code}
        timeAgo={`🕒 ${formattedClock}`}
        channelBadge={{
          label: isToday ? '⏰ Para Hoy' : '📅 Próxima',
          tone: isToday ? 'amber' : 'blue',
        }}
        title={`👤 ${apt.customerName}`}
        subtitle={`${apt.customerNit ? `Doc: ${apt.customerNit} · ` : ''}📞 ${apt.customerPhone || 'Sin teléfono'}`}
        metaLine={`🩺 ${apt.resourceName} (${apt.resourceSpecialty})`}
        items={[{ qty: 1, name: apt.serviceName }]}
        highlightNote={apt.notes || undefined}
        processNodes={buildAppointmentSteps(isToday)}
        statusPill={{ label: apt.status || 'Confirmada', tone: 'emerald' }}
        secondaryActions={
          <>
            <PkPrintButton label="🖨️ Comprobante" payload={buildAppointmentReceiptPayload(apt)} />
            <button
              type="button"
              className="pk-btn pk-btn-danger pk-btn-sm"
              onClick={() => onCancelAppointment(apt)}
              disabled={busy}
            >
              ✕ Cancelar
            </button>
          </>
        }
      />
    );
  };

  return (
    <PkKanbanBoard
      columns={[
        {
          key: 'today',
          title: 'Para Hoy / En Sala',
          dotColor: 'amber',
          count: todayAppointments.length,
          emptyText: 'Sin citas programadas para la jornada de hoy',
          children: todayAppointments.map(renderAppointmentCard),
        },
        {
          key: 'upcoming',
          title: 'Próximas Fechas',
          dotColor: 'blue',
          count: upcomingAppointments.length,
          emptyText: 'No hay reservas futuras con este filtro',
          children: upcomingAppointments.map(renderAppointmentCard),
        },
        {
          key: 'resources',
          title: 'Recursos y Consultorios Activos',
          dotColor: 'purple',
          count: visibleResources.length,
          emptyText: 'Registra un profesional o consultorio para habilitar agenda',
          children: visibleResources.map((res) => {
            const resCount = countsByResource.get(res.id) || 0;
            const pct = Math.min(100, Math.round((resCount / DAILY_SLOT_TARGET) * 100));
            return (
              <PkTicketCard
                key={res.id}
                code={res.code}
                timeAgo={res.active ? 'Habilitado en agenda' : 'Inactivo'}
                channelBadge={{ label: res.specialty, tone: 'purple' }}
                title={res.name}
                subtitle={
                  res.phone
                    ? `📞 Contacto directo: ${res.phone}`
                    : 'Consultorio / Recurso institucional'
                }
                extraBody={
                  <PkProgressBar
                    label="Cupos asignados"
                    valueLabel={`${resCount} cita(s)`}
                    pct={pct}
                    tone="purple"
                  />
                }
                statusPill={{ label: 'Disponible para Agendar', tone: 'emerald' }}
                primaryAction={{
                  label: '📅 Agendar con este Recurso',
                  tone: 'purple',
                  disabled: busy,
                  onClick: () => onScheduleForResource(res.id),
                }}
              />
            );
          }),
        },
      ]}
    />
  );
};
