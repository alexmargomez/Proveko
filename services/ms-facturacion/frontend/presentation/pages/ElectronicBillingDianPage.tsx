import React, { useMemo, useState } from 'react';
import {
  ModuleGate,
  PkDistributionStrip,
  PkKpiRow,
  PkLiveHeader,
  downloadCsvUtf8,
  formatCop,
} from '@platform/ui-sdk';
import type {
  AdjustmentNoteRecord,
  CustomerOption,
  DocumentKindKey,
  InvoiceRecord,
  UnifiedFiscalDocument,
} from '../../domain/models';
import {
  buildInvoicePrintPayload,
  buildNotePrintPayload,
  buildUnifiedFiscalDocuments,
} from '../../domain/rules';
import { DianDocumentsTable } from '../components/DianDocumentsTable';
import { DianRejectModal, type DianRejectTarget } from '../components/DianRejectModal';

export interface ElectronicBillingDianPageProps {
  invoices: InvoiceRecord[];
  adjustmentNotes: AdjustmentNoteRecord[];
  customers: CustomerOption[];
  busy: boolean;
  onSendToDian: (documentKind: DocumentKindKey, documentId: string) => void;
  onRespondDian: (
    documentKind: DocumentKindKey,
    documentId: string,
    outcome: 'ACCEPTED' | 'REJECTED',
    rejectionCode?: string,
    rejectionMessage?: string
  ) => void;
  onEditInvoice: (inv: InvoiceRecord) => void;
  onEditNote: (note: AdjustmentNoteRecord) => void;
  onOpenNoteFromInvoice: (inv: InvoiceRecord) => void;
}

