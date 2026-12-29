import React from 'react';
import {
  formatCop,
  PkAutoCodeInput,
  PkFullscreenDialog,
  PkProgressBar,
  PkSelect,
  PkSimpleSelect,
  PkTypeCards,
} from '@platform/ui-sdk';
import {
  PAYMENT_METHOD_OPTIONS,
  QUICK_QTY_OPTIONS,
  ZONE_TYPE_CARDS,
  type CreateTicketDraft,
  type RemoteCustomer,
  type TicketingEvent,
} from '../../domain/models';
import { resolveCapacityTone } from '../../domain/rules';

export interface BoxOfficeStudioModalProps {
  readonly open: boolean;
  readonly busy: boolean;
  readonly nextCode: string;
  readonly events: TicketingEvent[];
  readonly customers: RemoteCustomer[];
  readonly hasClientes: boolean;
  readonly draft: CreateTicketDraft;
  readonly activeEvent: TicketingEvent | null;
  readonly qtyNumber: number;
  readonly previewTotal: number;
  readonly availableForSelected: number | null;
  readonly onClose: () => void;
  readonly onZoneChange: (nextZone: string) => void;
  readonly onSelectEvent: (evId: string) => void;
  readonly onSelectCustomer: (cliId: string) => void;
  readonly onOpenCreateEvent: () => void;
  readonly onPatchDraft: (patch: Partial<CreateTicketDraft>) => void;
  readonly onSubmit: (e: React.FormEvent) => void;
}

