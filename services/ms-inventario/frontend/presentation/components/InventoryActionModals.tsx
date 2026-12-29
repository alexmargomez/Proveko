import React, { useEffect, useState } from 'react';
import { PkAutoCodeInput, PkModal, PkSelect } from '@platform/ui-sdk';
import {
  CreateWarehouseInput,
  Product,
  RestockProductInput,
  TransferProductInput,
  Warehouse,
} from '../../domain/models';

interface WarehouseModalProps {
  open: boolean;
  nextWarehouseCode: string;
  busy: boolean;
  onClose: () => void;
  onSubmit: (input: CreateWarehouseInput) => Promise<boolean>;
}

export const WarehouseModal: React.FC<WarehouseModalProps> = ({
  open,
  nextWarehouseCode,
  busy,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [manager, setManager] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void onSubmit({ name, location, manager }).then((ok) => {
      if (!ok) return;
      setName('');
      setLocation('');
      setManager('');
    });
  };

  return (
    <PkModal open={open} title="🏢 Crear Bodega de Almacenamiento" onClose={onClose}>
      <form onSubmit={handleSubmit} className="pk-form-grid cols-2">
        <PkAutoCodeInput label="Código Bodega" value={nextWarehouseCode} />
        <div className="pk-field">
          <label>Responsable</label>
          <input
            value={manager}
            onChange={(e) => setManager(e.target.value)}
            placeholder="Ej: Jefe de Almacén"
          />
        </div>
        <div className="pk-field pk-col-span-full">
          <label>Nombre de la Bodega *</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ej: Bodega Central"
          />
        </div>
        <div className="pk-field pk-col-span-full">
          <label>Ciudad / Dirección</label>
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Ej: Zona Industrial Montevideo"
          />
        </div>
        <div className="pk-form-actions">
          <button type="button" className="pk-btn pk-btn-outline" onClick={onClose} disabled={busy}>
            Cancelar
          </button>
          <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
            {busy ? 'Guardando...' : 'Guardar Bodega'}
          </button>
        </div>
      </form>
    </PkModal>
  );
};

interface RestockModalProps {
  target: Product | null;
  busy: boolean;
  onClose: () => void;
  onSubmit: (input: RestockProductInput) => Promise<boolean>;
}

export const RestockModal: React.FC<RestockModalProps> = ({ target, busy, onClose, onSubmit }) => {
  const [qty, setQty] = useState('10');
  const [cost, setCost] = useState('0');
  const [lot, setLot] = useState('');
  const [exp, setExp] = useState('');

  useEffect(() => {
    if (!target) return;
    setQty('10');
    setCost(String(target.costPrice));
    setLot(target.lotCode || '');
    setExp(target.expiryDate || '');
  }, [target]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void onSubmit({
      qty: Number(qty) || 0,
      unitCost: Number(cost) || 0,
      lotCode: lot,
      expiryDate: exp,
    });
  };

  return (
    <PkModal
      open={Boolean(target)}
      title={`📥 Entrada de Stock — ${target?.name || ''}`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="pk-form-grid cols-2">
        <div className="pk-field">
          <label>Cantidad a Ingresar *</label>
          <input
            type="number"
            min="0.01"
            step="any"
            required
            value={qty}
            onChange={(e) => setQty(e.target.value)}
          />
        </div>
        <div className="pk-field">
          <label>Costo Unitario de Entrada (COP)</label>
          <input
            type="number"
            min="0"
            step="any"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
          />
        </div>
        <div className="pk-field">
          <label>Lote</label>
          <input value={lot} onChange={(e) => setLot(e.target.value)} />
        </div>
        <div className="pk-field">
          <label>Fecha de Vencimiento</label>
          <input type="date" value={exp} onChange={(e) => setExp(e.target.value)} />
        </div>
        <div className="pk-form-actions">
          <button type="button" className="pk-btn pk-btn-outline" onClick={onClose} disabled={busy}>
            Cancelar
          </button>
          <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
            {busy ? 'Procesando...' : 'Confirmar Ingreso'}
          </button>
        </div>
      </form>
    </PkModal>
  );
};

interface TransferModalProps {
  target: Product | null;
  warehouses: readonly Warehouse[];
  busy: boolean;
  onClose: () => void;
  onSubmit: (input: TransferProductInput) => Promise<boolean>;
}

export const TransferModal: React.FC<TransferModalProps> = ({
  target,
  warehouses,
  busy,
  onClose,
  onSubmit,
}) => {
  const [targetWhId, setTargetWhId] = useState('');
  const [qty, setQty] = useState('1');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!target) return;
    const other = warehouses.find((w) => w.id !== target.warehouseId);
    setTargetWhId(other?.id || '');
    setQty('1');
    setNote('');
  }, [target, warehouses]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void onSubmit({
      targetWarehouseId: targetWhId,
      qty: Number(qty) || 0,
      note,
    }).then((ok) => {
      if (ok) setNote('');
    });
  };

  const destinationWarehouses = warehouses.filter((w) => w.id !== target?.warehouseId);

  return (
    <PkModal
      open={Boolean(target)}
      title={`⇄ Trasladar entre Bodegas — ${target?.name || ''}`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="pk-form-grid cols-2">
        <PkSelect
          label="Bodega Destino"
          items={destinationWarehouses}
          value={targetWhId}
          onChange={setTargetWhId}
          getValue={(w) => w.id}
          getLabel={(w) => `${w.code} — ${w.name}`}
          searchable
        />
        <div className="pk-field">
          <label>Cantidad a Trasladar *</label>
          <input
            type="number"
            min="0.01"
            step="any"
            required
            value={qty}
            onChange={(e) => setQty(e.target.value)}
          />
        </div>
        <div className="pk-field pk-col-span-full">
          <label>Nota de Remisión</label>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Motivo del traslado o documento soporte"
          />
        </div>
        <div className="pk-form-actions">
          <button type="button" className="pk-btn pk-btn-outline" onClick={onClose} disabled={busy}>
            Cancelar
          </button>
          <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
            {busy ? 'Procesando...' : 'Ejecutar Traslado'}
          </button>
        </div>
      </form>
    </PkModal>
  );
};
