import React, { useState } from 'react';
import { PkModal, PkSimpleSelect, useToast } from '@platform/ui-sdk';
import type { QuickVehicleInput } from '../../domain/models';

export interface QuickVehicleModalProps {
  open: boolean;
  busy: boolean;
  onClose: () => void;
  onSubmit: (input: QuickVehicleInput) => Promise<boolean>;
}

export const QuickVehicleModal: React.FC<QuickVehicleModalProps> = ({
  open,
  busy,
  onClose,
  onSubmit,
}) => {
  const { toast } = useToast();
  const [plate, setPlate] = useState('');
  const [brand, setBrand] = useState('');
  const [vehicleType, setVehicleType] = useState('Camioneta');
  const [km, setKm] = useState('45000');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!plate.trim() || !brand.trim()) {
      toast('La placa y la línea/marca del vehículo son obligatorias');
      return;
    }
    const ok = await onSubmit({
      plate: plate.trim().toUpperCase(),
      brand: brand.trim(),
      vehicleType,
      customerId: '',
      customerName: 'Cliente Taller',
      currentKm: Math.max(0, Math.round(Number(km || 0))),
    });
    if (ok) {
      setPlate('');
      setBrand('');
    }
  };

  return (
    <PkModal
      open={open}
      title="🚗 Registro Rápido de Placa / Vehículo"
      onClose={onClose}
      maxWidth={640}
    >
      <form onSubmit={(e) => void handleSubmit(e)}>
        <div className="pk-form-grid cols-2">
          <div className="pk-field">
            <label>Placa *</label>
            <input
              value={plate}
              onChange={(e) => setPlate(e.target.value.toUpperCase())}
              placeholder="Ej: KLP842"
              required
            />
          </div>
          <PkSimpleSelect
            label="Tipo de Vehículo"
            value={vehicleType}
            onChange={setVehicleType}
            options={[
              { value: 'Automóvil', label: 'Automóvil' },
              { value: 'Camioneta', label: 'Camioneta / SUV' },
              { value: 'Motocicleta', label: 'Motocicleta' },
              { value: 'Utilitario / Carga', label: 'Utilitario / Carga' },
            ]}
          />
          <div className="pk-field pk-col-span-full">
            <label>Marca / Línea / Modelo *</label>
            <input
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="Ej: Toyota Hilux 2.8 4x4 2024"
              required
            />
          </div>
          <div className="pk-field">
            <label>Kilometraje Actual</label>
            <input
              type="number"
              min={0}
              value={km}
              onChange={(e) => setKm(e.target.value)}
            />
          </div>
          <div className="pk-form-actions">
            <button
              type="button"
              className="pk-btn pk-btn-outline"
              onClick={onClose}
              disabled={busy}
            >
              Cancelar
            </button>
            <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
              {busy ? 'Guardando...' : 'Guardar Placa'}
            </button>
          </div>
        </div>
      </form>
    </PkModal>
  );
};