export const ElectronicBillingDianPage: React.FC<ElectronicBillingDianPageProps> = ({
  invoices,
  adjustmentNotes,
  customers,
  busy,
  onSendToDian,
  onRespondDian,
  onEditInvoice,
  onEditNote,
  onOpenNoteFromInvoice,
}) => {
  const [activePill, setActivePill] = useState('ALL');
  const [dianSearch, setDianSearch] = useState('');
  const [rejectTarget, setRejectTarget] = useState<DianRejectTarget | null>(null);

  const fiscalDocs = useMemo(
    () => buildUnifiedFiscalDocuments(invoices, adjustmentNotes),
    [invoices, adjustmentNotes]
  );

  const counts = useMemo(() => {
    const c = { ALL: fiscalDocs.length, SIN_ENVIAR: 0, ENVIADA: 0, ACEPTADA: 0, RECHAZADA: 0 };
    for (const d of fiscalDocs) c[d.dianStage]++;
    return c;
  }, [fiscalDocs]);

  const filteredDocs = useMemo(() => {
    return fiscalDocs.filter((doc) => {
      if (activePill !== 'ALL' && doc.dianStage !== activePill) return false;
      const q = dianSearch.trim().toLowerCase();
      if (!q) return true;
      return (
        doc.id.toLowerCase().includes(q) ||
        doc.customerName.toLowerCase().includes(q) ||
        (doc.customerNit || '').toLowerCase().includes(q) ||
        (doc.hashValue || '').toLowerCase().includes(q) ||
        (doc.trackId || '').toLowerCase().includes(q)
      );
    });
  }, [fiscalDocs, activePill, dianSearch]);

  const acceptedDocs = fiscalDocs.filter((d) => d.dianStage === 'ACEPTADA');
  const totalBilledAccepted = acceptedDocs
    .filter((d) => d.documentKind === 'INVOICE')
    .reduce((acc, d) => acc + d.total, 0);
  const totalTaxAccepted = acceptedDocs.reduce(
    (acc, d) => acc + (d.documentKind === 'CREDIT_NOTE' ? -d.taxTotal : d.taxTotal),
    0
  );

  const handleEditDoc = (doc: UnifiedFiscalDocument) => {
    if (doc.rawInvoice) onEditInvoice(doc.rawInvoice);
    else if (doc.rawNote) onEditNote(doc.rawNote);
  };

  return (
    <ModuleGate module="facturacion_dian">
      <div className="pk-stack">
        <PkKpiRow
          items={[
            {
              label: 'Validados con CUFE / CUDE',
              value: String(counts.ACEPTADA),
              color: 'var(--pk-emerald)',
            },
            {
              label: 'Pendientes o En Transmisión',
              value: String(counts.SIN_ENVIAR + counts.ENVIADA),
              color: 'var(--pk-primary)',
            },
            {
              label: 'Rechazados por Subsanar',
              value: String(counts.RECHAZADA),
              color: counts.RECHAZADA > 0 ? 'var(--pk-rose)' : 'var(--pk-muted)',
            },
            {
              label: 'Facturación Electrónica Validada',
              value: formatCop(totalBilledAccepted),
              color: 'var(--pk-navy)',
            },
            {
              label: 'IVA Neto Fiscal DIAN',
              value: formatCop(Math.max(0, totalTaxAccepted)),
            },
          ]}
        />

        <PkDistributionStrip
          title="Distribución del Flujo de Transmisión Electrónica UBL 2.1 (2 Pasos)"
          segments={[
            {
              label: 'Pendientes de Envío',
              value: counts.SIN_ENVIAR,
              displayValue: `${counts.SIN_ENVIAR} docs`,
              color: '#f59e0b',
            },
            {
              label: 'Paso 1 · Enviadas a DIAN',
              value: counts.ENVIADA,
              displayValue: `${counts.ENVIADA} docs`,
              color: '#2563eb',
            },
            {
              label: 'Paso 2A · Aceptadas CUFE/CUDE',
              value: counts.ACEPTADA,
              displayValue: `${counts.ACEPTADA} docs`,
              color: '#10b981',
            },
            {
              label: 'Paso 2B · Rechazadas',
              value: counts.RECHAZADA,
              displayValue: `${counts.RECHAZADA} docs`,
              color: '#e11d48',
            },
          ]}
        />

        <PkLiveHeader
          title="Facturación Electrónica DIAN (2 Pasos)"
          liveLabel="En línea"
          subtitle="Paso 1: Envía el documento confirmado a la DIAN (bloquea edición). Paso 2: Recibe validación con firma SHA-384 CUFE/CUDE o subsana rechazos."
          pills={[
            { key: 'ALL', label: 'Todas', count: counts.ALL },
            { key: 'SIN_ENVIAR', label: 'Pendientes de Envío', count: counts.SIN_ENVIAR },
            { key: 'ENVIADA', label: 'Paso 1: Enviadas', count: counts.ENVIADA },
            { key: 'ACEPTADA', label: 'Paso 2A: Aceptadas', count: counts.ACEPTADA },
            { key: 'RECHAZADA', label: 'Paso 2B: Rechazadas', count: counts.RECHAZADA },
          ]}
          activePill={activePill}
          onPillChange={setActivePill}
          extraActions={
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                className="pk-input"
                style={{ minWidth: 'min(100%, 240px)', minHeight: 38 }}
                placeholder="🔎 Buscar N°, NIT, TrackID o CUFE..."
                value={dianSearch}
                onChange={(e) => setDianSearch(e.target.value)}
              />
              <button
                type="button"
                className="pk-btn pk-btn-outline pk-btn-sm"
                onClick={() =>
                  downloadCsvUtf8(
                    'libro_fiscal_dian_2_pasos.csv',
                    [
                      'TipoDocumento',
                      'Consecutivo',
                      'RefFactura',
                      'Fecha',
                      'Adquiriente',
                      'NIT',
                      'Subtotal',
                      'IVA',
                      'Total',
                      'EtapaDIAN',
                      'TrackID',
                      'CUFE_CUDE',
                    ],
                    fiscalDocs.map((d) => [
                      d.documentKind,
                      d.id,
                      d.referencedId || '',
                      d.issueDate,
                      d.customerName,
                      d.customerNit,
                      d.subtotal,
                      d.taxTotal,
                      d.total,
                      d.dianStage,
                      d.trackId || '',
                      d.hashValue || 'PENDIENTE',
                    ])
                  )
                }
              >
                📥 Exportar Libro (.CSV)
              </button>
            </div>
          }
        />

        <DianDocumentsTable
          docs={filteredDocs}
          busy={busy}
          onSendToDian={onSendToDian}
          onAcceptDian={(kind, id) => onRespondDian(kind, id, 'ACCEPTED')}
          onOpenReject={(doc) =>
            setRejectTarget({
              documentKind: doc.documentKind,
              documentId: doc.id,
              customerName: doc.customerName,
            })
          }
          onEditDoc={handleEditDoc}
          onOpenNoteFromInvoice={onOpenNoteFromInvoice}
          buildPrintPayload={(inv) => buildInvoicePrintPayload(inv, customers)}
          buildNotePrintPayload={buildNotePrintPayload}
        />

        <DianRejectModal
          target={rejectTarget}
          busy={busy}
          onClose={() => setRejectTarget(null)}
          onConfirm={(kind, id, code, msg) =>
            onRespondDian(kind, id, 'REJECTED', code, msg)
          }
        />
      </div>
    </ModuleGate>
  );
};
