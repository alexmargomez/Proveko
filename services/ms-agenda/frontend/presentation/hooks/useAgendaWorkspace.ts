import { useState, useEffect, useCallback, useMemo } from 'react';
import { useLicensing, useToast, useAsyncAction, downloadCsvUtf8 } from '@platform/ui-sdk';
import {
  DEFAULT_NEXT_CODE,
  DEFAULT_NEXT_RESOURCE_CODE,
  DEFAULT_RESOURCE_SPECIALTY,
  QUICK_SERVICES_BY_TYPE,
  type AgendaDisplayMode,
  type Appointment,
  type AppointmentModalType,
  type CreateResourceDraft,
  type ExternalCustomerItem,
  type ProfResource,
  type ScheduleAppointmentDraft,
  type TimePillFilter,
} from '../../domain/models';
import type { AgendaRepository } from '../../domain/ports';
import {
  buildAgendaCsvData,
  computeAgendaCounts,
  computeResourceOccupancy,
  filterAppointments,
  getDefaultAppointmentDateTime,
  getTodayDatePrefix,
  isAppointmentToday,
} from '../../domain/rules';
import {
  cancelAppointmentAction,
  createResourceAction,
  loadAgendaWorkspace,
  scheduleAppointmentAction,
} from '../../application/actions';

function createInitialStudioForm(): ScheduleAppointmentDraft {
  return {
    resourceId: '',
    customerId: '',
    manualCustomerName: '',
    manualCustomerNit: '',
    manualCustomerPhone: '',
    dateTime: getDefaultAppointmentDateTime(),
    serviceName: '',
    notes: '',
  };
}

