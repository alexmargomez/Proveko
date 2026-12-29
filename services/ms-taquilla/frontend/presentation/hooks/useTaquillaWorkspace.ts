import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type React from 'react';
import { downloadCsvUtf8, useAsyncAction, useLicensing, useToast } from '@platform/ui-sdk';
import {
  createEventAction,
  issueTicketAction,
  loadTaquillaWorkspace,
} from '../../application/actions';
import { buildTicketsCsvData } from '../../domain/documents';
import {
  DEFAULT_CUSTOMER_NAME,
  DEFAULT_CUSTOMER_NIT,
  DEFAULT_NEXT_EVENT_CODE,
  DEFAULT_NEXT_TICKET_CODE,
  DEFAULT_PAYMENT_METHOD,
  DEFAULT_ZONE,
  type CreateEventDraft,
  type CreateTicketDraft,
  type RemoteCustomer,
  type TaquillaDisplayMode,
  type Ticket,
  type TicketingEvent,
} from '../../domain/models';
import type { TaquillaRepository } from '../../domain/ports';
import {
  computeTaquillaMetrics,
  computeZonePricing,
  createInitialEventDraft,
  createInitialTicketDraft,
  filterEvents,
  filterTickets,
} from '../../domain/rules';

export function useTaquillaWorkspace(repository: TaquillaRepository) {
  const { hasService } = useLicensing();
  const { toast } = useToast();
  const { run, busy } = useAsyncAction();
  const hasClientes = hasService('ms-clientes');

  const [displayMode, setDisplayMode] = useState<TaquillaDisplayMode>('board');
  const [boxOfficeStudioOpen, setBoxOfficeStudioOpen] = useState(false);
  const [showEventModal, setShowEventModal] = useState(false);
  const [zonePillFilter, setZonePillFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [eventFilter, setEventFilter] = useState('');

  const [nextCode, setNextCode] = useState(DEFAULT_NEXT_TICKET_CODE);
  const [nextEventCode, setNextEventCode] = useState(DEFAULT_NEXT_EVENT_CODE);
  const [events, setEvents] = useState<TicketingEvent[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [customers, setCustomers] = useState<RemoteCustomer[]>([]);
  const [ticketDraft, setTicketDraft] = useState<CreateTicketDraft>(createInitialTicketDraft);
  const [eventDraft, setEventDraft] = useState<CreateEventDraft>(createInitialEventDraft);

  const selectedEventIdRef = useRef(ticketDraft.eventId);
  selectedEventIdRef.current = ticketDraft.eventId;

  const patchTicketDraft = useCallback((patch: Partial<CreateTicketDraft>) => {
    setTicketDraft((prev) => ({ ...prev, ...patch }));
  }, []);

  const patchEventDraft = useCallback((patch: Partial<CreateEventDraft>) => {
    setEventDraft((prev) => ({ ...prev, ...patch }));
  }, []);

  const reload = useCallback(async () => {
    try {
      const { state, customers: nextCustomers } = await loadTaquillaWorkspace(
        repository,
        hasClientes
      );
      setNextCode(state.nextCode);
      setNextEventCode(state.nextEventCode);
      setEvents(state.events);
      setTickets(state.tickets);
      setCustomers(nextCustomers);

      const currentEventId = selectedEventIdRef.current;
      if (!currentEventId || !state.events.some((item) => item.id === currentEventId)) {
        const first = state.events[0];
        setTicketDraft((prev) =>
          first
            ? {
                ...prev,
                eventId: first.id,
                zone: first.zone || DEFAULT_ZONE,
                unitPrice: String(first.basePrice ?? 0),
              }
            : { ...prev, eventId: '' }
        );
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : 'No fue posible cargar la taquilla');
    }
  }, [hasClientes, repository, toast]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const activeEvent = useMemo(
    () => events.find((ev) => ev.id === ticketDraft.eventId) || null,
    [events, ticketDraft.eventId]
  );

  const handleSelectEvent = useCallback(
    (evId: string) => {
      const found = events.find((ev) => ev.id === evId);
      setTicketDraft((prev) => ({
        ...prev,
        eventId: evId,
        ...(found
          ? { zone: found.zone || DEFAULT_ZONE, unitPrice: String(found.basePrice ?? 0) }
          : {}),
      }));
    },
    [events]
  );

  const handleZoneCardChange = useCallback(
    (nextZone: string) => {
      setTicketDraft((prev) => {
        const pricing = computeZonePricing(nextZone, activeEvent, prev.paymentMethod);
        return { ...prev, zone: nextZone, ...pricing };
      });
    },
    [activeEvent]
  );

  const openBoxOfficeStudio = useCallback((preselectedEvent?: TicketingEvent) => {
    if (preselectedEvent) {
      setTicketDraft((prev) => ({
        ...prev,
        eventId: preselectedEvent.id,
        zone: preselectedEvent.zone || DEFAULT_ZONE,
        unitPrice: String(preselectedEvent.basePrice ?? 0),
        paymentMethod:
          prev.paymentMethod === 'Cortesía' ? DEFAULT_PAYMENT_METHOD : prev.paymentMethod,
      }));
    }
    setBoxOfficeStudioOpen(true);
  }, []);

  const handleSelectCustomer = useCallback(
    (cliId: string) => {
      const found = customers.find((c) => c.id === cliId);
      setTicketDraft((prev) => ({
        ...prev,
        customerId: cliId,
        customerName: found ? found.name : DEFAULT_CUSTOMER_NAME,
        customerNit: found ? found.nit : DEFAULT_CUSTOMER_NIT,
      }));
    },
    [customers]
  );

  const handleCreateEvent = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      void run(async () => {
        try {
          const outcome = await createEventAction(repository, eventDraft);
          if (!outcome.ok) {
            toast(outcome.error);
            return;
          }
          toast(`Evento ${outcome.event.code} habilitado en taquilla`);
          setShowEventModal(false);
          setEventDraft((prev) => ({ ...prev, name: '' }));
          await reload();
          if (outcome.event.id) {
            setTicketDraft((prev) => ({
              ...prev,
              eventId: outcome.event.id,
              zone: outcome.event.zone,
              unitPrice: String(outcome.event.basePrice),
            }));
          }
        } catch (err) {
          toast(err instanceof Error ? err.message : 'Error creando evento');
        }
      });
    },
    [eventDraft, reload, repository, run, toast]
  );

  const handleIssueTicket = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      void run(async () => {
        try {
          const outcome = await issueTicketAction(repository, ticketDraft, activeEvent);
          if (!outcome.ok) {
            toast(outcome.error);
            return;
          }
          toast('Boleta emitida y lista para impresión térmica 80mm');
          setTicketDraft((prev) => ({ ...prev, qty: '1' }));
          setBoxOfficeStudioOpen(false);
          await reload();
        } catch (err) {
          toast(err instanceof Error ? err.message : 'No fue posible emitir la boleta');
        }
      });
    },
    [activeEvent, reload, repository, run, ticketDraft, toast]
  );

  const handleExportCsv = useCallback(() => {
    const csv = buildTicketsCsvData(tickets);
    downloadCsvUtf8(csv.filename, csv.headers, csv.rows);
  }, [tickets]);

  const metrics = useMemo(() => computeTaquillaMetrics(events, tickets), [events, tickets]);
  const filteredEvents = useMemo(
    () => filterEvents(events, eventFilter, zonePillFilter, searchQuery),
    [events, eventFilter, zonePillFilter, searchQuery]
  );
  const filteredTickets = useMemo(
    () => filterTickets(tickets, eventFilter, zonePillFilter, searchQuery),
    [tickets, eventFilter, zonePillFilter, searchQuery]
  );

  const qtyNumber = Math.max(1, Math.trunc(Number(ticketDraft.qty || 1)));
  const previewTotal =
    Math.max(0, Number(ticketDraft.qty || 0)) * Math.max(0, Number(ticketDraft.unitPrice || 0));
  const availableForSelected =
    activeEvent && activeEvent.capacity > 0
      ? Math.max(0, activeEvent.capacity - activeEvent.soldCount)
      : null;

  return {
    busy, hasClientes, displayMode, setDisplayMode,
    boxOfficeStudioOpen, setBoxOfficeStudioOpen, showEventModal, setShowEventModal,
    zonePillFilter, setZonePillFilter, searchQuery, setSearchQuery,
    eventFilter, setEventFilter, nextCode, nextEventCode,
    events, tickets, customers, ticketDraft, patchTicketDraft,
    eventDraft, patchEventDraft, activeEvent, metrics,
    filteredEvents, filteredTickets, qtyNumber, previewTotal, availableForSelected,
    handleSelectEvent, handleZoneCardChange, openBoxOfficeStudio,
    handleSelectCustomer, handleCreateEvent, handleIssueTicket, handleExportCsv,
  };
}
