import React from 'react';
import type { BasculaActions } from '../../application/actions';
import { DirectoryModals } from '../components/DirectoryModals';
import { FleetStudioDialog } from '../components/FleetStudioDialog';
import { FlotaTab } from '../components/FlotaTab';
import { PesajeTab } from '../components/PesajeTab';
import { RutasTab } from '../components/RutasTab';
import { WeighStudioDialog } from '../components/WeighStudioDialog';
import { useBasculaData } from '../hooks/useBasculaData';
import { useBasculaDirectoryForms } from '../hooks/useBasculaDirectoryForms';

export interface BasculaWorkspaceProps {
  readonly actions: BasculaActions;
}

export const BasculaWorkspace: React.FC<BasculaWorkspaceProps> = ({ actions }) => {
  const data = useBasculaData(actions);

  const forms = useBasculaDirectoryForms({
    actions,
    run: data.run,
    toast: data.toast,
    reload: data.reload,
    onVehicleCreated: (id, refTare) => {
      data.setVehicleId(id);
      data.setTareKg(String(refTare));
    },
    onDriverCreated: data.setDriverId,
    onCarrierCreated: data.setCarrierId,
    onRouteCreated: data.setCargoId,
  });

  return (
    <div className="pk-stack">
      {data.currentTab === 'pesaje_camionero' && (
        <PesajeTab
          tickets={data.tickets}
          vehicles={data.vehicles}
          drivers={data.drivers}
          carriers={data.carriers}
          routes={data.routes}
          vehicleMap={data.vehicleMap}
          nextTicketCode={data.nextTicketCode}
          activeLedTicket={data.activeLedTicket}
          dualSignatureEnabled={data.dualSignatureEnabled}
          ledGross={data.ledGross}
          ledTare={data.ledTare}
          ledNet={data.ledNet}
          totalNetDispatchedKg={data.totalNetDispatchedKg}
          totalTons={data.totalTons}
          onSelectMonitoredTicket={data.setMonitoredTicketId}
          onOpenWeighStudio={() => data.setWeighStudioOpen(true)}
          onOpenVehicleModal={() => forms.setShowVehicleModal(true)}
          onOpenDriverModal={() => forms.setShowDriverModal(true)}
          onExportCsv={data.handleExportTicketsCsv}
        />
      )}

      {data.currentTab === 'flota_conductores' && (
        <FlotaTab
          vehicles={data.vehicles}
          drivers={data.drivers}
          carriers={data.carriers}
          tickets={data.tickets}
          nextVehicleCode={data.nextVehicleCode}
          onOpenFleetStudio={(entity) => {
            forms.setFleetStudioEntity(entity);
            forms.setFleetStudioOpen(true);
          }}
        />
      )}

      {data.currentTab === 'rutas_manifiestos' && (
        <RutasTab
          routes={data.routes}
          tickets={data.tickets}
          totalNetDispatchedKg={data.totalNetDispatchedKg}
          onOpenRouteStudio={() => forms.setRouteStudioOpen(true)}
          onExportCsv={data.handleExportRoutesCsv}
        />
      )}

      <WeighStudioDialog
        open={data.weighStudioOpen}
        busy={data.busy}
        nextTicketCode={data.nextTicketCode}
        studioAxleType={data.studioAxleType}
        onSelectStudioAxle={(axleKey) => data.handleSelectStudioAxle(axleKey, forms.setVehAxle)}
        vehicles={data.vehicles}
        drivers={data.drivers}
        carriers={data.carriers}
        routes={data.routes}
        vehicleId={data.vehicleId}
        onSelectVehicle={data.handleSelectVehicle}
        driverId={data.driverId}
        onDriverChange={data.setDriverId}
        carrierId={data.carrierId}
        onCarrierChange={data.setCarrierId}
        cargoId={data.cargoId}
        onCargoChange={data.setCargoId}
        humidityPct={data.humidityPct}
        onHumidityChange={data.setHumidityPct}
        grossKg={data.grossKg}
        onGrossChange={data.setGrossKg}
        tareKg={data.tareKg}
        onTareChange={data.setTareKg}
        grossNumeric={data.grossNumeric}
        tareNumeric={data.tareNumeric}
        liveNetKg={data.liveNetKg}
        liveNetTons={data.liveNetTons}
        maxLegalGrossKg={data.maxLegalGrossKg}
        grossCapacityPct={data.grossCapacityPct}
        onOpenVehicleModal={() => forms.setShowVehicleModal(true)}
        onOpenDriverModal={() => forms.setShowDriverModal(true)}
        onOpenCarrierModal={() => forms.setShowCarrierModal(true)}
        onOpenRouteModal={() => forms.setShowRouteModal(true)}
        onClose={() => data.setWeighStudioOpen(false)}
        onSubmit={data.handleEmitScaleTicket}
      />

      <FleetStudioDialog
        open={forms.fleetStudioOpen}
        entity={forms.fleetStudioEntity}
        onEntityChange={forms.setFleetStudioEntity}
        onClose={() => forms.setFleetStudioOpen(false)}
        busy={data.busy}
        nextVehicleCode={data.nextVehicleCode}
        vehPlate={forms.vehPlate}
        onVehPlateChange={forms.setVehPlate}
        vehBrand={forms.vehBrand}
        onVehBrandChange={forms.setVehBrand}
        vehAxle={forms.vehAxle}
        onVehAxleChange={forms.setVehAxle}
        vehTare={forms.vehTare}
        onVehTareChange={forms.setVehTare}
        onSubmitVehicle={forms.submitCreateVehicle('studio')}
        nextDriverCode={data.nextDriverCode}
        drvName={forms.drvName}
        onDrvNameChange={forms.setDrvName}
        drvDoc={forms.drvDoc}
        onDrvDocChange={forms.setDrvDoc}
        drvCat={forms.drvCat}
        onDrvCatChange={forms.setDrvCat}
        drvPhone={forms.drvPhone}
        onDrvPhoneChange={forms.setDrvPhone}
        onSubmitDriver={forms.submitCreateDriver('studio')}
        nextCarrierCode={data.nextCarrierCode}
        carName={forms.carName}
        onCarNameChange={forms.setCarName}
        carNit={forms.carNit}
        onCarNitChange={forms.setCarNit}
        carCity={forms.carCity}
        onCarCityChange={forms.setCarCity}
        carPhone={forms.carPhone}
        onCarPhoneChange={forms.setCarPhone}
        onSubmitCarrier={forms.submitCreateCarrier('studio')}
      />

      <DirectoryModals
        busy={data.busy}
        routeStudioOpen={forms.routeStudioOpen}
        onCloseRouteStudio={() => forms.setRouteStudioOpen(false)}
        showVehicleModal={forms.showVehicleModal}
        onCloseVehicleModal={() => forms.setShowVehicleModal(false)}
        showDriverModal={forms.showDriverModal}
        onCloseDriverModal={() => forms.setShowDriverModal(false)}
        showCarrierModal={forms.showCarrierModal}
        onCloseCarrierModal={() => forms.setShowCarrierModal(false)}
        showRouteModal={forms.showRouteModal}
        onCloseRouteModal={() => forms.setShowRouteModal(false)}
        nextVehicleCode={data.nextVehicleCode}
        vehPlate={forms.vehPlate}
        onVehPlateChange={forms.setVehPlate}
        vehBrand={forms.vehBrand}
        onVehBrandChange={forms.setVehBrand}
        vehAxle={forms.vehAxle}
        onVehAxleChange={forms.setVehAxle}
        vehTare={forms.vehTare}
        onVehTareChange={forms.setVehTare}
        onSubmitVehicleModal={forms.submitCreateVehicle('modal')}
        nextDriverCode={data.nextDriverCode}
        drvName={forms.drvName}
        onDrvNameChange={forms.setDrvName}
        drvDoc={forms.drvDoc}
        onDrvDocChange={forms.setDrvDoc}
        drvCat={forms.drvCat}
        onDrvCatChange={forms.setDrvCat}
        drvPhone={forms.drvPhone}
        onDrvPhoneChange={forms.setDrvPhone}
        onSubmitDriverModal={forms.submitCreateDriver('modal')}
        nextCarrierCode={data.nextCarrierCode}
        carName={forms.carName}
        onCarNameChange={forms.setCarName}
        carNit={forms.carNit}
        onCarNitChange={forms.setCarNit}
        carCity={forms.carCity}
        onCarCityChange={forms.setCarCity}
        carPhone={forms.carPhone}
        onCarPhoneChange={forms.setCarPhone}
        onSubmitCarrierModal={forms.submitCreateCarrier('modal')}
        nextRouteCode={data.nextRouteCode}
        routeDesc={forms.routeDesc}
        onRouteDescChange={forms.setRouteDesc}
        origin={forms.origin}
        onOriginChange={forms.setOrigin}
        destination={forms.destination}
        onDestinationChange={forms.setDestination}
        onSubmitRouteStudio={forms.submitCreateRoute('studio')}
        onSubmitRouteModal={forms.submitCreateRoute('modal')}
      />
    </div>
  );
};
