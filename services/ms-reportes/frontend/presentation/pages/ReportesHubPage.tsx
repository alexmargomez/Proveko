import React from 'react';
import { ModuleGate } from '@platform/ui-sdk';
import type { ReportSectionKey } from '../../domain/models';
import type { ReportesRepository } from '../../domain/ports';
import { ExecutiveBalanceSection } from '../components/ExecutiveBalanceSection';
import { ReportHubGrid } from '../components/ReportHubGrid';
import { ReportSectionChrome } from '../components/ReportSectionChrome';
import { SnapshotModal } from '../components/SnapshotModal';
import type { CommonSectionProps } from '../components/sectionProps';
import { useReportesHub } from '../hooks/useReportesHub';
import { ContabilidadReportSection } from './AccountingReportPage';
import { AgendaReportSection } from './AgendaReportPage';
import { CajaReportSection } from './CashReportPage';
import { ClientesReportSection } from './CustomersReportPage';
import { InventarioReportSection } from './InventoryReportPage';
import { VentasReportSection } from './OperationalSalesReportPage';
import { NominaReportSection } from './PayrollReportPage';
import { ComprasReportSection } from './PurchasesReportPage';
import { ComandasReportSection } from './RestaurantOrdersReportPage';
import { BasculaReportSection } from './ScaleReportPage';
import { HoteleriaReportSection } from './SpecializedHospitalityReportPage';
import { TaquillaReportSection } from './TicketingReportPage';
import { TallerReportSection } from './WorkshopReportPage';

const SECTION_VIEW_MAP: Record<ReportSectionKey, React.FC<CommonSectionProps>> = {
  ventas: VentasReportSection,
  inventario: InventarioReportSection,
  clientes: ClientesReportSection,
  caja: CajaReportSection,
  compras: ComprasReportSection,
  comandas: ComandasReportSection,
  hoteleria: HoteleriaReportSection,
  taller: TallerReportSection,
  bascula: BasculaReportSection,
  agenda: AgendaReportSection,
  taquilla: TaquillaReportSection,
  nomina: NominaReportSection,
  contabilidad: ContabilidadReportSection,
};

export const ReportesHubPage: React.FC<{ repository: ReportesRepository }> = ({ repository }) => {
  const hub = useReportesHub(repository);

  const activeMeta = hub.selectedSection
    ? hub.enabledSections.find((s) => s.key === hub.selectedSection) || null
    : null;
  const ActiveSectionView = activeMeta ? SECTION_VIEW_MAP[activeMeta.key] : null;

  return (
    <ModuleGate module={hub.currentModule}>
      {hub.currentModule === 'cortes_ejecutivos' ? (
        <ExecutiveBalanceSection
          financialSummary={hub.financialSummary}
          snapshots={hub.snapshots}
          nextSnapshotCode={hub.nextSnapshotCode}
          canExportCsv={hub.canExportCsv}
          serviceFlags={hub.serviceFlags}
          onRefresh={() => void hub.reload()}
          onOpenSnapshotModal={() => hub.setSnapshotModalOpen(true)}
        />
      ) : activeMeta && ActiveSectionView ? (
        <ReportSectionChrome
          activeMeta={activeMeta}
          enabledSections={hub.enabledSections}
          onBack={() => hub.setSelectedSection(null)}
          onSelectSection={hub.setSelectedSection}
        >
          <ActiveSectionView
            data={hub.dataset}
            canExportCsv={hub.canExportCsv}
            onRefresh={() => void hub.reload()}
            onOpenModule={() => hub.navigateTo(activeMeta.serviceKey)}
          />
        </ReportSectionChrome>
      ) : (
        <ReportHubGrid
          enabledSections={hub.enabledSections}
          filteredSections={hub.filteredHubSections}
          categories={hub.hubCategories}
          categoryPill={hub.hubCategoryPill}
          search={hub.hubSearch}
          onCategoryPillChange={hub.setHubCategoryPill}
          onSearchChange={hub.setHubSearch}
          onRefresh={() => void hub.reload()}
          onSelectSection={hub.setSelectedSection}
        />
      )}

      <SnapshotModal
        open={hub.snapshotModalOpen}
        busy={hub.busy}
        nextSnapshotCode={hub.nextSnapshotCode}
        netOperatingProfit={hub.financialSummary.netOperatingProfit}
        snapshotTypeKey={hub.snapshotTypeKey}
        snapshotNotes={hub.snapshotNotes}
        onSelectType={hub.handleSelectSnapshotType}
        onChangeNotes={hub.setSnapshotNotes}
        onSubmit={hub.handleSaveSnapshot}
        onClose={() => hub.setSnapshotModalOpen(false)}
      />
    </ModuleGate>
  );
};
