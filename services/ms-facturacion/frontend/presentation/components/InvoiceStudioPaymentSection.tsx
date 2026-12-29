import React from 'react';
import { FeatureGate, PkSimpleSelect, formatCop } from '@platform/ui-sdk';
import type { InvoiceTotalsPreview } from '../../domain/models';
import type { StudioFormSnapshot } from '../../domain/rules';

export interface InvoiceStudioPaymentSectionProps {
  form: StudioFormSnapshot;
  patchForm: (patch: Partial<StudioFormSnapshot>) => void;
  effectiveCreditMode: boolean;
  totals: InvoiceTotalsPreview;
}

export const InvoiceStudioPaymentSection: React.FC<InvoiceStudioPaymentSectionProps> = ({
  form,
  patchForm,
  effectiveCreditMode,
  totals,
}) => (
  <div className="pk-grid-2" style={{ alignItems: 'stretch' }}>
    <div className="pk-card">
      <div className="pk-card-head">
        <div className="pk-card-title">💳 3. Medio de Recaudo y Observaciones</div>
      </div>
      <div className="pk-card-body">
        <div className="pk-form-grid cols-2">
          <PkSimpleSelect
            label="Medio de Recaudo Principal"
            value={form.paymentMethod}
            onChange={(val) => patchForm({ paymentMethod: val })}
            searchable={false}
            options={[
              { value: 'Efectivo', label: 'Efectivo en Caja' },
              { value: 'Transferencia / Nequi', label: 'Transferencia / Nequi / PSE' },
              { value: 'Tarjeta Débito / Crédito', label: 'Tarjeta Débito / Crédito' },
            ]}
          />

          <FeatureGate feature="descuento_linea">
            <div className="pk-field">
              <label>Descuento Comercial (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={form.discountPct}
                onChange={(e) => patchForm({ discountPct: e.target.value })}
              />
            </div>
          </FeatureGate>

          {form.invoiceType !== 'CORPORATIVA_CXC' && (
            <FeatureGate feature="pagos_mixtos_cxc">
              <div className="pk-field pk-col-span-full">
                <label>
                  <span>Habilitar Pago Parcial / Cartera CxC</span>
                  <input
                    type="checkbox"
                    checked={form.isCreditMode}
                    onChange={(e) =>
                      patchForm({
                        isCreditMode: e.target.checked,
                        ...(e.target.checked && !form.amountPaidInput
                          ? { amountPaidInput: '0' }
                          : {}),
                      })
                    }
                    style={{ width: 16, height: 16, minHeight: 16 }}
                  />
                </label>
                {form.isCreditMode && (
                  <input
                    type="number"
                    min={0}
                    max={totals.grandTotal}
                    value={form.amountPaidInput}
                    onChange={(e) => patchForm({ amountPaidInput: e.target.value })}
                    placeholder="Valor abonado hoy ($)"
                  />
                )}
              </div>
            </FeatureGate>
          )}

          <div className="pk-field pk-col-span-full">
            <label>Notas / Observaciones Comerciales</label>
            <input
              value={form.notes}
              onChange={(e) => patchForm({ notes: e.target.value })}
              placeholder="Condiciones de garantía, entrega o referencia interna..."
            />
          </div>
        </div>
      </div>
    </div>

    <div className="pk-card">
      <div className="pk-card-head">
        <div className="pk-card-title">📊 4. Liquidación Tributaria y Total</div>
      </div>
      <div
        className="pk-card-body"
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 14,
        }}
      >
        <div className="pk-stack" style={{ gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
            <span style={{ color: 'var(--pk-muted)' }}>Subtotal Bruto:</span>
            <strong>{formatCop(totals.rawSubtotal)}</strong>
          </div>
          {totals.discountAmount > 0 && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 14,
                color: 'var(--pk-rose)',
              }}
            >
              <span>Descuento Comercial ({totals.effectivePct}%):</span>
              <strong>-{formatCop(totals.discountAmount)}</strong>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
            <span style={{ color: 'var(--pk-muted)' }}>IVA / Impuestos Liquidados:</span>
            <strong>{formatCop(totals.taxAmount)}</strong>
          </div>
          {effectiveCreditMode && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 13.5,
                color: 'var(--pk-amber)',
                paddingTop: 6,
                borderTop: '1px dashed var(--pk-border)',
              }}
            >
              <span>Saldo Pendiente Cartera CxC:</span>
              <strong>{formatCop(totals.pendingBalance)}</strong>
            </div>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '16px 18px',
            background: '#f8fafc',
            borderRadius: 12,
            border: '1px solid var(--pk-border-strong)',
            fontSize: 20,
            fontWeight: 900,
            color: 'var(--pk-primary)',
          }}
        >
          <span>TOTAL FACTURA:</span>
          <span>{formatCop(totals.grandTotal)}</span>
        </div>
      </div>
    </div>
  </div>
);
