import React from 'react';
import { formatCop } from '@platform/ui-sdk';
import type {
  RemoteContract,
  RemoteCustomer,
  RemoteReceivable,
} from '../../domain/models';
import { getCustomerDebt } from '../../domain/rules';

export interface ClientesReportTablesProps {
  subTab: 'clientes' | 'cxc' | 'convenios';
  customers: RemoteCustomer[];
  pendingInvoices: RemoteReceivable[];
  contracts: RemoteContract[];
}

export const ClientesReportTables: React.FC<ClientesReportTablesProps> = ({
  subTab,
  customers,
  pendingInvoices,
  contracts,
}) => {
  if (subTab === 'clientes') {
    return (
      <table className="pk-table">
        <thead>
          <tr>
            <th>Código</th>
            <th>Cliente / Razón Social</th>
            <th>Contacto</th>
            <th>Cupo Crédito</th>
            <th>Deuda Actual CxC</th>
            <th>Estado</th>
          </tr>
        </thead>
        <tbody>
          {customers.map((c) => {
            const debt = getCustomerDebt(c);
            return (
              <tr key={c.id}>
                <td style={{ fontWeight: 800 }}>{c.code || c.id.toUpperCase()}</td>
                <td>
                  <div style={{ fontWeight: 700 }}>{c.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>NIT: {c.nit}</div>
                </td>
                <td>{c.phone || c.email || '—'}</td>
                <td>{formatCop(c.creditLimit || 0)}</td>
                <td
                  style={{
                    fontWeight: 800,
                    color: debt > 0 ? 'var(--pk-amber)' : 'var(--pk-navy)',
                  }}
                >
                  {formatCop(debt)}
                </td>
                <td>
                  <span className={`pk-badge ${debt > 0 ? 'pk-badge-amber' : 'pk-badge-emerald'}`}>
                    {debt > 0 ? 'Con Saldo CxC' : 'Al Día'}
                  </span>
                </td>
              </tr>
            );
          })}
          {customers.length === 0 && (
            <tr>
              <td colSpan={6} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                No se encontraron clientes para el filtro aplicado.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    );
  }

  if (subTab === 'cxc') {
    return (
      <table className="pk-table">
        <thead>
          <tr>
            <th>Factura</th>
            <th>Fecha Emisión</th>
            <th>Cliente / NIT</th>
            <th>Total Original</th>
            <th>Saldo Pendiente</th>
          </tr>
        </thead>
        <tbody>
          {pendingInvoices.map((r) => (
            <tr key={r.invoiceId}>
              <td style={{ fontWeight: 800 }}>{r.invoiceNumber || r.invoiceId}</td>
              <td>{r.issueDate}</td>
              <td>
                <div style={{ fontWeight: 700 }}>{r.customerName}</div>
                <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>{r.customerNit}</div>
              </td>
              <td>{formatCop(r.invoiceTotal)}</td>
              <td style={{ fontWeight: 800, color: 'var(--pk-amber)' }}>
                {formatCop(r.pendingBalance)}
              </td>
            </tr>
          ))}
          {pendingInvoices.length === 0 && (
            <tr>
              <td colSpan={5} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                Sin facturas pendientes por cobrar actualmente.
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
          <th>Código</th>
          <th>Convenio / Entidad</th>
          <th>Techo Presupuestal</th>
          <th>Ejecutado</th>
          <th>Disponible</th>
        </tr>
      </thead>
      <tbody>
        {contracts.map((ct) => (
          <tr key={ct.id}>
            <td style={{ fontWeight: 800 }}>{ct.code}</td>
            <td>
              <div style={{ fontWeight: 700 }}>{ct.name}</div>
              <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>NIT {ct.entityNit}</div>
            </td>
            <td>{formatCop(ct.budgetCeiling)}</td>
            <td>{formatCop(ct.consumedAmount)}</td>
            <td style={{ fontWeight: 800, color: 'var(--pk-emerald)' }}>
              {formatCop(ct.availableBalance)}
            </td>
          </tr>
        ))}
        {contracts.length === 0 && (
          <tr>
            <td colSpan={5} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
              No hay convenios corporativos registrados.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
};
