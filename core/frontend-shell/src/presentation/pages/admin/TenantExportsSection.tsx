import React, { useState } from 'react';
import { PkSimpleSelect, PkViewSwitcher, TenantSummary } from '@platform/ui-sdk';
import type { ExportJobSummary } from '../../../domain/adminModels';
import { useShellServices } from '../../context/ShellServicesContext';

interface TenantSupportSectionProps {
  readonly selected: TenantSummary;
  readonly requireDataReason: boolean;
  readonly canViewData: boolean;
  readonly canWriteImpersonate: boolean;
  readonly onStartSupport: (tenantId: string, mode: 'readonly' | 'readwrite', reason: string, durationMinutes: number) => Promise<void>;
}

export const TenantSupportSection: React.FC<TenantSupportSectionProps> = ({
  selected,
  requireDataReason,
  canViewData,
  canWriteImpersonate,
  onStartSupport,
}) => {
  const [supportMode, setSupportMode] = useState<'readonly' | 'readwrite'>('readonly');
  const [supportReason, setSupportReason] = useState('');
  const [supportDuration, setSupportDuration] = useState(30);

  return (
    <div className="pk-card" style={{ maxWidth: 680, boxShadow: 'none' }}>
      <div className="pk-card-head">
        <div className="pk-card-title">Ingreso de Soporte Auditado a la Estación del Cliente</div>
      </div>
      <div className="pk-card-body pk-stack">
        {!canViewData ? (
          <div style={{ color: '#991b1b', fontSize: 13, fontWeight: 600 }}>
            Tu rol actual no tiene activado el switch <code>datos_negocio.ver</code>. Solicítalo a un SuperAdministrador si requieres asistir datos operativos.
          </div>
        ) : (
          <>
            <div className="pk-form-grid cols-2">
              <PkSimpleSelect
                label="Modo de Intervención"
                searchable={false}
                value={supportMode}
                onChange={(nextMode) => setSupportMode(nextMode as 'readonly' | 'readwrite')}
                options={[
                  { value: 'readonly', label: 'Solo Lectura (bloquea escrituras en Gateway)' },
                  ...(canWriteImpersonate ? [{ value: 'readwrite', label: 'Lectura y Escritura (corrección operativa)' }] : []),
                ]}
              />
              <PkSimpleSelect
                label="Vigencia Temporal de la Sesión"
                searchable={false}
                value={String(supportDuration)}
                onChange={(nextDur) => setSupportDuration(Number(nextDur))}
                options={[
                  { value: '15', label: '15 minutos' },
                  { value: '30', label: '30 minutos' },
                  { value: '60', label: '60 minutos' },
                ]}
              />
            </div>
            <div className="pk-field">
              <label>
                <span>Motivo o Número de Ticket de Soporte</span>
                {requireDataReason && <span style={{ color: 'var(--pk-rose)' }}>Obligatorio</span>}
              </label>
              <input
                value={supportReason}
                onChange={(e) => setSupportReason(e.target.value)}
                placeholder="Ej. Ticket #1042 — Verificación de cuadre de caja reportado por el cliente"
              />
            </div>
            <div className="pk-form-actions">
              <button
                type="button"
                className="pk-btn pk-btn-primary"
                disabled={selected.status === 'SUSPENDED'}
                onClick={() => void onStartSupport(selected.tenantId, supportMode, supportReason, supportDuration)}
              >
                Entrar a Estación de {selected.companyName} →
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

interface TenantExportsSectionProps {
  readonly selected: TenantSummary;
  readonly exportJobs: readonly ExportJobSummary[];
  readonly requireDataReason: boolean;
  readonly canExportCsv: boolean;
  readonly busy: boolean;
  readonly run: (fn: () => Promise<void>) => Promise<void>;
  readonly onReloadDetails: () => Promise<void>;
  readonly toast: (msg: string) => void;
}

export const TenantExportsSection: React.FC<TenantExportsSectionProps> = ({
  selected,
  exportJobs,
  requireDataReason,
  canExportCsv,
  busy,
  run,
  onReloadDetails,
  toast,
}) => {
  const { adminRepo } = useShellServices();
  const [exportReason, setExportReason] = useState('');
  const [exportsViewMode, setExportsViewMode] = useState<'list' | 'create'>('list');

  return (
    <div className="pk-stack">
      <PkViewSwitcher
        title="Paquetes de Exportación CSV (.ZIP para Excel)"
        subtitle={`Extrae las tablas de todos los microservicios activos de ${selected.companyName} con codificación UTF-8 BOM y separador punto y coma (;).`}
        mode={exportsViewMode}
        onModeChange={setExportsViewMode}
        listLabel="Historial de Paquetes"
        createLabel="+ Generar Paquete ZIP"
        count={exportJobs.length}
      />

      {exportsViewMode === 'list' ? (
        <div className="pk-card" style={{ boxShadow: 'none' }}>
          <div className="pk-card-head">
            <div className="pk-card-title">Paquetes Generados ({exportJobs.length})</div>
          </div>
          <div className="pk-table-wrap">
            <table className="pk-table">
              <thead>
                <tr>
                  <th>ID Trabajo</th>
                  <th>Fecha UTC</th>
                  <th>Solicitado Por</th>
                  <th>Motivo</th>
                  <th>Servicios Incluidos</th>
                  <th className="pk-num">Tamaño</th>
                  <th>Descarga</th>
                </tr>
              </thead>
              <tbody>
                {exportJobs.map((j) => (
                  <tr key={j.jobId}>
                    <td><code>{j.jobId}</code></td>
                    <td style={{ fontSize: 12 }}>{j.createdAt.slice(0, 19).replace('T', ' ')}</td>
                    <td>{j.requestedBy}</td>
                    <td>{j.reason || '—'}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        {(j.servicesIncluded || []).map((s) => (
                          <span key={s} className="pk-badge pk-badge-slate">{s}</span>
                        ))}
                      </div>
                    </td>
                    <td className="pk-num">{(j.fileSizeBytes / 1024).toFixed(1)} KB</td>
                    <td>
                      <a
                        className="pk-btn pk-btn-primary pk-btn-sm"
                        style={{ textDecoration: 'none' }}
                        href={adminRepo.getExportJobDownloadUrl(j.jobId)}
                        download
                      >
                        Descargar .ZIP
                      </a>
                    </td>
                  </tr>
                ))}
                {exportJobs.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 20, color: 'var(--pk-muted)' }}>
                      Aún no se han generado paquetes CSV para esta empresa.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="pk-card" style={{ boxShadow: 'none' }}>
          <div className="pk-card-head">
            <div>
              <div className="pk-card-title">Generar Nuevo Paquete de Datos del Cliente (.ZIP con CSVs)</div>
              <div style={{ fontSize: 12, color: 'var(--pk-muted)', marginTop: 2 }}>
                El paquete consolidará todos los microservicios activos de {selected.companyName} y quedará auditado en bitácora.
              </div>
            </div>
          </div>
          <div className="pk-card-body">
            {!canExportCsv ? (
              <div style={{ color: '#991b1b', fontSize: 13 }}>
                Tu rol no tiene habilitado el permiso <code>datos_negocio.exportar_csv</code>.
              </div>
            ) : (
              <div className="pk-form-grid cols-2">
                <div className="pk-field pk-col-span-full">
                  <label>Motivo / Solicitud de Descarga {requireDataReason ? '(Obligatorio)' : ''}</label>
                  <input
                    value={exportReason}
                    onChange={(e) => setExportReason(e.target.value)}
                    placeholder="Ej. Solicitud formal de respaldo contable mensual del cliente"
                  />
                </div>
                <div className="pk-form-actions">
                  <button type="button" className="pk-btn pk-btn-outline" disabled={busy} onClick={() => setExportsViewMode('list')}>
                    Cancelar
                  </button>
                  <button
                    type="button"
                    className="pk-btn pk-btn-emerald"
                    disabled={busy}
                    onClick={() =>
                      void run(async () => {
                        await adminRepo.createTenantExport(selected.tenantId, exportReason);
                        setExportReason('');
                        await onReloadDetails();
                        setExportsViewMode('list');
                        toast('Paquete ZIP CSV generado correctamente');
                      })
                    }
                  >
                    {busy ? 'Generando ZIP...' : 'Generar Paquete ZIP CSV'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
