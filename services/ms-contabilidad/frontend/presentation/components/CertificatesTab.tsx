import React from 'react';
import { PkPrintButton, formatCop } from '@platform/ui-sdk';
import type { ThirdPartyCertificate } from '../../domain/models';
import { buildRetentionCertificatePrintPayload } from '../utils/printPayloads';

interface CertificatesTabProps {
  todayYM: string;
  certificates: ThirdPartyCertificate[];
}

export const CertificatesTab: React.FC<CertificatesTabProps> = ({ todayYM, certificates }) => (
  <div className="pk-card">
    <div className="pk-card-head">
      <div className="pk-card-title">
        📜 Certificados Consolidados de Retención por Tercero ({certificates.length})
      </div>
    </div>
    <div className="pk-card-body">
      {certificates.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 36, color: 'var(--pk-muted)' }}>
          Registra retenciones practicadas a proveedores para expedir sus certificados oficiales de Retefuente y ReteICA.
        </div>
      ) : (
        <div className="pk-table-wrap">
          <table className="pk-table">
            <thead>
              <tr>
                <th>Tercero / Proveedor</th>
                <th>NIT-DV</th>
                <th>Ciudad DANE</th>
                <th className="pk-num">Operaciones</th>
                <th className="pk-num">Base Acumulada</th>
                <th className="pk-num">Retefuente</th>
                <th className="pk-num">ReteICA</th>
                <th className="pk-num">Total Retenido</th>
                <th>Expedir</th>
              </tr>
            </thead>
            <tbody>
              {certificates.map((cert) => (
                <tr key={cert.nitKey}>
                  <td style={{ fontWeight: 700 }}>{cert.thirdPartyName}</td>
                  <td>
                    <span className="pk-badge pk-badge-slate">{cert.formattedNit}</span>
                  </td>
                  <td>{cert.municipality}</td>
                  <td className="pk-num">{cert.items.length}</td>
                  <td className="pk-num">{formatCop(cert.totalBase)}</td>
                  <td className="pk-num">{formatCop(cert.totalRetefuente)}</td>
                  <td className="pk-num">{formatCop(cert.totalReteica)}</td>
                  <td className="pk-num" style={{ fontWeight: 800 }}>
                    {formatCop(cert.totalRetained)}
                  </td>
                  <td>
                    <PkPrintButton
                      label="🖨️ Certificado"
                      variant="primary"
                      hide80mm
                      payload={buildRetentionCertificatePrintPayload(cert, todayYM)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  </div>
);
