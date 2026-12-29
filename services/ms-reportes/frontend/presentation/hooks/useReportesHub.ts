import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  useAsyncAction,
  useLicensing,
  useNavigation,
  useToast,
} from '@platform/ui-sdk';
import {
  createExecutiveSnapshot,
  loadReportesOverview,
} from '../../application/actions';
import {
  EMPTY_DATASET,
  type AllModulesDataset,
  type ExecutiveSnapshot,
  type ReportSectionKey,
} from '../../domain/models';
import type { ReportesRepository } from '../../domain/ports';
import { computeFinancialSummary, getDefaultSnapshotNotes } from '../../domain/rules';
import {
  buildEnabledReportSections,
  extractHubCategories,
  filterHubSections,
  resolveCurrentReportModule,
} from '../../domain/sectionCatalog';

export function useReportesHub(repository: ReportesRepository) {
  const { activeModuleKey, setActiveModuleKey, navigateTo, incomingPayload, clearIncomingPayload } =
    useNavigation();
  const { hasService, hasModule, hasFeature } = useLicensing();
  const { toast } = useToast();
  const { busy, run } = useAsyncAction();

  const [selectedSection, setSelectedSection] = useState<ReportSectionKey | null>(null);
  const [hubCategoryPill, setHubCategoryPill] = useState<string>('ALL');
  const [hubSearch, setHubSearch] = useState('');

  const [dataset, setDataset] = useState<AllModulesDataset>(EMPTY_DATASET);
  const [nextSnapshotCode, setNextSnapshotCode] = useState('RPT-801');
  const [snapshots, setSnapshots] = useState<ExecutiveSnapshot[]>([]);
  const [snapshotModalOpen, setSnapshotModalOpen] = useState(false);
  const [snapshotTypeKey, setSnapshotTypeKey] = useState<string>('turno');
  const [snapshotNotes, setSnapshotNotes] = useState('Cierre ejecutivo consolidado del turno');

  const canExportCsv = hasFeature('centro_reportes', 'exportacion_ejecutiva_csv') || true;

  const hasFacturacion = hasService('ms-facturacion');
  const hasInventario = hasService('ms-inventario');
  const hasClientes = hasService('ms-clientes');
  const hasCaja = hasService('ms-caja');

  const currentModule = resolveCurrentReportModule(activeModuleKey, hasModule);

  const reload = useCallback(async () => {
    const overview = await loadReportesOverview(repository);
    if (overview.executive) {
      setNextSnapshotCode(overview.executive.nextSnapshotCode);
      setSnapshots(overview.executive.snapshots);
    }
    setDataset(overview.dataset);
  }, [repository]);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    if (currentModule === 'cortes_ejecutivos') {
      setSelectedSection(null);
    }
  }, [currentModule]);

  useEffect(() => {
    if (!incomingPayload) return;
    if (typeof incomingPayload.section === 'string') {
      setSelectedSection(incomingPayload.section as ReportSectionKey);
      setActiveModuleKey('centro_reportes');
    }
    clearIncomingPayload();
  }, [incomingPayload, clearIncomingPayload, setActiveModuleKey]);

  const financialSummary = useMemo(
    () => computeFinancialSummary(dataset, hasFacturacion),
    [dataset, hasFacturacion]
  );

  const enabledSections = useMemo(
    () => buildEnabledReportSections(dataset, financialSummary, hasService),
    [dataset, financialSummary, hasService]
  );

  useEffect(() => {
    if (selectedSection && !enabledSections.some((s) => s.key === selectedSection)) {
      setSelectedSection(null);
    }
  }, [selectedSection, enabledSections]);

  const filteredHubSections = useMemo(
    () => filterHubSections(enabledSections, hubCategoryPill, hubSearch),
    [enabledSections, hubCategoryPill, hubSearch]
  );

  const hubCategories = useMemo(
    () => extractHubCategories(enabledSections),
    [enabledSections]
  );

  const handleSelectSnapshotType = useCallback((key: string) => {
    setSnapshotTypeKey(key);
    setSnapshotNotes(getDefaultSnapshotNotes(key));
  }, []);

  const handleSaveSnapshot = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      void run(async () => {
        try {
          const snapshot = await createExecutiveSnapshot(
            repository,
            financialSummary,
            snapshotNotes
          );
          toast(`Corte gerencial ${snapshot.code} guardado en histórico`);
          setSnapshotModalOpen(false);
          await reload();
        } catch (err) {
          toast(
            err instanceof Error ? err.message : 'No fue posible guardar el corte ejecutivo'
          );
        }
      });
    },
    [repository, financialSummary, snapshotNotes, run, toast, reload]
  );

  return {
    busy,
    currentModule,
    canExportCsv,
    serviceFlags: {
      hasFacturacion,
      hasInventario,
      hasClientes,
      hasCaja,
    },
    dataset,
    financialSummary,
    enabledSections,
    filteredHubSections,
    hubCategories,
    selectedSection,
    setSelectedSection,
    hubCategoryPill,
    setHubCategoryPill,
    hubSearch,
    setHubSearch,
    nextSnapshotCode,
    snapshots,
    snapshotModalOpen,
    setSnapshotModalOpen,
    snapshotTypeKey,
    snapshotNotes,
    setSnapshotNotes,
    handleSelectSnapshotType,
    handleSaveSnapshot,
    reload,
    navigateTo,
  };
}