export function useAgendaWorkspace(repository: AgendaRepository) {
  const { hasService } = useLicensing();
  const { toast } = useToast();
  const { busy, run } = useAsyncAction();

  const [displayMode, setDisplayMode] = useState<AgendaDisplayMode>('board');
  const [studioOpen, setStudioOpen] = useState(false);
  const [appointmentType, setAppointmentType] = useState<AppointmentModalType>('valoracion');
  const [timePillFilter, setTimePillFilter] = useState<TimePillFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [resourceFilter, setResourceFilter] = useState('');

  const [nextCode, setNextCode] = useState(DEFAULT_NEXT_CODE);
  const [nextResourceCode, setNextResourceCode] = useState(DEFAULT_NEXT_RESOURCE_CODE);
  const [resources, setResources] = useState<ProfResource[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [customers, setCustomers] = useState<ExternalCustomerItem[]>([]);

  const [useManualClient, setUseManualClient] = useState(false);
  const [studioForm, setStudioForm] = useState<ScheduleAppointmentDraft>(createInitialStudioForm);

  const [resourceModalOpen, setResourceModalOpen] = useState(false);
  const [resourceForm, setResourceForm] = useState<CreateResourceDraft>({
    name: '',
    specialty: DEFAULT_RESOURCE_SPECIALTY,
    phone: '',
  });

  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);

  const clientesEnabled = hasService('ms-clientes');

  const updateStudioForm = useCallback((patch: Partial<ScheduleAppointmentDraft>) => {
    setStudioForm((prev) => ({ ...prev, ...patch }));
  }, []);

  const updateResourceForm = useCallback((patch: Partial<CreateResourceDraft>) => {
    setResourceForm((prev) => ({ ...prev, ...patch }));
  }, []);

  const reload = useCallback(async () => {
    const snapshot = await loadAgendaWorkspace(repository, clientesEnabled);
    if (snapshot.state) {
      const resList = snapshot.state.resources;
      setNextCode(snapshot.state.nextCode);
      setNextResourceCode(snapshot.state.nextResourceCode);
      setResources(resList);
      setAppointments(snapshot.state.appointments);
      setStudioForm((prev) => ({
        ...prev,
        resourceId:
          prev.resourceId && resList.some((r) => r.id === prev.resourceId)
            ? prev.resourceId
            : resList[0]?.id || '',
      }));
    }

    const cliList = snapshot.customers;
    setCustomers(cliList);
    if (clientesEnabled) {
      setStudioForm((prev) => ({
        ...prev,
        customerId:
          prev.customerId && cliList.some((c) => c.id === prev.customerId)
            ? prev.customerId
            : cliList[0]?.id || '',
      }));
    }
  }, [repository, clientesEnabled]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const showClientDirectory = clientesEnabled && customers.length > 0 && !useManualClient;
  const todayPrefix = getTodayDatePrefix();

  const counts = useMemo(() => computeAgendaCounts(appointments, todayPrefix), [appointments, todayPrefix]);
  const filteredAppointments = useMemo(
    () => filterAppointments(appointments, { timePillFilter, resourceFilter, searchQuery, todayPrefix }),
    [appointments, todayPrefix, timePillFilter, resourceFilter, searchQuery]
  );
  const todayLaneAppointments = useMemo(
    () => filteredAppointments.filter((a) => isAppointmentToday(a, todayPrefix)),
    [filteredAppointments, todayPrefix]
  );
  const upcomingLaneAppointments = useMemo(
    () => filteredAppointments.filter((a) => !isAppointmentToday(a, todayPrefix)),
    [filteredAppointments, todayPrefix]
  );
  const visibleResources = useMemo(
    () => (resourceFilter ? resources.filter((r) => r.id === resourceFilter) : resources),
    [resources, resourceFilter]
  );
  const resourceOccupancy = useMemo(
    () => computeResourceOccupancy(resources, appointments, todayPrefix),
    [resources, appointments, todayPrefix]
  );
  const selectedStudioResource = useMemo(
    () => resources.find((r) => r.id === studioForm.resourceId),
    [resources, studioForm.resourceId]
  );

  const openStudioForResource = (preselectedResourceId?: string) => {
    if (preselectedResourceId) {
      updateStudioForm({ resourceId: preselectedResourceId });
    }
    setStudioOpen(true);
  };

  const handleAppointmentTypeChange = (key: string) => {
    const next = key as AppointmentModalType;
    setAppointmentType(next);
    const preset = QUICK_SERVICES_BY_TYPE[next]?.[0];
    if (preset && !studioForm.serviceName.trim()) {
      updateStudioForm({ serviceName: preset.service, notes: preset.note });
    }
  };

  const handleCreateResource = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const outcome = await createResourceAction(repository, resourceForm);
      if (!outcome.ok) {
        toast(outcome.error);
        return;
      }
      toast('Profesional o recurso agregado a la agenda.');
      updateResourceForm({ name: '', phone: '' });
      setResourceModalOpen(false);
      await reload();
      if (outcome.data?.id) {
        updateStudioForm({ resourceId: outcome.data.id });
      }
    });
  };

  const handleSchedule = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const outcome = await scheduleAppointmentAction(
        repository,
        studioForm,
        customers,
        showClientDirectory
      );
      if (!outcome.ok) {
        toast(outcome.error);
        return;
      }
      toast('Cita programada correctamente.');
      updateStudioForm(
        showClientDirectory
          ? { serviceName: '', notes: '' }
          : {
              serviceName: '',
              notes: '',
              manualCustomerName: '',
              manualCustomerNit: '',
              manualCustomerPhone: '',
            }
      );
      setStudioOpen(false);
      await reload();
    });
  };

  const handleConfirmCancel = () => {
    if (!cancelTarget) return;
    const target = cancelTarget;
    void run(async () => {
      await cancelAppointmentAction(repository, target.id);
      toast(`Cita ${target.code} cancelada y horario liberado.`);
      setCancelTarget(null);
      await reload();
    });
  };

  const handleExportCsv = () => {
    const csv = buildAgendaCsvData(appointments);
    downloadCsvUtf8(csv.filename, csv.headers, csv.rows);
    toast('Agenda exportada en formato CSV.');
  };

  return {
    busy,
    displayMode, setDisplayMode,
    studioOpen, setStudioOpen,
    appointmentType, handleAppointmentTypeChange,
    timePillFilter, setTimePillFilter,
    searchQuery, setSearchQuery,
    resourceFilter, setResourceFilter,
    nextCode, nextResourceCode,
    resources, appointments, customers,
    clientesEnabled, showClientDirectory, todayPrefix,
    counts, filteredAppointments, todayLaneAppointments, upcomingLaneAppointments,
    visibleResources, resourceOccupancy, selectedStudioResource,
    useManualClient, setUseManualClient,
    studioForm, updateStudioForm,
    resourceModalOpen, setResourceModalOpen,
    resourceForm, updateResourceForm,
    cancelTarget, setCancelTarget,
    openStudioForResource,
    handleCreateResource, handleSchedule, handleConfirmCancel, handleExportCsv,
  };
}
