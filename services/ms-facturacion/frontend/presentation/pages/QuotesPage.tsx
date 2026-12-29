import React, { useState } from 'react';
import {
  ModuleGate,
  PkKpiRow,
  PkLiveHeader,
  PkPrintButton,
  formatCop,
} from '@platform/ui-sdk';
import type {
  CreateQuoteInput,
  CustomerOption,
  ProductOption,
  QuoteRecord,
} from '../../domain/models';
import { buildQuotePrintPayload } from '../../domain/rules';
import { QuoteStudioDialog } from '../components/QuoteStudioDialog';

export interface QuotesPageProps {
  quotes: QuoteRecord[];
  nextQuoteNumber: string;
  customers: CustomerOption[];
  products: ProductOption[];
  hasClientes: boolean;
  lastCreatedCustomerId: string;
  busy: boolean;
  onOpenNewCustomerModal: () => void;
  onSaveQuote: (input: CreateQuoteInput) => Promise<boolean>;
  onConvertQuoteToInvoice: (q: QuoteRecord) => void;
}

export const QuotesPage: React.FC<QuotesPageProps> = ({
  quotes,
  nextQuoteNumber,
  customers,
  products,
  hasClientes,
  lastCreatedCustomerId,
  busy,
  onOpenNewCustomerModal,
  onSaveQuote,
  onConvertQuoteToInvoice,
}) => {
  const [quoteStudioOpen, setQuoteStudioOpen] = useState(false);
  const [quoteSearch, setQuoteSearch] = useState('');

  const totalQuotedCop = quotes.reduce((acc, q) => acc + q.total, 0);
  const filteredQuotes = quoteSearch.trim()
    ? quotes.filter((q) => {
        const term = quoteSearch.trim().toLowerCase();
        return (
          q.id.toLowerCase().includes(term) ||
          q.customerName.toLowerCase().includes(term) ||
          (q.customerNit || '').toLowerCase().includes(term)
        );
      })
    : quotes;

  return (
    <ModuleGate module="cotizaciones">
      <div className="pk-stack">
        <PkKpiRow
          items={[
            {
              label: 'Cotizaciones Emitidas',
              value: String(quotes.length),
              color: 'var(--pk-primary)',
            },
            {
              label: 'Valor Comercial Cotizado',
              value: formatCop(totalQuotedCop),
              color: 'var(--pk-emerald)',
            },
            { label: 'Próximo Consecutivo', value: nextQuoteNumber },
          ]}
        />

        <PkLiveHeader
          title="Cotizaciones Comerciales"
          liveLabel="En vivo"
          subtitle="Propuestas formales con vigencia controlada listas para convertirse en factura en un clic."
          primaryActionLabel="+ Nueva Cotización"
          onPrimaryAction={() => setQuoteStudioOpen(true)}
          extraActions={
            <input
              className="pk-input"
              style={{ minWidth: 'min(100%, 220px)', minHeight: 38 }}
              placeholder="🔎 Buscar cotización o cliente..."
              value={quoteSearch}
              onChange={(e) => setQuoteSearch(e.target.value)}
            />
          }
        />

        <div className="pk-card">
          <div className="pk-card-head">
            <div className="pk-card-title">
              📋 Listado de Cotizaciones Comerciales ({filteredQuotes.length})
            </div>
            <span className="pk-badge pk-badge-blue">
              Próxima Cotización: {nextQuoteNumber}
            </span>
          </div>
          <div className="pk-card-body">
            <div className="pk-table-wrap">
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>N° Cotización</th>
                    <th>Fecha</th>
                    <th>Cliente / NIT</th>
                    <th>Vigencia</th>
                    <th>Total</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredQuotes.map((q) => (
                    <tr key={q.id}>
                      <td>
                        <strong>{q.id}</strong>
                      </td>
                      <td>{q.createdAt}</td>
                      <td>
                        <strong>{q.customerName}</strong>
                        {q.customerNit && (
                          <div style={{ fontSize: 11.5, color: 'var(--pk-muted)' }}>
                            {q.customerNit}
                          </div>
                        )}
                      </td>
                      <td>{q.validUntil}</td>
                      <td>
                        <strong>{formatCop(q.total)}</strong>
                      </td>
                      <td>
                        <div className="pk-row-actions">
                          <button
                            type="button"
                            className="pk-btn pk-btn-emerald pk-btn-sm"
                            onClick={() => onConvertQuoteToInvoice(q)}
                          >
                            🛒 Pasar a Factura
                          </button>
                          <PkPrintButton
                            label="🖨️ Imprimir"
                            payload={buildQuotePrintPayload(q)}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredQuotes.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 28 }}
                      >
                        Aún no hay cotizaciones registradas para los filtros actuales.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <QuoteStudioDialog
          open={quoteStudioOpen}
          busy={busy}
          nextQuoteNumber={nextQuoteNumber}
          customers={customers}
          products={products}
          hasClientes={hasClientes}
          lastCreatedCustomerId={lastCreatedCustomerId}
          onClose={() => setQuoteStudioOpen(false)}
          onOpenNewCustomerModal={onOpenNewCustomerModal}
          onSaveQuote={onSaveQuote}
        />
      </div>
    </ModuleGate>
  );
};
