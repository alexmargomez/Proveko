import React, { useMemo, useState, type FormEvent } from 'react';
import {
  ModuleGate,
  PkConfirmModal,
  PkKpiRow,
  PkLiveHeader,
  downloadCsvUtf8,
} from '@platform/ui-sdk';
import { buildVehiclesCsvExport } from '../../domain/documents';
import type { CustomerOption, DisplayMode, Vehicle, WorkOrder } from '../../domain/models';
import { countAlertVehicles, filterVehicles } from '../../domain/rules';
import { VehiclesBoardView } from '../components/VehiclesBoardView';
import { VehiclesTableView } from '../components/VehiclesTableView';
import { VehicleStudioDialog } from '../components/VehicleStudioDialog';

interface VehiclesTabPageProps {
  vehicles: readonly Vehicle[];
  orders: readonly WorkOrder[];
  customers: readonly CustomerOption[];
  nextVehicleCode: string;
  canCreateOrder: boolean;
  busy: boolean;
  vehicleStudioOpen: boolean;
  vehPlate: string;
  vehBrand: string;
  vehType: string;
  vehCustomerName: string;
  vehCustomerId: string;
  vehKm: string;
  vehSoat: string;
  vehicleToDelete: Vehicle | null;
  onOpenVehicleStudio: () => void;
  onCloseVehicleStudio: () => void;
  onSubmitVehicleStudio: (e: FormEvent) => void;
  onPlateChange: (val: string) => void;
  onBrandChange: (val: string) => void;
  onTypeChange: (val: string) => void;
  onCustomerNameChange: (val: string) => void;
  onCustomerIdChange: (val: string) => void;
  onKmChange: (val: string) => void;
  onSoatChange: (val: string) => void;
  onCreateOrderForVehicle: (vehicle: Vehicle) => void;
  onRequestDeleteVehicle: (vehicle: Vehicle) => void;
  onCancelDeleteVehicle: () => void;
  onConfirmDeleteVehicle: () => void;
}

export const VehiclesTabPage: React.FC<VehiclesTabPageProps> = ({
  vehicles,
  orders,
  customers,
  nextVehicleCode,
  canCreateOrder,
  busy,
  vehicleStudioOpen,
  vehPlate,
  vehBrand,
  vehType,
  vehCustomerName,
  vehCustomerId,
  vehKm,
  vehSoat,
  vehicleToDelete,
  onOpenVehicleStudio,
  onCloseVehicleStudio,
  onSubmitVehicleStudio,
  onPlateChange,
  onBrandChange,
  onTypeChange,
  onCustomerNameChange,
  onCustomerIdChange,
  onKmChange,
  onSoatChange,
  onCreateOrderForVehicle,
  onRequestDeleteVehicle,
  onCancelDeleteVehicle,
  onConfirmDeleteVehicle,
}) => {
  const [displayMode, setDisplayMode] = useState<DisplayMode>('board');
  const [alertPill, setAlertPill] = useState('ALL');
  const [search, setSearch] = useState('');

  const alertCount = useMemo(() => countAlertVehicles(vehicles), [vehicles]);
  const filteredVehicles = useMemo(
    () => filterVehicles(vehicles, alertPill, search),
    [vehicles, alertPill, search]
  );

  const handleExportVehiclesCsv = () => {
    const csv = buildVehiclesCsvExport(vehicles);
    downloadCsvUtf8(csv.filename, csv.headers, csv.rows);
  };

  return (
    <ModuleGate module="hoja_vida_vehiculos">
      <div className="pk-stack">
        <PkKpiRow
          items={[
            { label: 'Vehículos Registrados', value: String(vehicles.length), color: 'var(--pk-primary)' },
            { label: 'Alertas SOAT / Aceite', value: String(alertCount), color: 'var(--pk-amber)' },
            { label: 'Flota al Día', value: String(Math.max(0, vehicles.length - alertCount)), color: 'var(--pk-emerald)' },
            { label: 'Próximo Código', value: nextVehicleCode },
          ]}
        />

        <PkLiveHeader
          title="Hoja de Vida y Flota Vehicular"
          liveLabel="Control técnico"
          subtitle="Supervisa vigencias de SOAT, alertas tempranas de lubricación por kilometraje e historial de órdenes por placa."
          displayMode={displayMode}
          onDisplayModeChange={setDisplayMode}
          boardLabel="🎛️ Tarjetas de Flota"
          tableLabel="📋 Vista Tabla"
          primaryActionLabel="+ Registrar Vehículo"
          onPrimaryAction={onOpenVehicleStudio}
          pills={[
            { key: 'ALL', label: 'Toda la Flota', count: vehicles.length },
            { key: 'ALERT', label: 'Alertas SOAT / Aceite', count: alertCount },
            { key: 'OK', label: 'Documentación y Aceite al Día', count: Math.max(0, vehicles.length - alertCount) },
          ]}
          activePill={alertPill}
          onPillChange={setAlertPill}
          extraActions={
            <button type="button" className="pk-btn pk-btn-outline" onClick={handleExportVehiclesCsv}>
              📥 Exportar Flota CSV
            </button>
          }
        />

        <div className="pk-card" style={{ padding: '12px 18px' }}>
          <input
            className="pk-input pk-datatable-search"
            style={{ width: '100%' }}
            placeholder="🔎 Buscar en hoja de vida por placa, marca, clase de vehículo o propietario..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {displayMode === 'board' ? (
          <VehiclesBoardView
            vehicles={filteredVehicles}
            orders={orders}
            canCreateOrder={canCreateOrder}
            busy={busy}
            onCreateOrderForVehicle={onCreateOrderForVehicle}
            onRequestDeleteVehicle={onRequestDeleteVehicle}
          />
        ) : (
          <VehiclesTableView
            vehicles={filteredVehicles}
            orders={orders}
            busy={busy}
            onRequestDeleteVehicle={onRequestDeleteVehicle}
          />
        )}

        <VehicleStudioDialog
          open={vehicleStudioOpen}
          busy={busy}
          nextVehicleCode={nextVehicleCode}
          customers={customers}
          vehPlate={vehPlate}
          vehBrand={vehBrand}
          vehType={vehType}
          vehCustomerName={vehCustomerName}
          vehCustomerId={vehCustomerId}
          vehKm={vehKm}
          vehSoat={vehSoat}
          onClose={onCloseVehicleStudio}
          onSubmit={onSubmitVehicleStudio}
          onPlateChange={onPlateChange}
          onBrandChange={onBrandChange}
          onTypeChange={onTypeChange}
          onCustomerNameChange={onCustomerNameChange}
          onCustomerIdChange={onCustomerIdChange}
          onKmChange={onKmChange}
          onSoatChange={onSoatChange}
        />

        <PkConfirmModal
          open={Boolean(vehicleToDelete)}
          title="Eliminar Vehículo del Directorio"
          message={
            vehicleToDelete
              ? `¿Confirmas eliminar el vehículo de placa ${vehicleToDelete.plate} (${vehicleToDelete.brand})? Solo se permite si no tiene órdenes activas.`
              : ''
          }
          confirmLabel="Eliminar Placa"
          busy={busy}
          onConfirm={onConfirmDeleteVehicle}
          onCancel={onCancelDeleteVehicle}
        />
      </div>
    </ModuleGate>
  );
};
