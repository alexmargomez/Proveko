import React, { useMemo, type FormEvent } from 'react';
import {
  ModuleGate,
  PkConfirmModal,
  PkKpiRow,
  PkLiveHeader,
  PkProgressBar,
  PkTicketCard,
  formatCop,
} from '@platform/ui-sdk';
import type { SettlementRecord, WorkOrder, Worker } from '../../domain/models';
import { computeMaxWorkerGross } from '../../domain/rules';
import { SettlementsTable } from '../components/SettlementsTable';
import { WorkerStudioDialog } from '../components/WorkerStudioDialog';

interface CommissionsTabPageProps {
  workers: readonly Worker[];
  orders: readonly WorkOrder[];
  settlements: readonly SettlementRecord[];
  nextWorkerCode: string;
  busy: boolean;
  workerStudioOpen: boolean;
  wkName: string;
  wkDoc: string;
  wkSpecialty: string;
  wkCommission: string;
  wkPhone: string;
  workerToSettle: Worker | null;
  onOpenWorkerStudio: () => void;
  onCloseWorkerStudio: () => void;
  onSubmitWorker: (e: FormEvent) => void;
  onNameChange: (val: string) => void;
  onDocChange: (val: string) => void;
  onSpecialtyChange: (val: string) => void;
  onCommissionChange: (val: string) => void;
  onPhoneChange: (val: string) => void;
  onRequestSettle: (worker: Worker) => void;
  onCancelSettle: () => void;
  onConfirmSettle: () => void;
}

export const CommissionsTabPage: React.FC<CommissionsTabPageProps> = ({
  workers,
  orders,
  settlements,
  nextWorkerCode,
  busy,
  workerStudioOpen,
  wkName,
  wkDoc,
  wkSpecialty,
  wkCommission,
  wkPhone,
  workerToSettle,
  onOpenWorkerStudio,
  onCloseWorkerStudio,
  onSubmitWorker,
  onNameChange,
  onDocChange,
  onSpecialtyChange,
  onCommissionChange,
  onPhoneChange,
  onRequestSettle,
  onCancelSettle,
  onConfirmSettle,
}) => {
  const activeOrders = useMemo(() => orders.filter((o) => o.status !== 'Entregado'), [orders]);
  const pendingCommissionsGross = useMemo(
    () => workers.reduce((acc, w) => acc + (w.totalDayGross || 0), 0),
    [workers]
  );
  const maxWorkerGross = useMemo(() => computeMaxWorkerGross(workers), [workers]);

  return (
    <ModuleGate module="comisiones_tecnicos">
      <div className="pk-stack">
        <PkKpiRow
          items={[
            { label: 'Especialistas Activos', value: String(workers.length), color: 'var(--pk-primary)' },
            {
              label: 'Mano de Obra por Liquidar',
              value: formatCop(pendingCommissionsGross),
              color: 'var(--pk-amber)',
            },
            { label: 'Liquidaciones Emitidas', value: String(settlements.length), color: 'var(--pk-emerald)' },
          ]}
        />

        <PkLiveHeader
          title="Especialistas y Liquidación de Comisiones"
          liveLabel="Nómina técnica"
          subtitle="Monitorea el rendimiento de mano de obra facturada por cada especialista y liquida turnos con comprobante."
          primaryActionLabel="+ Vincular Técnico"
          onPrimaryAction={onOpenWorkerStudio}
        />

        <div className="pk-cards-showcase">
          {workers.map((wk) => {
            const estPayout = (wk.totalDayGross * wk.commissionPct) / 100;
            const assignedOrdersCount = activeOrders.filter((o) => o.workerId === wk.id).length;
            const meterPct = Math.min(100, Math.round(((wk.totalDayGross || 0) / maxWorkerGross) * 100));

            return (
              <PkTicketCard
                key={wk.id}
                code={wk.code}
                timeAgo={`${assignedOrdersCount} orden(es) en bahía`}
                channelBadge={{ label: `${wk.commissionPct}% Comisión`, tone: 'purple' }}
                title={wk.name}
                subtitle={wk.specialty}
                metaLine={wk.phone ? `📞 ${wk.phone}${wk.docNumber ? ` · CC ${wk.docNumber}` : ''}` : undefined}
                items={[
                  { name: 'Base mano de obra turno', amount: formatCop(wk.totalDayGross) },
                  { name: 'Participación taller', amount: formatCop(Math.max(0, wk.totalDayGross - estPayout)) },
                ]}
                extraBody={
                  <PkProgressBar
                    label="Productividad acumulada en turno"
                    valueLabel={formatCop(wk.totalDayGross)}
                    pct={meterPct}
                    tone={wk.totalDayGross > 0 ? 'emerald' : 'blue'}
                  />
                }
                totalLabel="NETO A LIQUIDAR TÉCNICO"
                totalValue={formatCop(estPayout)}
                primaryAction={{
                  label: '💸 Liquidar Comisión del Turno',
                  tone: 'emerald',
                  disabled: busy || wk.totalDayGross <= 0,
                  onClick: () => onRequestSettle(wk),
                }}
              />
            );
          })}
        </div>

        <SettlementsTable settlements={settlements} />

        <WorkerStudioDialog
          open={workerStudioOpen}
          busy={busy}
          nextWorkerCode={nextWorkerCode}
          wkName={wkName}
          wkDoc={wkDoc}
          wkSpecialty={wkSpecialty}
          wkCommission={wkCommission}
          wkPhone={wkPhone}
          onClose={onCloseWorkerStudio}
          onSubmit={onSubmitWorker}
          onNameChange={onNameChange}
          onDocChange={onDocChange}
          onSpecialtyChange={onSpecialtyChange}
          onCommissionChange={onCommissionChange}
          onPhoneChange={onPhoneChange}
        />

        <PkConfirmModal
          open={Boolean(workerToSettle)}
          title="Confirmar Liquidación de Comisión"
          message={
            workerToSettle
              ? `¿Confirmas liquidar la mano de obra acumulada de ${workerToSettle.name} por ${formatCop(
                  (workerToSettle.totalDayGross * workerToSettle.commissionPct) / 100
                )} y reiniciar su acumulado del turno?`
              : ''
          }
          confirmLabel="Emitir Liquidación"
          busy={busy}
          onConfirm={onConfirmSettle}
          onCancel={onCancelSettle}
        />
      </div>
    </ModuleGate>
  );
};
