import React from 'react';
import { useAsyncAction, useLicensing, useNavigation } from '@platform/ui-sdk';
import { VALID_MODULES } from '../../domain/models';
import type { TallerRepository } from '../../domain/ports';
import { OrderStudioDialog } from '../components/OrderStudioDialog';
import { QuickVehicleModal } from '../components/QuickVehicleModal';
import { useOrderForm } from '../hooks/useOrderForm';
import { useTallerData } from '../hooks/useTallerData';
import { useVehicleForm } from '../hooks/useVehicleForm';
import { useWorkerForm } from '../hooks/useWorkerForm';
import { CommissionsTabPage } from './CommissionsTabPage';
import { OrdersTabPage } from './OrdersTabPage';
import { VehiclesTabPage } from './VehiclesTabPage';

interface TallerPageProps {
  repository: TallerRepository;
}

export const TallerPage: React.FC<TallerPageProps> = ({ repository }) => {
  const { activeModuleKey } = useNavigation();
  const { hasModule } = useLicensing();
  const { busy, run } = useAsyncAction();

  const {
    state,
    customers,
    processSubStage,
    reload,
    handleAdvanceStage,
    handleMoveDiagToRepair,
    handleSendOrderToPos,
  } = useTallerData(repository, run);

  const orderForm = useOrderForm({
    repository,
    vehicles: state.vehicles,
    workers: state.workers,
    customers,
    run,
    reload,
  });

  const vehicleForm = useVehicleForm({
    repository,
    customers,
    run,
    reload,
    onVehicleCreated: orderForm.selectCreatedVehicle,
  });

  const workerForm = useWorkerForm({
    repository,
    run,
    reload,
  });

  const currentTab =
    (VALID_MODULES as readonly string[]).includes(activeModuleKey) && hasModule(activeModuleKey)
      ? activeModuleKey
      : VALID_MODULES.find((m) => hasModule(m)) || 'tablero_ordenes';

  return (
    <div className="pk-stack">
      {currentTab === 'tablero_ordenes' && (
        <OrdersTabPage
          orders={state.orders}
          vehicles={state.vehicles}
          processSubStage={processSubStage}
          busy={busy}
          onOpenOrderStudio={() => orderForm.openOrderStudioForVehicle()}
          onOpenNewVehicleModal={() => vehicleForm.setShowNewVehicleModal(true)}
          onAdvanceStage={handleAdvanceStage}
          onMoveDiagToRepair={handleMoveDiagToRepair}
          onSendOrderToPos={handleSendOrderToPos}
        />
      )}

      {currentTab === 'hoja_vida_vehiculos' && (
        <VehiclesTabPage
          vehicles={state.vehicles}
          orders={state.orders}
          customers={customers}
          nextVehicleCode={state.nextVehicleCode}
          canCreateOrder={hasModule('tablero_ordenes')}
          busy={busy}
          vehicleStudioOpen={vehicleForm.vehicleStudioOpen}
          vehPlate={vehicleForm.vehPlate}
          vehBrand={vehicleForm.vehBrand}
          vehType={vehicleForm.vehType}
          vehCustomerName={vehicleForm.vehCustomerName}
          vehCustomerId={vehicleForm.vehCustomerId}
          vehKm={vehicleForm.vehKm}
          vehSoat={vehicleForm.vehSoat}
          vehicleToDelete={vehicleForm.vehicleToDelete}
          onOpenVehicleStudio={() => vehicleForm.setVehicleStudioOpen(true)}
          onCloseVehicleStudio={() => vehicleForm.setVehicleStudioOpen(false)}
          onSubmitVehicleStudio={vehicleForm.submitCreateVehicle('studio')}
          onPlateChange={vehicleForm.setVehPlate}
          onBrandChange={vehicleForm.setVehBrand}
          onTypeChange={vehicleForm.setVehType}
          onCustomerNameChange={vehicleForm.setVehCustomerName}
          onCustomerIdChange={vehicleForm.setVehCustomerId}
          onKmChange={vehicleForm.setVehKm}
          onSoatChange={vehicleForm.setVehSoat}
          onCreateOrderForVehicle={orderForm.openOrderStudioForVehicle}
          onRequestDeleteVehicle={vehicleForm.setVehicleToDelete}
          onCancelDeleteVehicle={() => vehicleForm.setVehicleToDelete(null)}
          onConfirmDeleteVehicle={vehicleForm.confirmDeleteVehicle}
        />
      )}

      {currentTab === 'comisiones_tecnicos' && (
        <CommissionsTabPage
          workers={state.workers}
          orders={state.orders}
          settlements={state.settlements}
          nextWorkerCode={state.nextWorkerCode}
          busy={busy}
          workerStudioOpen={workerForm.workerStudioOpen}
          wkName={workerForm.wkName}
          wkDoc={workerForm.wkDoc}
          wkSpecialty={workerForm.wkSpecialty}
          wkCommission={workerForm.wkCommission}
          wkPhone={workerForm.wkPhone}
          workerToSettle={workerForm.workerToSettle}
          onOpenWorkerStudio={() => workerForm.setWorkerStudioOpen(true)}
          onCloseWorkerStudio={() => workerForm.setWorkerStudioOpen(false)}
          onSubmitWorker={workerForm.handleCreateWorker}
          onNameChange={workerForm.setWkName}
          onDocChange={workerForm.setWkDoc}
          onSpecialtyChange={workerForm.setWkSpecialty}
          onCommissionChange={workerForm.setWkCommission}
          onPhoneChange={workerForm.setWkPhone}
          onRequestSettle={workerForm.setWorkerToSettle}
          onCancelSettle={() => workerForm.setWorkerToSettle(null)}
          onConfirmSettle={workerForm.confirmSettleWorker}
        />
      )}

      <OrderStudioDialog
        open={orderForm.orderStudioOpen}
        busy={busy}
        nextOrderCode={state.nextOrderCode}
        vehicles={state.vehicles}
        workers={state.workers}
        orderIntakeType={orderForm.orderIntakeType}
        vehicleId={orderForm.vehicleId}
        workerId={orderForm.workerId}
        ownerNameOverride={orderForm.ownerNameOverride}
        currentKm={orderForm.currentKm}
        serviceDesc={orderForm.serviceDesc}
        totalEstimated={orderForm.totalEstimated}
        correctiveSystem={orderForm.correctiveSystem}
        laborEstimate={orderForm.laborEstimate}
        partsEstimate={orderForm.partsEstimate}
        diagnosticScope={orderForm.diagnosticScope}
        reportedSymptom={orderForm.reportedSymptom}
        onClose={() => orderForm.setOrderStudioOpen(false)}
        onSubmit={orderForm.handleCreateOrder}
        onIntakeTypeChange={orderForm.handleIntakeTypeChange}
        onVehicleChange={orderForm.handleVehicleChange}
        onWorkerChange={orderForm.setWorkerId}
        onOwnerNameChange={orderForm.setOwnerNameOverride}
        onCurrentKmChange={orderForm.setCurrentKm}
        onServiceDescChange={orderForm.setServiceDesc}
        onTotalEstimatedChange={orderForm.setTotalEstimated}
        onCorrectiveSystemChange={orderForm.setCorrectiveSystem}
        onSyncCorrectiveTotals={orderForm.syncCorrectiveTotals}
        onDiagnosticScopeChange={orderForm.setDiagnosticScope}
        onReportedSymptomChange={orderForm.setReportedSymptom}
        onOpenNewVehicleModal={() => vehicleForm.setShowNewVehicleModal(true)}
      />

      <QuickVehicleModal
        open={vehicleForm.showNewVehicleModal}
        busy={busy}
        nextVehicleCode={state.nextVehicleCode}
        customers={customers}
        vehPlate={vehicleForm.vehPlate}
        vehBrand={vehicleForm.vehBrand}
        vehType={vehicleForm.vehType}
        vehCustomerName={vehicleForm.vehCustomerName}
        vehCustomerId={vehicleForm.vehCustomerId}
        vehKm={vehicleForm.vehKm}
        vehSoat={vehicleForm.vehSoat}
        onClose={() => vehicleForm.setShowNewVehicleModal(false)}
        onSubmit={vehicleForm.submitCreateVehicle('modal')}
        onPlateChange={vehicleForm.setVehPlate}
        onBrandChange={vehicleForm.setVehBrand}
        onTypeChange={vehicleForm.setVehType}
        onCustomerNameChange={vehicleForm.setVehCustomerName}
        onCustomerIdChange={vehicleForm.setVehCustomerId}
        onKmChange={vehicleForm.setVehKm}
        onSoatChange={vehicleForm.setVehSoat}
      />
    </div>
  );
};
