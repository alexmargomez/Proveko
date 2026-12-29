import React, { useEffect, useState } from 'react';
import {
  PkAutoCodeInput,
  PkFullscreenDialog,
  PkSelect,
  PkTypeCards,
} from '@platform/ui-sdk';
import { Product, REQUEST_ORIGIN_OPTIONS, RequestStudioOrigin } from '../../domain/models';

interface RequestStudioDialogProps {
  open: boolean;
  nextRequestCode: string;
  products: Product[];
  defaultProductId: string;
  busy: boolean;
  onClose: () => void;
  onSubmit: (params: {
    area: string;
    productId: string;
    qty: number;
    notes: string;
  }) => Promise<boolean>;
}

export const RequestStudioDialog: React.FC<RequestStudioDialogProps> = ({
  open,
  nextRequestCode,
  products,
  defaultProductId,
  busy,
  onClose,
  onSubmit,
}) => {
  const [origin, setOrigin] = useState<RequestStudioOrigin>('OPERACIONES');
  const [area, setArea] = useState('Operaciones');
  const [productId, setProductId] = useState(defaultProductId);
  const [qty, setQty] = useState('1');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!productId && defaultProductId) {
      setProductId(defaultProductId);
    }
  }, [defaultProductId, productId]);

  const handleOriginChange = (nextKey: string) => {
    const key = nextKey as RequestStudioOrigin;
    setOrigin(key);
    if (key === 'OPERACIONES') setArea('Operaciones');
    else if (key === 'MANTENIMIENTO') setArea('Taller y Mantenimiento');
    else setArea('Administración y Sedes');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void onSubmit({
      area,
      productId,
      qty: Number(qty) || 1,
      notes,
    }).then((ok) => {
      if (!ok) return;
      setQty('1');
      setNotes('');
    });
  };

  return (
    <PkFullscreenDialog
      open={open}
      title="Estudio de Requisición Interna de Insumos"
      subtitle="Genera órdenes de alistamiento y entrega interna para áreas operativas con descuento controlado."
      badge={{ label: nextRequestCode, tone: 'amber' }}
      onClose={onClose}
      subheader={
        <PkTypeCards
          label="Centro Solicitante de Materiales"
          options={REQUEST_ORIGIN_OPTIONS}
          value={origin}
          onChange={handleOriginChange}
        />
      }
      footerLeft={
        <span style={{ fontSize: 13, fontWeight: 700, color: '#334155' }}>
          Requisición {nextRequestCode} · Destino: {area}
        </span>
      }
      footerActions={
        <>
          <button
            type="button"
            className="pk-btn pk-btn-outline"
            onClick={onClose}
            disabled={busy}
          >
            Cancelar
          </button>
          <button
            type="submit"
            form="pk-fs-request-form"
            className="pk-btn pk-btn-primary"
            disabled={busy}
          >
            {busy ? 'Guardando...' : '💾 Emitir Requisición Interna'}
          </button>
        </>
      }
    >
      <form id="pk-fs-request-form" onSubmit={handleSubmit} className="pk-stack">
        <div className="pk-card" style={{ overflow: 'visible' }}>
          <div className="pk-card-head">
            <div className="pk-card-title">📝 Detalle del Material Solicitado a Almacén</div>
          </div>
          <div className="pk-card-body">
            <div className="pk-form-grid cols-2">
              <PkAutoCodeInput label="Consecutivo" value={nextRequestCode} />
              <div className="pk-field">
                <label>Área o Frente Solicitante *</label>
                <input required value={area} onChange={(e) => setArea(e.target.value)} />
              </div>
              <PkSelect
                label="Insumo o Referencia Requerida *"
                items={products}
                value={productId}
                onChange={setProductId}
                getValue={(p) => p.id}
                getLabel={(p) => `${p.code} — ${p.name} (Disp: ${p.stock})`}
                searchable
              />
              <div className="pk-field">
                <label>Cantidad Requerida *</label>
                <input
                  type="number"
                  min="1"
                  step="any"
                  required
                  value={qty}
                  onChange={(e) => setQty(e.target.value)}
                />
              </div>
              <div className="pk-field pk-col-span-full">
                <label>Observaciones / Orden de Trabajo Destino</label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Justificación operativa o centro de costo destino"
                />
              </div>
            </div>
          </div>
        </div>
      </form>
    </PkFullscreenDialog>
  );
};