export const BoxOfficeStudioModal: React.FC<BoxOfficeStudioModalProps> = ({
  open,
  busy,
  nextCode,
  events,
  customers,
  hasClientes,
  draft,
  activeEvent,
  qtyNumber,
  previewTotal,
  availableForSelected,
  onClose,
  onZoneChange,
  onSelectEvent,
  onSelectCustomer,
  onOpenCreateEvent,
  onPatchDraft,
  onSubmit,
}) => {
  const projectedPct =
    activeEvent && activeEvent.capacity > 0
      ? Math.round(((activeEvent.soldCount + qtyNumber) / activeEvent.capacity) * 100)
      : 0;

  return (
    <PkFullscreenDialog
      open={open}
      title="Estudio de Taquilla Rápida y Emisión de Boletería"
      subtitle="Selecciona localidad, ajusta el número de entradas con validación de aforo en vivo y emite el tiquete."
      badge={{ label: nextCode, tone: 'amber' }}
      onClose={onClose}
      subheader={
        <PkTypeCards
          label="1. Localidad / Categoría de Acceso"
          options={ZONE_TYPE_CARDS}
          value={draft.zone}
          onChange={onZoneChange}
          disabled={busy}
        />
      }
      footerLeft={
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: 11, color: 'var(--pk-muted)', fontWeight: 700 }}>FUNCIÓN</div>
            <div style={{ fontWeight: 900, color: 'var(--pk-navy)' }}>
              {activeEvent ? `${activeEvent.name} (${draft.zone})` : 'Sin seleccionar'}
            </div>
          </div>
          {availableForSelected !== null && (
            <span className={`pk-badge ${availableForSelected > 0 ? 'pk-badge-blue' : 'pk-badge-rose'}`}>
              Aforo disponible: {availableForSelected} / {activeEvent?.capacity}
            </span>
          )}
          <div>
            <div style={{ fontSize: 11, color: 'var(--pk-muted)', fontWeight: 700 }}>TOTAL A RECAUDAR</div>
            <div style={{ fontSize: 20, fontWeight: 900, color: 'var(--pk-emerald)' }}>
              {formatCop(previewTotal)}
            </div>
          </div>
        </div>
      }
      footerActions={
        <>
          <button type="button" className="pk-btn pk-btn-outline" onClick={onClose} disabled={busy}>
            Cancelar
          </button>
          <button
            type="submit"
            form="taquilla-issue-studio-form"
            className="pk-btn pk-btn-primary"
            disabled={busy || (availableForSelected !== null && availableForSelected === 0)}
          >
            {busy ? 'Emitiendo...' : `🎟️ Emitir ${qtyNumber} Boleta(s) — ${formatCop(previewTotal)}`}
          </button>
        </>
      }
    >
      <form id="taquilla-issue-studio-form" onSubmit={onSubmit} className="pk-stack">
        <div className="pk-grid-2">
          <div className="pk-card">
            <div className="pk-card-head">
              <div className="pk-card-title">2. Selección de Función y Control de Aforo</div>
            </div>
            <div className="pk-card-body pk-stack">
              <div className="pk-form-grid cols-2">
                <PkAutoCodeInput label="Consecutivo Boleta" value={nextCode} />
                <PkSelect
                  label="Evento / Función *"
                  items={events}
                  value={draft.eventId}
                  onChange={onSelectEvent}
                  getValue={(ev) => ev.id}
                  getLabel={(ev) =>
                    `${ev.name} [${ev.zone}] (${
                      ev.capacity > 0 ? `${Math.max(0, ev.capacity - ev.soldCount)} disp.` : 'Libre'
                    })`
                  }
                  emptyLabel="-- Seleccionar función --"
                  onCreateNew={onOpenCreateEvent}
                  createLabel="+ Nueva Función"
                  searchable
                />
              </div>

              {activeEvent && activeEvent.capacity > 0 && (
                <PkProgressBar
                  label={`Proyección de aforo tras esta venta (${Math.min(
                    activeEvent.capacity,
                    activeEvent.soldCount + qtyNumber
                  )} / ${activeEvent.capacity})`}
                  valueLabel={`${Math.max(0, activeEvent.capacity - activeEvent.soldCount - qtyNumber)} restantes`}
                  pct={Math.min(100, projectedPct)}
                  tone={resolveCapacityTone(projectedPct)}
                />
              )}
            </div>
          </div>

          <div className="pk-card">
            <div className="pk-card-head">
              <div className="pk-card-title">3. Calculadora Visual de Sillas y Medio de Pago</div>
            </div>
            <div className="pk-card-body pk-stack">
              <div>
                <div className="pk-label" style={{ marginBottom: 8 }}>Selección rápida de entradas</div>
                <div className="pk-row-actions">
                  {QUICK_QTY_OPTIONS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={`pk-btn ${qtyNumber === n ? 'pk-btn-primary' : 'pk-btn-outline'} pk-btn-sm`}
                      onClick={() => onPatchDraft({ qty: String(n) })}
                    >
                      {n} {n === 1 ? 'Entrada' : 'Entradas'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pk-form-grid">
                <div className="pk-field">
                  <label>Cantidad Entradas *</label>
                  <input
                    required
                    type="number"
                    min="1"
                    step="1"
                    value={draft.qty}
                    onChange={(e) => onPatchDraft({ qty: e.target.value })}
                  />
                </div>

                <div className="pk-field">
                  <label>Precio Unitario ($) *</label>
                  <input
                    required
                    type="number"
                    min="0"
                    step="any"
                    value={draft.unitPrice}
                    onChange={(e) => onPatchDraft({ unitPrice: e.target.value })}
                  />
                </div>

                <PkSimpleSelect
                  label="Medio de Pago"
                  value={draft.paymentMethod}
                  onChange={(paymentMethod) => onPatchDraft({ paymentMethod })}
                  options={PAYMENT_METHOD_OPTIONS}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="pk-card">
          <div className="pk-card-head">
            <div className="pk-card-title">4. Datos del Asistente / Comprador</div>
          </div>
          <div className="pk-card-body">
            <div className="pk-form-grid">
              {hasClientes && customers.length > 0 && (
                <PkSelect
                  label="Cliente Registrado (Opcional)"
                  items={customers}
                  value={draft.customerId}
                  onChange={onSelectCustomer}
                  getValue={(c) => c.id}
                  getLabel={(c) => `${c.name} (${c.nit})`}
                  emptyLabel="Comprador Mostrador"
                  searchable
                />
              )}

              <div className="pk-field">
                <label>Nombre Comprador *</label>
                <input
                  required
                  value={draft.customerName}
                  onChange={(e) => onPatchDraft({ customerName: e.target.value })}
                  placeholder="Comprador Mostrador"
                />
              </div>

              <div className="pk-field">
                <label>NIT / Documento</label>
                <input
                  value={draft.customerNit}
                  onChange={(e) => onPatchDraft({ customerNit: e.target.value })}
                  placeholder="222222222222"
                />
              </div>
            </div>
          </div>
        </div>
      </form>
    </PkFullscreenDialog>
  );
};
