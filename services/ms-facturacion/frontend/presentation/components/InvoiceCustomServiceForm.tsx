import React, { useState } from 'react';
import { PkSimpleSelect, useToast } from '@platform/ui-sdk';
import type { InvoiceItemRecord } from '../../domain/models';

export interface InvoiceCustomServiceFormProps {
  onClose: () => void;
  onAddService: (item: Omit<InvoiceItemRecord, 'workerId'>) => void;
}

export const InvoiceCustomServiceForm: React.FC<InvoiceCustomServiceFormProps> = ({
  onClose,
  onAddService,
}) => {
  const { toast } = useToast();
  const [srvCode, setSrvCode] = useState('SRV-MO');
  const [srvName, setSrvName] = useState('');
  const [srvQty, setSrvQty] = useState('1');
  const [srvPrice, setSrvPrice] = useState('85000');
  const [srvTaxPct, setSrvTaxPct] = useState('19');

  const appendServiceItem = (closeAfter: boolean) => {
    const desc = srvName.trim();
    const codeClean = srvCode.trim().toUpperCase() || 'SRV-MO';
    const qtyVal = Math.max(1, Math.round(Number(srvQty || 1)));
    const priceVal = Number(srvPrice || 0);
    const taxVal = Math.max(0, Math.min(100, Number(srvTaxPct || 0)));
    if (!desc || !Number.isFinite(priceVal) || priceVal <= 0) {
      toast('Ingresa la descripción del servicio y un valor unitario mayor a cero');
      return;
    }
    onAddService({
      productId: '',
      code: codeClean,
      description: desc,
      itemType: 'SERVICIO',
      quantity: qtyVal,
      unitPrice: priceVal,
      taxPct: taxVal,
      subtotal: Math.round(qtyVal * priceVal),
    });
    setSrvName('');
    setSrvQty('1');
    if (closeAfter) onClose();
    else toast(`Concepto "${desc}" agregado a la factura`);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        appendServiceItem(true);
      }}
      className="pk-stack"
    >
      <div className="pk-form-grid cols-2">
        <div className="pk-field pk-col-span-full">
          <label>Descripción del Servicio o Concepto</label>
          <input
            autoFocus
            value={srvName}
            onChange={(e) => setSrvName(e.target.value)}
            placeholder="Ej: Mano de obra especializada, asesoría técnica o servicio operativo"
          />
        </div>
        <div className="pk-field">
          <label>Código / Referencia</label>
          <input value={srvCode} onChange={(e) => setSrvCode(e.target.value)} placeholder="SRV-MO" />
        </div>
        <div className="pk-field">
          <label>Cantidad</label>
          <input type="number" min={1} value={srvQty} onChange={(e) => setSrvQty(e.target.value)} />
        </div>
        <div className="pk-field">
          <label>Valor Unitario ($)</label>
          <input type="number" min={1} value={srvPrice} onChange={(e) => setSrvPrice(e.target.value)} />
        </div>
        <PkSimpleSelect
          label="Tarifa IVA / Impuesto (%)"
          value={srvTaxPct}
          onChange={setSrvTaxPct}
          searchable={false}
          options={[
            { value: '0', label: '0% — Excluido / Exento' },
            { value: '5', label: '5% — Tarifa Reducida' },
            { value: '8', label: '8% — Impoconsumo' },
            { value: '19', label: '19% — Tarifa General IVA' },
          ]}
        />
      </div>

      <div className="pk-form-actions">
        <button type="button" className="pk-btn pk-btn-outline" onClick={onClose}>
          Cancelar
        </button>
        <button type="button" className="pk-btn pk-btn-outline" onClick={() => appendServiceItem(false)}>
          + Agregar y crear otro
        </button>
        <button type="submit" className="pk-btn pk-btn-primary">
          ✅ Agregar a la Factura
        </button>
      </div>
    </form>
  );
};
