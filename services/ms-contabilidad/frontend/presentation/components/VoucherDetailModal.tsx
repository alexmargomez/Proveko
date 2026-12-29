import React from 'react';
import { PkModal, PkPrintButton, formatCop } from '@platform/ui-sdk';
import type { AccountingVoucher } from '../../domain/models';
import { effectiveVoucherLines } from '../../domain/rules';
import { buildVoucherPrintPayload } from '../utils/printPayloads';

interface VoucherDetailModalProps {
  voucher: AccountingVoucher | null;
  onClose: () => void;
}

export const VoucherDetailModal: React.FC<VoucherDetailModalProps> = ({ voucher, onClose }) => (
  <PkModal
    open={Boolean(voucher)}
    maxWidth={780}
    title={
      voucher
        ? `Comprobante Contable ${voucher.code} (${voucher.voucherType || 'CD'})`
        : 'Detalle de Asiento'
    }
    onClose={onClose}
  >
    {voucher && (
      <div className="pk-stack">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
            gap: 10,
            padding: 12,
            borderRadius: 10,
            background: '#f8fafc',
            border: '1px solid var(--pk-border)',
            fontSize: 12.5,
          }}
        >
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--pk-muted)' }}>FECHA / PERIODO</div>
            <div style={{ fontWeight: 700 }}>{voucher.createdAt}</div>
            <div style={{ color: 'var(--pk-muted)' }}>Periodo: {voucher.periodYm}</div>
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--pk-muted)' }}>TERCERO TITULAR</div>
            <div style={{ fontWeight: 700 }}>{voucher.thirdPartyName}</div>
            <div style={{ color: 'var(--pk-muted)' }}>NIT: {voucher.thirdPartyNit}</div>
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--pk-muted)' }}>CENTRO DE COSTO</div>
            <div style={{ fontWeight: 700 }}>{voucher.costCenter || 'General'}</div>
            <div style={{ color: 'var(--pk-muted)' }}>Por: {voucher.createdBy || 'contador'}</div>
          </div>
        </div>

        <div style={{ fontSize: 13 }}>
          <strong>Concepto:</strong> {voucher.concept}
        </div>

        <div className="pk-table-wrap">
          <table className="pk-table">
            <thead>
              <tr>
                <th>Cuenta PUC</th>
                <th>Detalle</th>
                <th>Tercero</th>
                <th>Débito</th>
                <th>Crédito</th>
              </tr>
            </thead>
            <tbody>
              {effectiveVoucherLines(voucher).map((ln) => (
                <tr key={`${ln.lineNumber}-${ln.accountCode}`}>
                  <td>
                    <strong>{ln.accountCode}</strong> · {ln.accountName}
                  </td>
                  <td style={{ fontSize: 12 }}>{ln.description}</td>
                  <td style={{ fontSize: 12 }}>{ln.thirdPartyNit}</td>
                  <td style={{ fontWeight: 700, color: ln.debit > 0 ? 'var(--pk-navy)' : 'var(--pk-muted)' }}>
                    {ln.debit > 0 ? formatCop(ln.debit) : '—'}
                  </td>
                  <td style={{ fontWeight: 700, color: ln.credit > 0 ? 'var(--pk-emerald)' : 'var(--pk-muted)' }}>
                    {ln.credit > 0 ? formatCop(ln.credit) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
            paddingTop: 8,
            borderTop: '1px solid var(--pk-border)',
          }}
        >
          <strong>
            Partida Doble Cuadrada: Débitos {formatCop(voucher.amount)} = Créditos{' '}
            {formatCop(voucher.amount)}
          </strong>
          <PkPrintButton
            label="Imprimir Comprobante"
            variant="primary"
            payload={buildVoucherPrintPayload(voucher)}
          />
        </div>
      </div>
    )}
  </PkModal>
);
