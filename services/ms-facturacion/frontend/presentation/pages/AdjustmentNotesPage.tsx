import React, { useMemo, useState } from 'react';
import {
  ModuleGate,
  PkKpiRow,
  PkLiveHeader,
  PkPrintButton,
  PkProcessNodes,
  downloadCsvUtf8,
  formatCop,
  useLicensing,
} from '@platform/ui-sdk';
import type { AdjustmentNoteRecord } from '../../domain/models';
import {
  buildFourStageNodes,
  buildNotePrintPayload,
  resolveDianStage,
} from '../../domain/rules';

export interface AdjustmentNotesPageProps {
  notes: AdjustmentNoteRecord[];
  busy: boolean;
  onOpenCreateNote: (invoiceId?: string) => void;
  onEditNote: (note: AdjustmentNoteRecord) => void;
  onConfirmNote: (noteId: string) => void;
  onSendNoteToDian: (note: AdjustmentNoteRecord) => void;
}

export const AdjustmentNotesPage: React.FC<AdjustmentNotesPageProps> = ({
  notes,
  busy,
  onOpenCreateNote,
  onEditNote,
  onConfirmNote,
  onSendNoteToDian,
}) => {
  const { hasModule } = useLicensing();
  const hasDian = hasModule('facturacion_dian');

  const [activePill, setActivePill] = useState('ALL');
  const [search, setSearch] = useState('');

  const creditNotes = notes.filter((n) => n.noteKind === 'CREDIT' && n.docStatus === 'CONFIRMADA');
  const debitNotes = notes.filter((n) => n.noteKind === 'DEBIT' && n.docStatus === 'CONFIRMADA');
  const draftsCount = notes.filter((n) => n.docStatus === 'BORRADOR').length;
  const totalCredited = creditNotes.reduce((acc, n) => acc + n.total, 0);
  const totalDebited = debitNotes.reduce((acc, n) => acc + n.total, 0);

  const filtered = useMemo(() => {
    return notes.filter((n) => {
      if (activePill === 'CREDIT' && n.noteKind !== 'CREDIT') return false;
      if (activePill === 'DEBIT' && n.noteKind !== 'DEBIT') return false;
      if (activePill === 'BORRADOR' && n.docStatus !== 'BORRADOR') return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        n.id.toLowerCase().includes(q) ||
        n.invoiceId.toLowerCase().includes(q) ||
        n.customerName.toLowerCase().includes(q) ||
        (n.customerNit || '').toLowerCase().includes(q)
      );
    });
  }, [notes, activePill, search]);

  const handleExportCsv = () =>
    downloadCsvUtf8(
      'notas_credito_debito.csv',
      ['Nota', 'Tipo', 'FacturaRef', 'Cliente', 'NIT', 'Motivo', 'Total', 'Estado', 'EtapaDIAN', 'CUDE'],
      notes.map((n) => [
        n.id, n.noteKind, n.invoiceId, n.customerName, n.customerNit,
        n.reasonDescription, n.total, n.docStatus, resolveDianStage(n.dianStage, n.cude), n.cude || '',
      ])
    );

  return (
    <ModuleGate module="notas_ajuste">
      <div className="pk-stack">
        <PkKpiRow
          items={[
            { label: 'Notas Crédito Confirmadas (NC)', value: String(creditNotes.length), color: 'var(--pk-amber)' },
            { label: 'Valor Total Acreditado', value: formatCop(totalCredited), color: 'var(--pk-rose)' },
            { label: 'Notas Débito Confirmadas (ND)', value: String(debitNotes.length), color: 'var(--pk-primary)' },
            { label: 'Valor Total Debitado', value: formatCop(totalDebited), color: 'var(--pk-emerald)' },
          ]}
        />

        <PkLiveHeader
          title="Notas Crédito y Notas Débito"
          liveLabel="En línea"
          subtitle="Gestiona devoluciones, anulaciones, descuentos posteriores y notas de cargo vinculadas a facturas electrónicas con firma CUDE."
          pills={[
            { key: 'ALL', label: 'Todas', count: notes.length },
            { key: 'CREDIT', label: 'Notas Crédito (NC)', count: notes.filter((n) => n.noteKind === 'CREDIT').length },
            { key: 'DEBIT', label: 'Notas Débito (ND)', count: notes.filter((n) => n.noteKind === 'DEBIT').length },
            { key: 'BORRADOR', label: 'Borradores', count: draftsCount },
          ]}
          activePill={activePill}
          onPillChange={setActivePill}
          primaryActionLabel="+ Emitir Nota Crédito / Débito"
          onPrimaryAction={() => onOpenCreateNote()}
          extraActions={
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                className="pk-input"
                style={{ minWidth: 'min(100%, 210px)', minHeight: 38 }}
                placeholder="🔎 Buscar NC, ND o factura..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={handleExportCsv}>
                📥 CSV
              </button>
            </div>
          }
        />

        <div className="pk-card">
          <div className="pk-card-head">
            <div className="pk-card-title">📋 Registro General de Notas Crédito y Notas Débito</div>
            <span className="pk-badge pk-badge-blue">{filtered.length} notas</span>
          </div>
          <div className="pk-card-body">
            <div className="pk-table-wrap">
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>N° Nota</th>
                    <th>Tipo</th>
                    <th>Factura Origen</th>
                    <th>Adquiriente</th>
                    <th>Causal DIAN</th>
                    <th>Total</th>
                    <th>Progreso 4 Etapas</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((n) => {
                    const st = resolveDianStage(n.dianStage, n.cude);
                    const isEditable =
                      n.editable ?? (n.docStatus === 'BORRADOR' || (st !== 'ENVIADA' && st !== 'ACEPTADA'));
                    return (
                      <tr key={n.id}>
                        <td>
                          <strong>{n.id}</strong>
                          <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>{n.issueDate}</div>
                        </td>
                        <td>
                          <span className={`pk-badge ${n.noteKind === 'DEBIT' ? 'pk-badge-blue' : 'pk-badge-amber'}`}>
                            {n.noteKind === 'DEBIT' ? 'Nota Débito' : 'Nota Crédito'}
                          </span>
                        </td>
                        <td><strong>{n.invoiceId}</strong></td>
                        <td>
                          <strong>{n.customerName}</strong>
                          <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>{n.customerNit}</div>
                        </td>
                        <td style={{ maxWidth: 220, fontSize: 12 }}>{n.reasonDescription}</td>
                        <td><strong>{formatCop(n.total)}</strong></td>
                        <td style={{ minWidth: 240 }}>
                          <PkProcessNodes
                            compact
                            steps={buildFourStageNodes(n.docStatus, n.dianStage, n.cude, 'CUDE')}
                          />
                        </td>
                        <td>
                          <div className="pk-row-actions">
                            {n.docStatus === 'BORRADOR' && (
                              <button
                                type="button"
                                className="pk-btn pk-btn-emerald pk-btn-sm"
                                disabled={busy}
                                onClick={() => onConfirmNote(n.id)}
                              >
                                ✅ Confirmar
                              </button>
                            )}
                            {isEditable && (
                              <button
                                type="button"
                                className="pk-btn pk-btn-outline pk-btn-sm"
                                onClick={() => onEditNote(n)}
                              >
                                ✏️ Editar
                              </button>
                            )}
                            {n.docStatus === 'CONFIRMADA' && st === 'SIN_ENVIAR' && hasDian && (
                              <button
                                type="button"
                                className="pk-btn pk-btn-primary pk-btn-sm"
                                disabled={busy}
                                onClick={() => onSendNoteToDian(n)}
                              >
                                🚀 DIAN
                              </button>
                            )}
                            <PkPrintButton label="🖨️ PDF" payload={buildNotePrintPayload(n)} />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 28 }}>
                        No hay notas crédito o débito registradas para el filtro actual.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </ModuleGate>
  );
};
