import React from 'react';
import { formatCop } from '@platform/ui-sdk';
import type {
  RemoteAdjustmentNote,
  RemoteInvoice,
  RemoteQuote,
} from '../../domain/models';
import { formatDateTimeLabel } from '../../domain/rules';

export interface VentasReportTablesProps {
  subTab: 'facturas' | 'notas' | 'cotizaciones';
  invoices: RemoteInvoice[];
  notes: RemoteAdjustmentNote[];
  quotes: RemoteQuote[];
}

export const VentasReportTables: React.FC<VentasReportTablesProps> = ({
  subTab,
  invoices,
  notes,
  quotes,
}) => {
  if (subTab === 'facturas') {
    return (
      <table className="pk-table">
        <thead>
          <tr>
            <th>Documento</th>
            <th>Fecha</th>
            <th>Cliente / NIT</th>
            <th>Medio de Pago</th>
            <th>Total</th>
            <th>Recaudado</th>
            <th>Saldo CxC</th>
            <th>Estado</th>
          </tr>
        </thead>
        <tbody>
          {invoices.map((iv) => (
            <tr key={iv.id}>
              <td style={{ fontWeight: 800 }}>{iv.code || iv.id}</td>
              <td>{formatDateTimeLabel(iv.issueDate || iv.date || iv.createdAt)}</td>
              <td>
                <div style={{ fontWeight: 700 }}>{iv.customerName}</div>
                <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>
                  {iv.customerNit || '—'}
                </div>
              </td>
              <td>{iv.paymentMethod || 'Contado'}</td>
              <td style={{ fontWeight: 800 }}>{formatCop(iv.total)}</td>
              <td style={{ color: 'var(--pk-emerald)', fontWeight: 700 }}>
                {formatCop(iv.amountPaid)}
              </td>
              <td
                style={{
                  color: iv.pendingBalance > 0 ? 'var(--pk-amber)' : 'var(--pk-muted)',
                  fontWeight: iv.pendingBalance > 0 ? 700 : 400,
                }}
              >
                {formatCop(iv.pendingBalance)}
              </td>
              <td>
                <span
                  className={`pk-badge ${
                    iv.docStatus === 'BORRADOR'
                      ? 'pk-badge-slate'
                      : iv.pendingBalance > 0
                      ? 'pk-badge-amber'
                      : 'pk-badge-emerald'
                  }`}
                >
                  {iv.cufe ? 'Aceptada DIAN' : iv.status || iv.docStatus || 'Confirmada'}
                </span>
              </td>
            </tr>
          ))}
          {invoices.length === 0 && (
            <tr>
              <td colSpan={8} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                No se encontraron facturas para los criterios seleccionados.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    );
  }

  if (subTab === 'notas') {
    return (
      <table className="pk-table">
        <thead>
          <tr>
            <th>Nota</th>
            <th>Tipo</th>
            <th>Factura Origen</th>
            <th>Fecha</th>
            <th>Cliente</th>
            <th>Causal</th>
            <th>Total</th>
          </tr>
        </thead>
        <tbody>
          {notes.map((n) => (
            <tr key={n.id}>
              <td style={{ fontWeight: 800 }}>{n.id}</td>
              <td>
                <span
                  className={`pk-badge ${
                    n.noteKind === 'DEBIT' ? 'pk-badge-blue' : 'pk-badge-amber'
                  }`}
                >
                  {n.noteKind === 'DEBIT' ? 'Nota Débito' : 'Nota Crédito'}
                </span>
              </td>
              <td>{n.invoiceId}</td>
              <td>{n.issueDate}</td>
              <td>{n.customerName}</td>
              <td>{n.reasonDescription || 'Ajuste comercial'}</td>
              <td style={{ fontWeight: 800 }}>{formatCop(n.total)}</td>
            </tr>
          ))}
          {notes.length === 0 && (
            <tr>
              <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                No hay notas crédito o débito en el rango seleccionado.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    );
  }

  return (
    <table className="pk-table">
      <thead>
        <tr>
          <th>Cotización</th>
          <th>Fecha</th>
          <th>Cliente / NIT</th>
          <th>Vigencia</th>
          <th>Estado</th>
          <th>Total Cotizado</th>
        </tr>
      </thead>
      <tbody>
        {quotes.map((qt) => (
          <tr key={qt.id}>
            <td style={{ fontWeight: 800 }}>{qt.id}</td>
            <td>{qt.createdAt}</td>
            <td>
              <div style={{ fontWeight: 700 }}>{qt.customerName}</div>
              <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>
                {qt.customerNit || '—'}
              </div>
            </td>
            <td>{qt.validUntil || '—'}</td>
            <td>
              <span className="pk-badge pk-badge-blue">{qt.status || 'Activa'}</span>
            </td>
            <td style={{ fontWeight: 800 }}>{formatCop(qt.total)}</td>
          </tr>
        ))}
        {quotes.length === 0 && (
          <tr>
            <td colSpan={6} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
              No hay cotizaciones registradas para los filtros seleccionados.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
};
