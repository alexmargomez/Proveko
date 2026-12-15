import React, { useMemo, useState } from 'react';
import {
  PkAutoCodeInput,
  PkKpiRow,
  PkLiveHeader,
  PkModal,
  PkPrintButton,
  PkSimpleSelect,
  downloadCsvUtf8,
  formatCop,
} from '@platform/ui-sdk';
import {
  AccountBalance,
  DaneMunicipality,
  ExogenaPackageDraft,
  FinancialStatementsSummary,
  PucAccount,
  RETENTION_CONCEPT_PRESETS,
  RemoteCustomer,
  RemoteEmployee,
  RstSimulationResult,
  SanctionCalcResult,
  TaxRetention,
  UgppAuditResult,
  UgppEmployeeRowInput,
  WorkingPaper,
  computeClientNitDv,
} from './contabilidadTypes';

interface NitApiValidation {
  rawInput: string;
  baseNit: string;
  computedDv: string;
  providedDv: string;
  formattedNit: string;
  valid: boolean;
  isGenericConsumer: boolean;
  message: string;
}

interface TaxesAndRetentionsProps {
  nextRetentionCode: string;
  retentions: TaxRetention[];
  balances: AccountBalance[];
  daneMunicipalities: DaneMunicipality[];
  customers: RemoteCustomer[];
  busy: boolean;
  onRefresh: () => void;
  onCreateRetention: (payload: {
    taxKind: string;
    conceptCode: string;
    conceptName: string;
    thirdPartyName: string;
    thirdPartyNit: string;
    daneCode: string;
    periodYm: string;
    baseAmount: number;
    ratePct: number;
    autoPostPuc: boolean;
  }) => Promise<void>;
  onValidateNitApi: (nit: string) => Promise<NitApiValidation>;
}

export const TaxesAndRetentionsSection: React.FC<TaxesAndRetentionsProps> = ({
  nextRetentionCode,
  retentions,
  balances,
  daneMunicipalities,
  customers,
  busy,
  onRefresh,
  onCreateRetention,
  onValidateNitApi,
}) => {
  const todayYM = new Date().toISOString().slice(0, 7);
  const [subTab, setSubTab] = useState<'retenciones' | 'formularios' | 'certificados' | 'validador_nit'>(
    'retenciones'
  );
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [presetKey, setPresetKey] = useState(RETENTION_CONCEPT_PRESETS[0].key);
  const [taxKind, setTaxKind] = useState(RETENTION_CONCEPT_PRESETS[0].taxKind);
  const [conceptCode, setConceptCode] = useState(RETENTION_CONCEPT_PRESETS[0].conceptCode);
  const [conceptName, setConceptName] = useState(RETENTION_CONCEPT_PRESETS[0].conceptName);
  const [ratePct, setRatePct] = useState(String(RETENTION_CONCEPT_PRESETS[0].ratePct));
  const [customerId, setCustomerId] = useState('');
  const [thirdPartyName, setThirdPartyName] = useState('');
  const [thirdPartyNit, setThirdPartyNit] = useState('');
  const [daneCode, setDaneCode] = useState(daneMunicipalities[0]?.code || '11001');
  const [periodYm, setPeriodYm] = useState(todayYM);
  const [baseAmount, setBaseAmount] = useState('');
  const [autoPostPuc, setAutoPostPuc] = useState(true);

  const [singleNitInput, setSingleNitInput] = useState('900123456');
  const [singleNitResult, setSingleNitResult] = useState<NitApiValidation | null>(null);
  const [batchNitText, setBatchNitText] = useState('900123456\n830045678\n800197268\n222222222');

  const handleSelectPreset = (key: string) => {
    setPresetKey(key);
    const found = RETENTION_CONCEPT_PRESETS.find((p) => p.key === key);
    if (found) {
      setTaxKind(found.taxKind);
      setConceptCode(found.conceptCode);
      setConceptName(found.conceptName);
      setRatePct(String(found.ratePct));
    }
  };

  const handleSelectCustomer = (id: string) => {
    setCustomerId(id);
    const c = customers.find((item) => item.id === id);
    if (c) {
      setThirdPartyName(c.name);
      setThirdPartyNit(c.nit);
    }
  };

  const liveNitPreview = useMemo(() => computeClientNitDv(thirdPartyNit), [thirdPartyNit]);
  const liveRetainedAmount = useMemo(() => {
    const base = Number(baseAmount || 0);
    const rate = Number(ratePct || 0);
    if (!Number.isFinite(base) || !Number.isFinite(rate) || base <= 0 || rate <= 0) return 0;
    return Math.round(base * (rate / 100));
  }, [baseAmount, ratePct]);

  const filteredRetentions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return retentions;
    return retentions.filter(
      (r) =>
        r.code.toLowerCase().includes(q) ||
        r.thirdPartyName.toLowerCase().includes(q) ||
        r.thirdPartyNit.toLowerCase().includes(q) ||
        r.conceptName.toLowerCase().includes(q) ||
        r.municipality.toLowerCase().includes(q) ||
        r.taxKind.toLowerCase().includes(q)
    );
  }, [retentions, search]);

  const totalRetefuente = useMemo(
    () =>
      retentions
        .filter((r) => r.taxKind === 'RETEFUENTE')
        .reduce((acc, r) => acc + Number(r.retainedAmount || 0), 0),
    [retentions]
  );

  const totalReteica = useMemo(
    () =>
      retentions
        .filter((r) => r.taxKind === 'RETEICA')
        .reduce((acc, r) => acc + Number(r.retainedAmount || 0), 0),
    [retentions]
  );

  const taxDraft = useMemo(() => {
    const sumByPrefix = (prefix: string) =>
      balances
        .filter((b) => b.code.startsWith(prefix))
        .reduce((acc, b) => acc + Math.max(0, Number(b.netBalance || 0)), 0);

    const ivaGenerado = sumByPrefix('240805');
    const ivaDescontable = balances
      .filter((b) => b.code.startsWith('240810'))
      .reduce((acc, b) => acc + Math.max(0, Number(b.totalDebits - b.totalCredits || 0)), 0);
    const ivaSaldoPagar = Math.max(0, ivaGenerado - ivaDescontable);
    const ivaSaldoFavor = Math.max(0, ivaDescontable - ivaGenerado);

    const retefuenteHonorarios = sumByPrefix('236515');
    const retefuenteServicios = sumByPrefix('236525');
    const retefuenteArrendamientos = sumByPrefix('236530');
    const retefuenteCompras = sumByPrefix('236540');
    const retefuenteTotalPuc = sumByPrefix('2365');
    const reteicaPuc = sumByPrefix('2368');
    const anticipoRetefuenteFavor = sumByPrefix('135515');
    const rentaEstimadaPuc = sumByPrefix('2404');

    return {
      ivaGenerado,
      ivaDescontable,
      ivaSaldoPagar,
      ivaSaldoFavor,
      retefuenteHonorarios,
      retefuenteServicios,
      retefuenteArrendamientos,
      retefuenteCompras,
      retefuenteTotalPuc,
      reteicaPuc,
      anticipoRetefuenteFavor,
      rentaEstimadaPuc,
    };
  }, [balances]);

  const certificatesByThirdParty = useMemo(() => {
    const map = new Map<
      string,
      {
        nitKey: string;
        formattedNit: string;
        thirdPartyName: string;
        municipality: string;
        totalBase: number;
        totalRetefuente: number;
        totalReteica: number;
        totalRetained: number;
        items: TaxRetention[];
      }
    >();

    for (const r of retentions) {
      const key = `${r.thirdPartyNit}-${r.nitDv || ''}`;
      const formatted = r.nitDv ? `${r.thirdPartyNit}-${r.nitDv}` : r.thirdPartyNit;
      const prev = map.get(key) || {
        nitKey: key,
        formattedNit: formatted,
        thirdPartyName: r.thirdPartyName,
        municipality: r.municipality || 'Bogotá D.C.',
        totalBase: 0,
        totalRetefuente: 0,
        totalReteica: 0,
        totalRetained: 0,
        items: [],
      };
      prev.totalBase += Number(r.baseAmount || 0);
      if (r.taxKind === 'RETEICA') {
        prev.totalReteica += Number(r.retainedAmount || 0);
      } else {
        prev.totalRetefuente += Number(r.retainedAmount || 0);
      }
      prev.totalRetained += Number(r.retainedAmount || 0);
      prev.items.push(r);
      map.set(key, prev);
    }

    return Array.from(map.values()).sort((a, b) => b.totalRetained - a.totalRetained);
  }, [retentions]);

  const batchNitRows = useMemo(() => {
    return batchNitText
      .split(/[\n,;]+/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((raw) => {
        const hasHyphen = raw.includes('-');
        const providedDv = hasHyphen ? raw.split('-').pop()?.trim() || '' : '';
        const res = computeClientNitDv(raw);
        const valid =
          res.digits.length >= 5 &&
          res.digits.length <= 15 &&
          (!providedDv || !res.dv || providedDv === res.dv);
        return {
          raw,
          baseNit: res.digits,
          dv: res.dv || '—',
          formatted: res.formatted || raw,
          providedDv,
          valid,
        };
      });
  }, [batchNitText]);

  const handleSubmitRetention = async (e: React.FormEvent) => {
    e.preventDefault();
    const baseNum = Number(baseAmount || 0);
    const rateNum = Number(ratePct || 0);
    if (!thirdPartyName.trim() || !thirdPartyNit.trim() || baseNum <= 0 || rateNum <= 0) {
      return;
    }
    await onCreateRetention({
      taxKind,
      conceptCode,
      conceptName: conceptName.trim(),
      thirdPartyName: thirdPartyName.trim(),
      thirdPartyNit: thirdPartyNit.trim(),
      daneCode,
      periodYm,
      baseAmount: baseNum,
      ratePct: rateNum,
      autoPostPuc,
    });
    setBaseAmount('');
    setModalOpen(false);
  };

  const handleExportRetentionsCsv = () => {
    downloadCsvUtf8(
      'auxiliar_retenciones_tributarias.csv',
      [
        'Código',
        'Periodo',
        'Impuesto',
        'Concepto Exógena',
        'Descripción Concepto',
        'Tercero',
        'NIT',
        'DV',
        'Código DANE',
        'Municipio',
        'Base Gravable',
        'Tarifa %',
        'Valor Retenido',
        'Comprobante PUC',
      ],
      filteredRetentions.map((r) => [
        r.code,
        r.periodYm,
        r.taxKind,
        r.conceptCode,
        r.conceptName,
        r.thirdPartyName,
        r.thirdPartyNit,
        r.nitDv,
        r.daneCode,
        r.municipality,
        r.baseAmount,
        r.ratePct,
        r.retainedAmount,
        r.voucherCode || 'Manual',
      ])
    );
  };

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Impuestos, Retenciones y Certificados Tributarios"
        liveLabel="DIAN · Módulo 11"
        subtitle="Auxiliar de Retefuente y ReteICA con código DANE DIVIPOLA, borradores Form. 300 / 350, certificados anuales por tercero y validador NIT."
        pills={[
          { key: 'retenciones', label: '🧾 Retenciones Practicadas', count: retentions.length },
          { key: 'formularios', label: '🏛️ Borrador Form. 300 / 350' },
          {
            key: 'certificados',
            label: '📜 Certificados por Tercero',
            count: certificatesByThirdParty.length,
          },
          { key: 'validador_nit', label: '🔢 Validador NIT Módulo 11' },
        ]}
        activePill={subTab}
        onPillChange={(k) =>
          setSubTab(k as 'retenciones' | 'formularios' | 'certificados' | 'validador_nit')
        }
        primaryActionLabel="+ Registrar Retención"
        onPrimaryAction={() => setModalOpen(true)}
        extraActions={
          <>
            <button type="button" className="pk-btn pk-btn-outline" onClick={handleExportRetentionsCsv}>
              📥 Exportar CSV
            </button>
            <button type="button" className="pk-btn pk-btn-outline" onClick={onRefresh}>
              ↻ Actualizar
            </button>
          </>
        }
      />

      <PkKpiRow
        items={[
          {
            label: 'Retefuente Practicada (Auxiliar)',
            value: formatCop(totalRetefuente),
            color: 'var(--pk-primary)',
          },
          {
            label: 'ReteICA Municipal Practicado',
            value: formatCop(totalReteica),
            color: 'var(--pk-amber)',
          },
          {
            label: 'Saldo IVA Neto (Form. 300 PUC)',
            value:
              taxDraft.ivaSaldoPagar > 0
                ? `${formatCop(taxDraft.ivaSaldoPagar)} a pagar`
                : `${formatCop(taxDraft.ivaSaldoFavor)} a favor`,
            color: taxDraft.ivaSaldoPagar > 0 ? 'var(--pk-rose)' : 'var(--pk-emerald)',
          },
          {
            label: 'Terceros con Certificado',
            value: String(certificatesByThirdParty.length),
            color: '#0f172a',
          },
        ]}
      />

      {subTab === 'retenciones' && (
        <div className="pk-card">
          <div className="pk-datatable-toolbar">
            <input
              className="pk-input pk-datatable-search"
              placeholder="🔎 Filtrar retenciones por NIT, tercero, concepto exógena o municipio DANE..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <span className="pk-badge pk-badge-blue">Próximo consecutivo: {nextRetentionCode}</span>
          </div>
          <div className="pk-card-body">
            {filteredRetentions.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 36, color: 'var(--pk-muted)' }}>
                No hay retenciones registradas con el filtro actual. Usa "+ Registrar Retención" para liquidar y causar automáticamente en el PUC.
              </div>
            ) : (
              <div className="pk-table-wrap">
                <table className="pk-table">
                  <thead>
                    <tr>
                      <th>Código</th>
                      <th>Periodo</th>
                      <th>Impuesto</th>
                      <th>Concepto</th>
                      <th>Tercero Retenido (NIT-DV)</th>
                      <th>Municipio DANE</th>
                      <th className="pk-num">Base Gravable</th>
                      <th className="pk-num">Tarifa</th>
                      <th className="pk-num">Retenido</th>
                      <th>Asiento PUC</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRetentions.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <span className="pk-badge pk-badge-blue">{r.code}</span>
                        </td>
                        <td>{r.periodYm}</td>
                        <td>
                          <span
                            className={`pk-badge ${
                              r.taxKind === 'RETEICA' ? 'pk-badge-amber' : 'pk-badge-emerald'
                            }`}
                          >
                            {r.taxKind}
                          </span>
                        </td>
                        <td>
                          <strong>{r.conceptCode}</strong> · {r.conceptName}
                        </td>
                        <td>
                          <div style={{ fontWeight: 700 }}>{r.thirdPartyName}</div>
                          <div style={{ fontSize: 12, color: 'var(--pk-muted)' }}>
                            NIT {r.thirdPartyNit}
                            {r.nitDv ? `-${r.nitDv}` : ''}
                          </div>
                        </td>
                        <td style={{ fontSize: 12 }}>
                          {r.daneCode} · {r.municipality}
                        </td>
                        <td className="pk-num">{formatCop(r.baseAmount)}</td>
                        <td className="pk-num">{r.ratePct}%</td>
                        <td className="pk-num" style={{ fontWeight: 800, color: '#0f172a' }}>
                          {formatCop(r.retainedAmount)}
                        </td>
                        <td>
                          {r.voucherCode ? (
                            <span className="pk-badge pk-badge-emerald">{r.voucherCode}</span>
                          ) : (
                            <span className="pk-badge pk-badge-slate">Solo Auxiliar</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'formularios' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: 16,
          }}
        >
          <div className="pk-card">
            <div className="pk-card-head">
              <div className="pk-card-title">🏛️ Borrador Formulario 300 — Declaración de IVA</div>
              <PkPrintButton
                label="🖨️ Imprimir Borrador 300"
                hide80mm
                payload={{
                  document_type: 'BORRADOR TRIBUTARIO FORMULARIO 300 (IVA)',
                  layout_variant: 'carta_membrete',
                  document_number: `F300-${todayYM}`,
                  issue_date: todayYM,
                  customer_name: 'Papel de Trabajo Impuesto sobre las Ventas (IVA)',
                  customer_nit: 'PUC Clase 2408',
                  payment_method: 'Liquidación desde Mayor PUC',
                  items: [
                    {
                      code: '240805',
                      description: 'IVA Generado en Ventas y Operaciones Gravadas',
                      quantity: 1,
                      unit_price: taxDraft.ivaGenerado,
                      subtotal: taxDraft.ivaGenerado,
                    },
                    {
                      code: '240810',
                      description: '(-) IVA Descontable por Compras y Servicios',
                      quantity: 1,
                      unit_price: taxDraft.ivaDescontable,
                      subtotal: taxDraft.ivaDescontable,
                    },
                  ],
                  subtotal: taxDraft.ivaGenerado,
                  grand_total:
                    taxDraft.ivaSaldoPagar > 0 ? taxDraft.ivaSaldoPagar : taxDraft.ivaSaldoFavor,
                  notes:
                    taxDraft.ivaSaldoPagar > 0
                      ? `Saldo neto estimado a pagar DIAN Formulario 300: ${formatCop(
                          taxDraft.ivaSaldoPagar
                        )}`
                      : `Saldo neto estimado a favor en IVA: ${formatCop(taxDraft.ivaSaldoFavor)}`,
                }}
              />
            </div>
            <div className="pk-card-body">
              <table className="pk-table">
                <tbody>
                  <tr>
                    <td>
                      <strong>240805</strong> · IVA Generado en Operaciones Gravadas
                    </td>
                    <td className="pk-num" style={{ fontWeight: 700 }}>
                      {formatCop(taxDraft.ivaGenerado)}
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <strong>240810</strong> · (-) IVA Descontable en Compras y Gastos
                    </td>
                    <td className="pk-num" style={{ fontWeight: 700, color: 'var(--pk-emerald)' }}>
                      {formatCop(taxDraft.ivaDescontable)}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ fontWeight: 800 }}>Saldo Neto a Pagar Formulario 300</td>
                    <td className="pk-num" style={{ fontWeight: 900, color: 'var(--pk-rose)' }}>
                      {formatCop(taxDraft.ivaSaldoPagar)}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ fontWeight: 800 }}>Saldo a Favor del Periodo (si aplica)</td>
                    <td className="pk-num" style={{ fontWeight: 900, color: 'var(--pk-emerald)' }}>
                      {formatCop(taxDraft.ivaSaldoFavor)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <div className="pk-card">
            <div className="pk-card-head">
              <div className="pk-card-title">
                🏛️ Borrador Formulario 350 — Retención en la Fuente e ICA
              </div>
              <PkPrintButton
                label="🖨️ Imprimir Borrador 350"
                hide80mm
                payload={{
                  document_type: 'BORRADOR TRIBUTARIO FORMULARIO 350 (RETEFUENTE)',
                  layout_variant: 'carta_membrete',
                  document_number: `F350-${todayYM}`,
                  issue_date: todayYM,
                  customer_name: 'Papel de Trabajo Mensual Retenciones por Pagar',
                  customer_nit: 'PUC 2365 / 2368',
                  payment_method: 'Conciliación Mayor PUC vs Auxiliar',
                  items: [
                    {
                      code: '236515',
                      description: 'Retención por Honorarios y Comisiones',
                      quantity: 1,
                      unit_price: taxDraft.retefuenteHonorarios,
                      subtotal: taxDraft.retefuenteHonorarios,
                    },
                    {
                      code: '236525',
                      description: 'Retención por Servicios Generales',
                      quantity: 1,
                      unit_price: taxDraft.retefuenteServicios,
                      subtotal: taxDraft.retefuenteServicios,
                    },
                    {
                      code: '236530',
                      description: 'Retención por Arrendamientos',
                      quantity: 1,
                      unit_price: taxDraft.retefuenteArrendamientos,
                      subtotal: taxDraft.retefuenteArrendamientos,
                    },
                    {
                      code: '236540',
                      description: 'Retención por Compras',
                      quantity: 1,
                      unit_price: taxDraft.retefuenteCompras,
                      subtotal: taxDraft.retefuenteCompras,
                    },
                  ],
                  subtotal: taxDraft.retefuenteTotalPuc,
                  grand_total: taxDraft.retefuenteTotalPuc,
                  notes: `ReteICA municipal pendiente (2368): ${formatCop(
                    taxDraft.reteicaPuc
                  )}. Anticipos Retefuente a favor (135515): ${formatCop(
                    taxDraft.anticipoRetefuenteFavor
                  )}.`,
                }}
              />
            </div>
            <div className="pk-card-body">
              <table className="pk-table">
                <tbody>
                  <tr>
                    <td>
                      <strong>236515</strong> · Honorarios y Consultoría
                    </td>
                    <td className="pk-num">{formatCop(taxDraft.retefuenteHonorarios)}</td>
                  </tr>
                  <tr>
                    <td>
                      <strong>236525</strong> · Servicios Generales
                    </td>
                    <td className="pk-num">{formatCop(taxDraft.retefuenteServicios)}</td>
                  </tr>
                  <tr>
                    <td>
                      <strong>236530</strong> · Arrendamientos
                    </td>
                    <td className="pk-num">{formatCop(taxDraft.retefuenteArrendamientos)}</td>
                  </tr>
                  <tr>
                    <td>
                      <strong>236540</strong> · Compras Generales
                    </td>
                    <td className="pk-num">{formatCop(taxDraft.retefuenteCompras)}</td>
                  </tr>
                  <tr>
                    <td style={{ fontWeight: 800 }}>Total Retefuente Mayorizada (2365)</td>
                    <td className="pk-num" style={{ fontWeight: 900, color: '#0f172a' }}>
                      {formatCop(taxDraft.retefuenteTotalPuc)}
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <strong>236805</strong> · ReteICA Municipal por Pagar
                    </td>
                    <td className="pk-num" style={{ fontWeight: 700, color: 'var(--pk-amber)' }}>
                      {formatCop(taxDraft.reteicaPuc)}
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <strong>135515</strong> · Anticipo Retefuente a Favor (Clientes)
                    </td>
                    <td className="pk-num" style={{ fontWeight: 700, color: 'var(--pk-emerald)' }}>
                      {formatCop(taxDraft.anticipoRetefuenteFavor)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === 'certificados' && (
        <div className="pk-card">
          <div className="pk-card-head">
            <div className="pk-card-title">
              📜 Certificados Consolidados de Retención por Tercero ({certificatesByThirdParty.length})
            </div>
          </div>
          <div className="pk-card-body">
            {certificatesByThirdParty.length === 0 ? (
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
                    {certificatesByThirdParty.map((cert) => (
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
                            payload={{
                              document_type:
                                'CERTIFICADO ANUAL DE RETENCIÓN EN LA FUENTE E ICA (ART. 381 E.T.)',
                              layout_variant: 'carta_membrete',
                              document_number: `CERT-${cert.formattedNit}`,
                              issue_date: todayYM,
                              customer_name: cert.thirdPartyName,
                              customer_nit: cert.formattedNit,
                              payment_method: `Ciudad donde se practicó la retención: ${cert.municipality}`,
                              extra_fields: {
                                'Base Gravable Total': formatCop(cert.totalBase),
                                'Total Retefuente': formatCop(cert.totalRetefuente),
                                'Total ReteICA': formatCop(cert.totalReteica),
                              },
                              items: cert.items.map((it) => ({
                                code: `${it.taxKind}-${it.conceptCode}`,
                                description: `${it.periodYm} · ${it.conceptName} (Base ${formatCop(
                                  it.baseAmount
                                )} · Tarifa ${it.ratePct}%)`,
                                quantity: 1,
                                unit_price: it.retainedAmount,
                                subtotal: it.retainedAmount,
                              })),
                              subtotal: cert.totalRetained,
                              grand_total: cert.totalRetained,
                              notes:
                                'Certificado expedido conforme al Artículo 381 del Estatuto Tributario Nacional. No requiere firma autógrafa según Artículo 10 del Decreto 836 de 1991.',
                            }}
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
      )}

      {subTab === 'validador_nit' && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: 16,
          }}
        >
          <div className="pk-card">
            <div className="pk-card-head">
              <div className="pk-card-title">🔢 Verificador Oficial DIAN Módulo 11 (Pesos Primos)</div>
            </div>
            <div className="pk-card-body pk-stack">
              <div className="pk-field">
                <label>NIT o Cédula a Verificar (con o sin guion DV)</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    className="pk-input"
                    value={singleNitInput}
                    onChange={(e) => setSingleNitInput(e.target.value)}
                    placeholder="Ej: 900123456 o 900123456-8"
                  />
                  <button
                    type="button"
                    className="pk-btn pk-btn-primary"
                    disabled={busy}
                    onClick={async () => {
                      const res = await onValidateNitApi(singleNitInput);
                      setSingleNitResult(res);
                    }}
                  >
                    Verificar DV
                  </button>
                </div>
              </div>

              {singleNitResult && (
                <div
                  style={{
                    padding: 14,
                    borderRadius: 12,
                    border: '1px solid var(--pk-border)',
                    background: singleNitResult.valid ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)',
                  }}
                >
                  <div style={{ fontWeight: 800, fontSize: 15 }}>
                    {singleNitResult.valid ? '✓ ' : '⚠️ '}
                    {singleNitResult.formattedNit || singleNitResult.rawInput}
                  </div>
                  <div style={{ fontSize: 13, marginTop: 4 }}>{singleNitResult.message}</div>
                  {singleNitResult.computedDv && (
                    <div style={{ fontSize: 12, color: 'var(--pk-muted)', marginTop: 4 }}>
                      Base numérica: <strong>{singleNitResult.baseNit}</strong> · Dígito Módulo 11:{' '}
                      <strong>{singleNitResult.computedDv}</strong>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="pk-card">
            <div className="pk-card-head">
              <div className="pk-card-title">
                📋 Cálculo Masivo de DV para Rutero / Exógena ({batchNitRows.length})
              </div>
              <button
                type="button"
                className="pk-btn pk-btn-outline pk-btn-sm"
                onClick={() =>
                  downloadCsvUtf8(
                    'validacion_masiva_nit_modulo11.csv',
                    ['Entrada', 'NIT Base', 'DV Calculado', 'NIT Formateado', 'Estado'],
                    batchNitRows.map((row) => [
                      row.raw,
                      row.baseNit,
                      row.dv,
                      row.formatted,
                      row.valid ? 'VALIDO' : 'REVISAR',
                    ])
                  )
                }
              >
                📥 CSV Lote
              </button>
            </div>
            <div className="pk-card-body pk-stack">
              <div className="pk-field">
                <label>Pega uno o varios NITs separados por salto de línea o coma</label>
                <textarea
                  className="pk-input"
                  rows={4}
                  value={batchNitText}
                  onChange={(e) => setBatchNitText(e.target.value)}
                />
              </div>
              <div className="pk-table-wrap">
                <table className="pk-table">
                  <thead>
                    <tr>
                      <th>Entrada</th>
                      <th>NIT Base</th>
                      <th>DV</th>
                      <th>Formato DIAN</th>
                      <th>Estado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {batchNitRows.map((row, idx) => (
                      <tr key={`${row.raw}-${idx}`}>
                        <td>{row.raw}</td>
                        <td>{row.baseNit}</td>
                        <td>
                          <strong>{row.dv}</strong>
                        </td>
                        <td>{row.formatted}</td>
                        <td>
                          <span
                            className={`pk-badge ${
                              row.valid ? 'pk-badge-emerald' : 'pk-badge-amber'
                            }`}
                          >
                            {row.valid ? 'Válido' : 'Revisar DV'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      <PkModal
        open={modalOpen}
        title="Liquidar y Causar Retención Tributaria (Retefuente / ReteICA)"
        onClose={() => setModalOpen(false)}
        maxWidth={720}
      >
        <form onSubmit={handleSubmitRetention} className="pk-form-grid cols-2">
          <PkAutoCodeInput label="Consecutivo Oficial" value={nextRetentionCode} />
          <div className="pk-field">
            <label>Periodo Fiscal (AAAA-MM) *</label>
            <input
              type="month"
              required
              value={periodYm}
              onChange={(e) => setPeriodYm(e.target.value)}
            />
          </div>

          <div className="pk-col-span-full">
            <PkSimpleSelect
              label="Plantilla de Concepto Tributario y Tarifa *"
              value={presetKey}
              onChange={handleSelectPreset}
              options={RETENTION_CONCEPT_PRESETS.map((p) => ({
                value: p.key,
                label: `[${p.taxKind} · Cpto ${p.conceptCode}] ${p.conceptName}`,
              }))}
            />
          </div>

          {customers.length > 0 && (
            <div className="pk-col-span-full">
              <PkSimpleSelect
                label="Cargar Tercero desde Directorio (Opcional)"
                value={customerId}
                onChange={handleSelectCustomer}
                allowClear
                placeholder="Seleccionar tercero registrado..."
                options={customers.map((c) => ({
                  value: c.id,
                  label: `${c.name} (${c.nit})`,
                }))}
              />
            </div>
          )}

          <div className="pk-field">
            <label>Razón Social o Nombre del Tercero *</label>
            <input
              required
              value={thirdPartyName}
              onChange={(e) => setThirdPartyName(e.target.value)}
              placeholder="Ej: Consultores Tributarios S.A.S."
            />
          </div>

          <div className="pk-field">
            <label>
              NIT / Documento *{' '}
              {liveNitPreview.dv && (
                <span style={{ color: 'var(--pk-emerald)', fontWeight: 700 }}>
                  (DV Módulo 11: -{liveNitPreview.dv})
                </span>
              )}
            </label>
            <input
              required
              value={thirdPartyNit}
              onChange={(e) => setThirdPartyNit(e.target.value)}
              placeholder="Ej: 900456789"
            />
          </div>

          <PkSimpleSelect
            label="Municipio DANE DIVIPOLA *"
            value={daneCode}
            onChange={setDaneCode}
            searchable
            options={daneMunicipalities.map((m) => ({
              value: m.code,
              label: `${m.code} — ${m.name} (${m.department})`,
            }))}
          />

          <div className="pk-field">
            <label>Tarifa Aplicada (%) *</label>
            <input
              type="number"
              step="0.001"
              min="0.01"
              max="100"
              required
              value={ratePct}
              onChange={(e) => setRatePct(e.target.value)}
            />
          </div>

          <div className="pk-field">
            <label>Base Gravable sujeta a Retención (COP) *</label>
            <input
              type="number"
              step="1"
              min="1"
              required
              value={baseAmount}
              onChange={(e) => setBaseAmount(e.target.value)}
              placeholder="Ej: 2500000"
            />
          </div>

          <div className="pk-field">
            <label>Valor Retenido Calculado</label>
            <input readOnly value={formatCop(liveRetainedAmount)} />
          </div>

          <div className="pk-field pk-col-span-full">
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={autoPostPuc}
                onChange={(e) => setAutoPostPuc(e.target.checked)}
              />
              <span>
                Causar automáticamente asiento compuesto en el PUC (Gasto Débito vs Pasivo Retención 2365/2368 y Cuenta por Pagar 2335)
              </span>
            </label>
          </div>

          <div className="pk-form-actions">
            <button
              type="button"
              className="pk-btn pk-btn-outline"
              onClick={() => setModalOpen(false)}
            >
              Cancelar
            </button>
            <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
              Guardar Retención
            </button>
          </div>
        </form>
      </PkModal>
    </div>
  );
};

interface ExogenaAndUgppProps {
  exogenaDraft: ExogenaPackageDraft;
  defaultSmmlv: number;
  employees: RemoteEmployee[];
  accounts: PucAccount[];
  busy: boolean;
  onRefresh: () => void;
  onRunUgppAudit: (payload: {
    periodYm: string;
    smmlv: number;
    applyArt114Exon: boolean;
    workingHoursLaw: number;
    employees: Array<{
      employeeName: string;
      docNumber: string;
      baseSalary: number;
      salaryExtras: number;
      nonSalaryPay: number;
    }>;
  }) => Promise<UgppAuditResult>;
  onPostSuggestedPayrollVoucher: (
    result: UgppAuditResult,
    accounts: PucAccount[]
  ) => Promise<void>;
  onSaveWorkingPaper: (payload: {
    paperType: string;
    title: string;
    periodYm: string;
    thirdPartyNit: string;
    summaryValue: number;
    verdict: string;
    payload: Record<string, unknown>;
  }) => Promise<void>;
}

function makeUgppRow(
  employeeName = '',
  docNumber = '',
  baseSalary = '2000000',
  salaryExtras = '0',
  nonSalaryPay = '1500000'
): UgppEmployeeRowInput {
  return {
    rowId: `emp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    employeeName,
    docNumber,
    baseSalary,
    salaryExtras,
    nonSalaryPay,
  };
}

export const ExogenaAndUgppSection: React.FC<ExogenaAndUgppProps> = ({
  exogenaDraft,
  defaultSmmlv,
  employees,
  accounts,
  busy,
  onRefresh,
  onRunUgppAudit,
  onPostSuggestedPayrollVoucher,
  onSaveWorkingPaper,
}) => {
  const todayYM = new Date().toISOString().slice(0, 7);
  const [subTab, setSubTab] = useState<'formato_1001' | 'formato_1007' | 'ugpp'>('formato_1001');
  const [periodYm, setPeriodYm] = useState(todayYM);
  const [smmlv, setSmmlv] = useState(String(defaultSmmlv || 1423500));
  const [workingHoursLaw, setWorkingHoursLaw] = useState('210');
  const [applyArt114Exon, setApplyArt114Exon] = useState(true);
  const [ugppRows, setUgppRows] = useState<UgppEmployeeRowInput[]>(() => [
    makeUgppRow('Analista Senior Operaciones', '1020456789', '2800000', '200000', '2400000'),
    makeUgppRow('Coordinador Administrativo', '79845123', '3500000', '0', '1000000'),
  ]);
  const [ugppResult, setUgppResult] = useState<UgppAuditResult | null>(null);

  const handleImportFromNomina = () => {
    const activeEmps = employees.filter((e) => e.active !== false);
    if (activeEmps.length === 0) return;
    setUgppRows(
      activeEmps.map((emp) =>
        makeUgppRow(emp.name, emp.docNumber, String(Math.round(emp.baseSalary || defaultSmmlv)), '0', '0')
      )
    );
  };

  const handleUpdateRow = (
    rowId: string,
    field: keyof Omit<UgppEmployeeRowInput, 'rowId'>,
    val: string
  ) => {
    setUgppRows((prev) => prev.map((r) => (r.rowId === rowId ? { ...r, [field]: val } : r)));
  };

  const handleExecuteUgpp = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await onRunUgppAudit({
      periodYm,
      smmlv: Number(smmlv || defaultSmmlv || 1423500),
      applyArt114Exon,
      workingHoursLaw: Number(workingHoursLaw || 210),
      employees: ugppRows.map((r) => ({
        employeeName: r.employeeName.trim() || 'Colaborador',
        docNumber: r.docNumber.trim() || '000000',
        baseSalary: Number(r.baseSalary || 0),
        salaryExtras: Number(r.salaryExtras || 0),
        nonSalaryPay: Number(r.nonSalaryPay || 0),
      })),
    });
    setUgppResult(res);
  };

  const exportExogena1001Csv = () => {
    downloadCsvUtf8(
      'prevalidador_exogena_formato_1001.csv',
      [
        'Concepto',
        'Tipo Doc',
        'NIT Informado',
        'DV',
        'Razón Social / Tercero',
        'Código DANE',
        'Municipio',
        'Pago o Abono Deducible',
        'Retefuente Practicada',
        'ReteICA Practicado',
        'Estado Auditoría DIAN',
      ],
      exogenaDraft.format1001.map((r) => [
        r.conceptCode,
        r.docType,
        r.thirdPartyNit,
        r.nitDv,
        r.thirdPartyName,
        r.daneCode,
        r.municipality,
        r.grossAmount,
        r.retainedFuente,
        r.retainedIca,
        r.auditAlert || 'CONFORME',
      ])
    );
  };

  const exportExogena1007Csv = () => {
    downloadCsvUtf8(
      'prevalidador_exogena_formato_1007.csv',
      [
        'Concepto',
        'Tipo Doc',
        'NIT Tercero',
        'DV',
        'Razón Social / Cliente',
        'Ingresos Brutos Recibidos',
        'Alerta Auditoría',
      ],
      exogenaDraft.format1007.map((r) => [
        r.conceptCode,
        r.docType,
        r.thirdPartyNit,
        r.nitDv,
        r.thirdPartyName,
        r.grossAmount,
        r.auditAlert || 'CONFORME',
      ])
    );
  };

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Pre-Auditor Exógena DIAN y Fiscalización UGPP"
        liveLabel="Ley 1393 · Art. 771-2 E.T."
        subtitle="Cruza terceros, dígitos de verificación y topes de costos deducibles para Formatos 1001/1007 y audita el tope salarial del 40% ante la UGPP."
        pills={[
          {
            key: 'formato_1001',
            label: '📑 Formato 1001 (Pagos y Retenciones)',
            count: exogenaDraft.format1001.length,
          },
          {
            key: 'formato_1007',
            label: '📈 Formato 1007 (Ingresos Brutos)',
            count: exogenaDraft.format1007.length,
          },
          { key: 'ugpp', label: '🛡️ Auditor Nómina UGPP (Tope 40%)' },
        ]}
        activePill={subTab}
        onPillChange={(k) => setSubTab(k as 'formato_1001' | 'formato_1007' | 'ugpp')}
        extraActions={
          <button type="button" className="pk-btn pk-btn-outline" onClick={onRefresh}>
            ↻ Recalcular Cruces
          </button>
        }
      />

      <PkKpiRow
        items={[
          {
            label: 'Pagos Acumulados F. 1001',
            value: formatCop(exogenaDraft.total1001Pagos),
            color: 'var(--pk-primary)',
          },
          {
            label: 'Retenciones Cruzadas F. 1001',
            value: formatCop(exogenaDraft.total1001Ret),
            color: 'var(--pk-emerald)',
          },
          {
            label: 'Ingresos Brutos F. 1007',
            value: formatCop(exogenaDraft.total1007Ing),
            color: '#0f172a',
          },
          {
            label: 'Hallazgos Preventivos Exógena',
            value: String(exogenaDraft.alertsCount),
            color: exogenaDraft.alertsCount > 0 ? 'var(--pk-amber)' : 'var(--pk-emerald)',
          },
        ]}
      />

      {subTab === 'formato_1001' && (
        <div className="pk-card">
          <div className="pk-card-head">
            <div className="pk-card-title">
              📑 Pre-Validador Formato 1001 — Pagos en Cuenta y Retenciones Practicadas
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={exportExogena1001Csv}>
                📥 CSV Prevalidador 1001
              </button>
              <button
                type="button"
                className="pk-btn pk-btn-primary pk-btn-sm"
                disabled={busy}
                onClick={() =>
                  void onSaveWorkingPaper({
                    paperType: 'EXOGENA_1001',
                    title: `Pre-Auditoría Exógena Formato 1001 (${exogenaDraft.format1001.length} registros)`,
                    periodYm: todayYM,
                    thirdPartyNit: 'DIAN-1001',
                    summaryValue: exogenaDraft.total1001Pagos,
                    verdict:
                      exogenaDraft.alertsCount === 0
                        ? 'SIN HALLAZGOS DE NIT NI CUANTÍAS GENÉRICAS'
                        : `${exogenaDraft.alertsCount} ALERTA(S) POR SUBSANAR ANTES DE GENERAR XML`,
                    payload: {
                      totalPagos1001: exogenaDraft.total1001Pagos,
                      totalRetenciones1001: exogenaDraft.total1001Ret,
                      registros1001: exogenaDraft.format1001.length,
                      hallazgos: exogenaDraft.alertsCount,
                    },
                  })
                }
              >
                💾 Guardar Papel de Trabajo
              </button>
            </div>
          </div>
          <div className="pk-card-body">
            {exogenaDraft.format1001.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 36, color: 'var(--pk-muted)' }}>
                Aún no hay movimientos de costos, gastos (clases 5/6) o retenciones para consolidar el Formato 1001.
              </div>
            ) : (
              <div className="pk-table-wrap">
                <table className="pk-table">
                  <thead>
                    <tr>
                      <th>Concepto</th>
                      <th>TD</th>
                      <th>NIT-DV</th>
                      <th>Tercero Informado</th>
                      <th>DANE</th>
                      <th className="pk-num">Pago / Abono</th>
                      <th className="pk-num">Retefuente</th>
                      <th className="pk-num">ReteICA</th>
                      <th>Dictamen Pre-Auditor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {exogenaDraft.format1001.map((row, idx) => (
                      <tr key={`${row.conceptCode}-${row.thirdPartyNit}-${idx}`}>
                        <td>
                          <strong>{row.conceptCode}</strong> · {row.conceptName}
                        </td>
                        <td>{row.docType}</td>
                        <td>
                          {row.thirdPartyNit}
                          {row.nitDv ? `-${row.nitDv}` : ''}
                        </td>
                        <td style={{ fontWeight: 700 }}>{row.thirdPartyName}</td>
                        <td>
                          {row.daneCode} · {row.municipality}
                        </td>
                        <td className="pk-num" style={{ fontWeight: 700 }}>
                          {formatCop(row.grossAmount)}
                        </td>
                        <td className="pk-num">{formatCop(row.retainedFuente)}</td>
                        <td className="pk-num">{formatCop(row.retainedIca)}</td>
                        <td>
                          {row.auditAlert ? (
                            <span className="pk-badge pk-badge-amber">⚠️ {row.auditAlert}</span>
                          ) : (
                            <span className="pk-badge pk-badge-emerald">✓ NIT y DV Conformes</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'formato_1007' && (
        <div className="pk-card">
          <div className="pk-card-head">
            <div className="pk-card-title">
              📈 Pre-Validador Formato 1007 — Ingresos Brutos Propios Recibidos
            </div>
            <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={exportExogena1007Csv}>
              📥 CSV Prevalidador 1007
            </button>
          </div>
          <div className="pk-card-body">
            {exogenaDraft.format1007.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 36, color: 'var(--pk-muted)' }}>
                No se registran movimientos créditos en cuentas de ingreso (Clase 4) para el Formato 1007.
              </div>
            ) : (
              <div className="pk-table-wrap">
                <table className="pk-table">
                  <thead>
                    <tr>
                      <th>Concepto</th>
                      <th>Tipo Doc</th>
                      <th>NIT-DV</th>
                      <th>Cliente / Tercero</th>
                      <th className="pk-num">Ingreso Bruto Acumulado</th>
                      <th>Validación Tercero</th>
                    </tr>
                  </thead>
                  <tbody>
                    {exogenaDraft.format1007.map((row, idx) => (
                      <tr key={`${row.thirdPartyNit}-${idx}`}>
                        <td>
                          <strong>{row.conceptCode}</strong> · {row.conceptName}
                        </td>
                        <td>{row.docType}</td>
                        <td>
                          {row.thirdPartyNit}
                          {row.nitDv ? `-${row.nitDv}` : ''}
                        </td>
                        <td style={{ fontWeight: 700 }}>{row.thirdPartyName}</td>
                        <td className="pk-num" style={{ fontWeight: 800 }}>
                          {formatCop(row.grossAmount)}
                        </td>
                        <td>
                          {row.auditAlert ? (
                            <span className="pk-badge pk-badge-amber">⚠️ {row.auditAlert}</span>
                          ) : (
                            <span className="pk-badge pk-badge-emerald">✓ Conforme</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'ugpp' && (
        <div className="pk-stack">
          <div className="pk-card">
            <div className="pk-card-head">
              <div className="pk-card-title">
                🛡️ Simulador y Auditor Forense UGPP — Ley 1393 Art. 30 (Tope 40% No Salarial)
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {employees.length > 0 && (
                  <button
                    type="button"
                    className="pk-btn pk-btn-outline pk-btn-sm"
                    onClick={handleImportFromNomina}
                  >
                    👔 Importar Empleados de Nómina ({employees.length})
                  </button>
                )}
                <button
                  type="button"
                  className="pk-btn pk-btn-outline pk-btn-sm"
                  onClick={() => setUgppRows((prev) => [...prev, makeUgppRow()])}
                >
                  + Agregar Fila
                </button>
              </div>
            </div>
            <div className="pk-card-body">
              <form onSubmit={handleExecuteUgpp} className="pk-stack">
                <div className="pk-form-grid cols-4">
                  <div className="pk-field">
                    <label>Periodo Nómina (AAAA-MM)</label>
                    <input
                      type="month"
                      value={periodYm}
                      onChange={(e) => setPeriodYm(e.target.value)}
                    />
                  </div>
                  <div className="pk-field">
                    <label>SMMLV Vigente (COP)</label>
                    <input
                      type="number"
                      min="1"
                      value={smmlv}
                      onChange={(e) => setSmmlv(e.target.value)}
                    />
                  </div>
                  <PkSimpleSelect
                    label="Jornada Mensual Ley 2101"
                    value={workingHoursLaw}
                    onChange={setWorkingHoursLaw}
                    options={[
                      { value: '220', label: '220 horas/mes (44h semanales)' },
                      { value: '210', label: '210 horas/mes (42h semanales)' },
                      { value: '230', label: '230 horas/mes (46h semanales)' },
                    ]}
                  />
                  <div className="pk-field" style={{ justifyContent: 'flex-end' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                      <input
                        type="checkbox"
                        checked={applyArt114Exon}
                        onChange={(e) => setApplyArt114Exon(e.target.checked)}
                      />
                      <span>Exoneración Art. 114-1 E.T. (&lt; 10 SMMLV)</span>
                    </label>
                  </div>
                </div>

                <div className="pk-table-wrap">
                  <table className="pk-table">
                    <thead>
                      <tr>
                        <th>Colaborador</th>
                        <th>Documento</th>
                        <th>Salario Básico</th>
                        <th>Extras / Comisiones</th>
                        <th>Pagos No Salariales</th>
                        <th>Quitar</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ugppRows.map((row) => (
                        <tr key={row.rowId}>
                          <td>
                            <input
                              className="pk-input"
                              value={row.employeeName}
                              onChange={(e) =>
                                handleUpdateRow(row.rowId, 'employeeName', e.target.value)
                              }
                              placeholder="Nombre completo"
                            />
                          </td>
                          <td>
                            <input
                              className="pk-input"
                              value={row.docNumber}
                              onChange={(e) =>
                                handleUpdateRow(row.rowId, 'docNumber', e.target.value)
                              }
                              placeholder="CC / NIT"
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              min="0"
                              className="pk-input"
                              value={row.baseSalary}
                              onChange={(e) =>
                                handleUpdateRow(row.rowId, 'baseSalary', e.target.value)
                              }
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              min="0"
                              className="pk-input"
                              value={row.salaryExtras}
                              onChange={(e) =>
                                handleUpdateRow(row.rowId, 'salaryExtras', e.target.value)
                              }
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              min="0"
                              className="pk-input"
                              value={row.nonSalaryPay}
                              onChange={(e) =>
                                handleUpdateRow(row.rowId, 'nonSalaryPay', e.target.value)
                              }
                            />
                          </td>
                          <td>
                            <button
                              type="button"
                              className="pk-btn pk-btn-outline pk-btn-sm"
                              disabled={ugppRows.length <= 1}
                              onClick={() =>
                                setUgppRows((prev) => prev.filter((r) => r.rowId !== row.rowId))
                              }
                            >
                              ✕
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
                    🛡️ Ejecutar Auditoría Forense UGPP
                  </button>
                </div>
              </form>
            </div>
          </div>

          {ugppResult && (
            <div className="pk-card">
              <div className="pk-card-head">
                <div className="pk-card-title">
                  📊 Dictamen UGPP Periodo {ugppResult.periodYm} — Excesos Tope 40%:{' '}
                  {ugppResult.excessAlertsCount} colaborador(es)
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="pk-btn pk-btn-outline pk-btn-sm"
                    disabled={busy}
                    onClick={() =>
                      void onSaveWorkingPaper({
                        paperType: 'AUDITORIA_UGPP',
                        title: `Auditoría Nómina UGPP Ley 1393 (${ugppResult.employeesCount} empleados)`,
                        periodYm: ugppResult.periodYm || periodYm,
                        thirdPartyNit: 'UGPP-NOMINA',
                        summaryValue: ugppResult.totalAdjustedIbc,
                        verdict:
                          ugppResult.excessAlertsCount > 0
                            ? `${ugppResult.excessAlertsCount} EXCESO(S) SOBRE TOPE 40% (+${formatCop(
                                ugppResult.totalExcessIbc
                              )} IBC)`
                            : 'NÓMINA CONFORME AL TOPE 40% LEY 1393',
                        payload: {
                          totalSalarial: ugppResult.totalSalary,
                          totalNoSalarial: ugppResult.totalNonSalary,
                          excesoTope40: ugppResult.totalExcessIbc,
                          ibcAjustadoTotal: ugppResult.totalAdjustedIbc,
                          aportesEmpleadorEstimados: ugppResult.totalEmployerContrib,
                        },
                      })
                    }
                  >
                    💾 Guardar Papel UGPP
                  </button>
                  <button
                    type="button"
                    className="pk-btn pk-btn-primary pk-btn-sm"
                    disabled={busy || ugppResult.suggestedVoucher.length === 0}
                    onClick={() => void onPostSuggestedPayrollVoucher(ugppResult, accounts)}
                  >
                    📘 Causar Nómina Auditada en PUC
                  </button>
                </div>
              </div>
              <div className="pk-card-body pk-stack">
                <PkKpiRow
                  items={[
                    {
                      label: 'Total Devengado Salarial',
                      value: formatCop(ugppResult.totalSalary),
                      color: '#0f172a',
                    },
                    {
                      label: 'Exceso > 40% Sumado al IBC',
                      value: formatCop(ugppResult.totalExcessIbc),
                      color:
                        ugppResult.totalExcessIbc > 0 ? 'var(--pk-rose)' : 'var(--pk-emerald)',
                    },
                    {
                      label: 'IBC Total Ajustado PILA',
                      value: formatCop(ugppResult.totalAdjustedIbc),
                      color: 'var(--pk-primary)',
                    },
                    {
                      label: 'Aportes Empleador Estimados',
                      value: formatCop(ugppResult.totalEmployerContrib),
                      color: 'var(--pk-amber)',
                    },
                  ]}
                />

                <div className="pk-table-wrap">
                  <table className="pk-table">
                    <thead>
                      <tr>
                        <th>Colaborador</th>
                        <th className="pk-num">Salarial</th>
                        <th className="pk-num">No Salarial (%)</th>
                        <th className="pk-num">Tope 40%</th>
                        <th className="pk-num">Exceso UGPP</th>
                        <th className="pk-num">IBC Ajustado</th>
                        <th className="pk-num">Valor Hora</th>
                        <th className="pk-num">Aporte Empleador</th>
                        <th>Dictamen</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ugppResult.rows.map((r, idx) => (
                        <tr key={`${r.docNumber}-${idx}`}>
                          <td>
                            <div style={{ fontWeight: 700 }}>{r.employeeName}</div>
                            <div style={{ fontSize: 12, color: 'var(--pk-muted)' }}>
                              {r.docNumber} · {r.exoneratedArt114 ? 'Exonerado 114-1' : 'Pleno'}
                            </div>
                          </td>
                          <td className="pk-num">{formatCop(r.salaryTotal)}</td>
                          <td className="pk-num">
                            {formatCop(r.nonSalaryPay)} ({r.nonSalaryPct}%)
                          </td>
                          <td className="pk-num">{formatCop(r.cap40Amount)}</td>
                          <td
                            className="pk-num"
                            style={{
                              fontWeight: 800,
                              color: r.excessOver40 > 0 ? 'var(--pk-rose)' : 'var(--pk-emerald)',
                            }}
                          >
                            {formatCop(r.excessOver40)}
                          </td>
                          <td className="pk-num" style={{ fontWeight: 700 }}>
                            {formatCop(r.adjustedIbc)}
                          </td>
                          <td className="pk-num">{formatCop(r.hourlyValueLaw2101)}</td>
                          <td className="pk-num">{formatCop(r.employerContribEst)}</td>
                          <td>
                            <span
                              className={`pk-badge ${
                                r.excessOver40 > 0 ? 'pk-badge-amber' : 'pk-badge-emerald'
                              }`}
                            >
                              {r.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface TaxPlanningAndSanctionsProps {
  defaultUvt: number;
  financialSummary: FinancialStatementsSummary;
  workingPapers: WorkingPaper[];
  busy: boolean;
  onSimulateRst: (payload: {
    activityGroup: string;
    annualGrossIncome: number;
    annualCostsAndExpenses: number;
    annualEmployerPension: number;
    icaRatePerMil: number;
    uvtValue: number;
  }) => Promise<RstSimulationResult>;
  onCalculateSanction: (payload: {
    sanctionType: string;
    taxAmountDue: number;
    grossIncomeFallback: number;
    monthsLate: number;
    art640Factor: number;
    uvtValue: number;
  }) => Promise<SanctionCalcResult>;
  onSaveWorkingPaper: (payload: {
    paperType: string;
    title: string;
    periodYm: string;
    thirdPartyNit: string;
    summaryValue: number;
    verdict: string;
    payload: Record<string, unknown>;
  }) => Promise<void>;
}

export const TaxPlanningAndSanctionsSection: React.FC<TaxPlanningAndSanctionsProps> = ({
  defaultUvt,
  financialSummary,
  workingPapers,
  busy,
  onSimulateRst,
  onCalculateSanction,
  onSaveWorkingPaper,
}) => {
  const todayYM = new Date().toISOString().slice(0, 7);
  const [subTab, setSubTab] = useState<'rst' | 'sanciones' | 'papeles'>('rst');

  const [activityGroup, setActivityGroup] = useState('GRUPO_2');
  const [annualGrossIncome, setAnnualGrossIncome] = useState('420000000');
  const [annualCostsAndExpenses, setAnnualCostsAndExpenses] = useState('260000000');
  const [annualEmployerPension, setAnnualEmployerPension] = useState('8400000');
  const [icaRatePerMil, setIcaRatePerMil] = useState('9.66');
  const [uvtValue, setUvtValue] = useState(String(defaultUvt || 49799));
  const [rstResult, setRstResult] = useState<RstSimulationResult | null>(null);

  const [sanctionType, setSanctionType] = useState('EXTEMPORANEIDAD_VOLUNTARIA');
  const [taxAmountDue, setTaxAmountDue] = useState('18500000');
  const [grossIncomeFallback, setGrossIncomeFallback] = useState('0');
  const [monthsLate, setMonthsLate] = useState('3');
  const [art640Factor, setArt640Factor] = useState('0.5');
  const [sanctionResult, setSanctionResult] = useState<SanctionCalcResult | null>(null);

  const [paperSearch, setPaperSearch] = useState('');
  const [selectedPaper, setSelectedPaper] = useState<WorkingPaper | null>(null);

  const handleLoadFromAccounting = () => {
    if (financialSummary.totalRevenue > 0) {
      setAnnualGrossIncome(String(Math.round(financialSummary.totalRevenue)));
      setAnnualCostsAndExpenses(
        String(Math.round(financialSummary.totalCosts + financialSummary.totalExpenses))
      );
    }
  };

  const handleRunRst = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await onSimulateRst({
      activityGroup,
      annualGrossIncome: Number(annualGrossIncome || 0),
      annualCostsAndExpenses: Number(annualCostsAndExpenses || 0),
      annualEmployerPension: Number(annualEmployerPension || 0),
      icaRatePerMil: Number(icaRatePerMil || 9.66),
      uvtValue: Number(uvtValue || defaultUvt || 49799),
    });
    setRstResult(res);
  };

  const handleRunSanction = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await onCalculateSanction({
      sanctionType,
      taxAmountDue: Number(taxAmountDue || 0),
      grossIncomeFallback: Number(grossIncomeFallback || 0),
      monthsLate: Number(monthsLate || 1),
      art640Factor: Number(art640Factor || 1),
      uvtValue: Number(uvtValue || defaultUvt || 49799),
    });
    setSanctionResult(res);
  };

  const filteredPapers = useMemo(() => {
    const q = paperSearch.trim().toLowerCase();
    if (!q) return workingPapers;
    return workingPapers.filter(
      (w) =>
        w.code.toLowerCase().includes(q) ||
        w.title.toLowerCase().includes(q) ||
        w.paperType.toLowerCase().includes(q) ||
        w.verdict.toLowerCase().includes(q)
    );
  }, [workingPapers, paperSearch]);

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Planeación Tributaria RST, Sanciones DIAN y Papeles de Trabajo"
        liveLabel={`UVT Base ${formatCop(Number(uvtValue || defaultUvt || 49799))}`}
        subtitle="Simulación comparativa Régimen Ordinario (35% + ICA) vs Régimen Simple (Ley 2277), liquidador sancionatorio Art. 640–644 E.T. y archivo auditable."
        pills={[
          { key: 'rst', label: '⚖️ Comparador Ordinario vs RST' },
          { key: 'sanciones', label: '🧮 Liquidador Sanciones DIAN (Form. 490)' },
          {
            key: 'papeles',
            label: '🗂️ Expediente Papeles de Trabajo',
            count: workingPapers.length,
          },
        ]}
        activePill={subTab}
        onPillChange={(k) => setSubTab(k as 'rst' | 'sanciones' | 'papeles')}
      />

      {subTab === 'rst' && (
        <div className="pk-stack">
          <div className="pk-card">
            <div className="pk-card-head">
              <div className="pk-card-title">
                ⚖️ Planeación Anual: Régimen Ordinario de Renta (35% + ICA) vs Régimen Simple (RST)
              </div>
              {financialSummary.totalRevenue > 0 && (
                <button
                  type="button"
                  className="pk-btn pk-btn-outline pk-btn-sm"
                  onClick={handleLoadFromAccounting}
                >
                  📘 Traer Ingresos y Costos del PUC
                </button>
              )}
            </div>
            <div className="pk-card-body">
              <form onSubmit={handleRunRst} className="pk-form-grid cols-3">
                <PkSimpleSelect
                  label="Grupo de Actividad Económica RST (Ley 2277)"
                  value={activityGroup}
                  onChange={setActivityGroup}
                  options={[
                    {
                      value: 'GRUPO_1',
                      label: 'Grupo 1 — Tiendas pequeñas, minimercados y peluquería',
                    },
                    {
                      value: 'GRUPO_2',
                      label: 'Grupo 2 — Comercio mayor/menor, servicios técnicos e industria',
                    },
                    {
                      value: 'GRUPO_3',
                      label: 'Grupo 3 — Servicios profesionales y consultoría (Tope 12.000 UVT)',
                    },
                    {
                      value: 'GRUPO_4',
                      label: 'Grupo 4 — Expendio de comidas, bebidas y transporte',
                    },
                  ]}
                />
                <div className="pk-field">
                  <label>Ingresos Brutos Anuales (COP) *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={annualGrossIncome}
                    onChange={(e) => setAnnualGrossIncome(e.target.value)}
                  />
                </div>
                <div className="pk-field">
                  <label>Costos y Gastos Deducibles Anuales (COP)</label>
                  <input
                    type="number"
                    min="0"
                    value={annualCostsAndExpenses}
                    onChange={(e) => setAnnualCostsAndExpenses(e.target.value)}
                  />
                </div>
                <div className="pk-field">
                  <label>Aportes Empleador a Pensión Anuales (Descuento RST)</label>
                  <input
                    type="number"
                    min="0"
                    value={annualEmployerPension}
                    onChange={(e) => setAnnualEmployerPension(e.target.value)}
                  />
                </div>
                <div className="pk-field">
                  <label>Tarifa Municipal ICA (por mil ‰)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.1"
                    value={icaRatePerMil}
                    onChange={(e) => setIcaRatePerMil(e.target.value)}
                  />
                </div>
                <div className="pk-field">
                  <label>Valor UVT Vigente (COP)</label>
                  <input
                    type="number"
                    min="1"
                    value={uvtValue}
                    onChange={(e) => setUvtValue(e.target.value)}
                  />
                </div>
                <div className="pk-form-actions pk-col-span-full">
                  <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
                    ⚖️ Simular Carga Tributaria Comparada
                  </button>
                </div>
              </form>
            </div>
          </div>

          {rstResult && (
            <div className="pk-card">
              <div className="pk-card-head">
                <div className="pk-card-title">
                  🏛️ Dictamen Recomendado: {rstResult.recommendedRegime} ({rstResult.grossIncomeUvt}{' '}
                  UVT)
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="pk-btn pk-btn-outline pk-btn-sm"
                    disabled={busy}
                    onClick={() =>
                      void onSaveWorkingPaper({
                        paperType: 'PLANEACION_RST',
                        title: `Comparativo Ordinario vs RST (${rstResult.activityGroup})`,
                        periodYm: todayYM,
                        thirdPartyNit: 'PLANEACION',
                        summaryValue: Math.abs(rstResult.annualSavingsWithRst),
                        verdict: `${rstResult.recommendedRegime} · Diferencia anual ${formatCop(
                          rstResult.annualSavingsWithRst
                        )}`,
                        payload: { ...rstResult },
                      })
                    }
                  >
                    💾 Guardar Papel RST
                  </button>
                  <PkPrintButton
                    label="🖨️ Imprimir Estudio"
                    variant="primary"
                    hide80mm
                    payload={{
                      document_type: 'ESTUDIO DE PLANEACIÓN TRIBUTARIA (ORDINARIO VS RST)',
                      layout_variant: 'carta_membrete',
                      document_number: `RST-${todayYM}`,
                      issue_date: todayYM,
                      customer_name: `Grupo Actividad ${rstResult.activityGroup} (${rstResult.grossIncomeUvt} UVT)`,
                      customer_nit: `UVT ${formatCop(rstResult.uvtValue)}`,
                      payment_method: `Régimen Recomendado: ${rstResult.recommendedRegime}`,
                      items: [
                        {
                          code: 'ORD-35',
                          description: `Régimen Ordinario (Renta 35% ${formatCop(
                            rstResult.ordinaryIncomeTax35
                          )} + ICA ${formatCop(rstResult.ordinaryIcaTax)} · Tasa efectiva ${
                            rstResult.ordinaryEffectivePct
                          }%)`,
                          quantity: 1,
                          unit_price: rstResult.ordinaryTotalTax,
                          subtotal: rstResult.ordinaryTotalTax,
                        },
                        {
                          code: 'RST-2277',
                          description: rstResult.eligibleForRst
                            ? `Régimen Simple (${rstResult.rstAppliedRatePct}% bruto menos descuento pensión ${formatCop(
                                rstResult.rstPensionDiscount
                              )} · Tasa efectiva ${rstResult.rstEffectivePct}%)`
                            : `No elegible en RST: ${rstResult.ineligibilityReason}`,
                          quantity: 1,
                          unit_price: rstResult.rstNetTax,
                          subtotal: rstResult.rstNetTax,
                        },
                      ],
                      subtotal: rstResult.ordinaryTotalTax,
                      grand_total:
                        rstResult.recommendedRegime.includes('SIMPLE')
                          ? rstResult.rstNetTax
                          : rstResult.ordinaryTotalTax,
                      notes: rstResult.recommendationExplanation,
                    }}
                  />
                </div>
              </div>
              <div className="pk-card-body pk-stack">
                <PkKpiRow
                  items={[
                    {
                      label: 'Carga Total Régimen Ordinario',
                      value: `${formatCop(rstResult.ordinaryTotalTax)} (${rstResult.ordinaryEffectivePct}%)`,
                      color: '#0f172a',
                    },
                    {
                      label: 'Carga Neta Régimen Simple (RST)',
                      value: rstResult.eligibleForRst
                        ? `${formatCop(rstResult.rstNetTax)} (${rstResult.rstEffectivePct}%)`
                        : 'No Elegible',
                      color: 'var(--pk-primary)',
                    },
                    {
                      label: 'Descuento Pensión en RST',
                      value: formatCop(rstResult.rstPensionDiscount),
                      color: 'var(--pk-emerald)',
                    },
                    {
                      label:
                        rstResult.annualSavingsWithRst >= 0
                          ? 'Ahorro Anual con RST'
                          : 'Sobrecosto en RST',
                      value: formatCop(Math.abs(rstResult.annualSavingsWithRst)),
                      color:
                        rstResult.annualSavingsWithRst > 0
                          ? 'var(--pk-emerald)'
                          : 'var(--pk-amber)',
                    },
                  ]}
                />
                <div
                  style={{
                    padding: 14,
                    borderRadius: 12,
                    border: '1px solid var(--pk-border)',
                    background: 'rgba(2,132,199,0.06)',
                    fontSize: 13.5,
                  }}
                >
                  <strong>Conclusión Técnica:</strong> {rstResult.recommendationExplanation}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'sanciones' && (
        <div className="pk-stack">
          <div className="pk-card">
            <div className="pk-card-head">
              <div className="pk-card-title">
                🧮 Liquidador Forense de Sanciones DIAN (Art. 640, 641, 642 y 644 E.T. + Sanción Mínima 10 UVT)
              </div>
            </div>
            <div className="pk-card-body">
              <form onSubmit={handleRunSanction} className="pk-form-grid cols-3">
                <PkSimpleSelect
                  label="Conducta Sancionable Estatuto Tributario"
                  value={sanctionType}
                  onChange={setSanctionType}
                  options={[
                    {
                      value: 'EXTEMPORANEIDAD_VOLUNTARIA',
                      label: 'Art. 641 — Extemporaneidad voluntaria (5% por mes o fracción)',
                    },
                    {
                      value: 'EXTEMPORANEIDAD_EMPLAZAMIENTO',
                      label: 'Art. 642 — Extemporaneidad tras emplazamiento (10% por mes)',
                    },
                    {
                      value: 'CORRECCION_VOLUNTARIA',
                      label: 'Art. 644 Num. 1 — Corrección voluntaria (10% mayor impuesto)',
                    },
                    {
                      value: 'CORRECCION_EMPLAZAMIENTO',
                      label: 'Art. 644 Num. 2 — Corrección tras emplazamiento (20%)',
                    },
                  ]}
                />
                <div className="pk-field">
                  <label>Impuesto a Cargo o Mayor Valor Declarado (COP)</label>
                  <input
                    type="number"
                    min="0"
                    value={taxAmountDue}
                    onChange={(e) => setTaxAmountDue(e.target.value)}
                  />
                </div>
                <div className="pk-field">
                  <label>Ingresos Brutos Periodo (si Impuesto a Cargo = $0)</label>
                  <input
                    type="number"
                    min="0"
                    value={grossIncomeFallback}
                    onChange={(e) => setGrossIncomeFallback(e.target.value)}
                  />
                </div>
                <div className="pk-field">
                  <label>Meses o Fracción de Mes de Retraso</label>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    value={monthsLate}
                    onChange={(e) => setMonthsLate(e.target.value)}
                  />
                </div>
                <PkSimpleSelect
                  label="Gradualidad y Favorabilidad Art. 640 E.T."
                  value={art640Factor}
                  onChange={setArt640Factor}
                  options={[
                    {
                      value: '0.5',
                      label: 'Reducción al 50% (Sin reincidencia en 2 años y voluntaria)',
                    },
                    {
                      value: '0.75',
                      label: 'Reducción al 75% (Sin reincidencia en 1 año o tras pliego)',
                    },
                    { value: '1', label: '100% Sin reducción Art. 640 E.T.' },
                  ]}
                />
                <div className="pk-field">
                  <label>Valor UVT Aplicable (COP)</label>
                  <input
                    type="number"
                    min="1"
                    value={uvtValue}
                    onChange={(e) => setUvtValue(e.target.value)}
                  />
                </div>
                <div className="pk-form-actions pk-col-span-full">
                  <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
                    🧮 Liquidar Sanción Oficial Form. 490
                  </button>
                </div>
              </form>
            </div>
          </div>

          {sanctionResult && (
            <div className="pk-card">
              <div className="pk-card-head">
                <div className="pk-card-title">
                  📑 Liquidación Sancionatoria — Pago Redondeado Form. 490:{' '}
                  {formatCop(sanctionResult.finalPayable490)}
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="pk-btn pk-btn-outline pk-btn-sm"
                    disabled={busy}
                    onClick={() =>
                      void onSaveWorkingPaper({
                        paperType: 'SANCION_DIAN',
                        title: `Liquidación Sanción ${sanctionResult.sanctionType}`,
                        periodYm: todayYM,
                        thirdPartyNit: 'DIAN-490',
                        summaryValue: sanctionResult.finalPayable490,
                        verdict: `${sanctionResult.normativeBasis} · Form. 490: ${formatCop(
                          sanctionResult.finalPayable490
                        )}`,
                        payload: { ...sanctionResult },
                      })
                    }
                  >
                    💾 Guardar Papel Sanción
                  </button>
                  <PkPrintButton
                    label="🖨️ Imprimir Liquidación"
                    variant="primary"
                    hide80mm
                    payload={{
                      document_type: 'PAPEL DE TRABAJO LIQUIDACIÓN DE SANCIÓN TRIBUTARIA',
                      layout_variant: 'carta_membrete',
                      document_number: `SANC-${todayYM}`,
                      issue_date: todayYM,
                      customer_name: sanctionResult.normativeBasis,
                      customer_nit: `Sanción mínima 10 UVT: ${formatCop(
                        sanctionResult.minimumSanction10Uvt
                      )}`,
                      payment_method: `Factor Art. 640 E.T.: ${sanctionResult.art640FactorApplied * 100}%`,
                      items: [
                        {
                          code: 'BASE',
                          description: 'Sanción base calculada antes de gradualidad',
                          quantity: 1,
                          unit_price: sanctionResult.baseCalculated,
                          subtotal: sanctionResult.baseCalculated,
                        },
                        {
                          code: 'ART640',
                          description: `Valor tras reducción Art. 640 E.T. (Factor ${sanctionResult.art640FactorApplied})`,
                          quantity: 1,
                          unit_price: sanctionResult.afterArt640,
                          subtotal: sanctionResult.afterArt640,
                        },
                        {
                          code: 'F490',
                          description: sanctionResult.minimumFloorApplied
                            ? 'Valor final Form. 490 (Aplicando piso sanción mínima 10 UVT Art. 639 E.T. redondeado a $1.000)'
                            : 'Valor final Form. 490 redondeado al múltiplo de $1.000 más cercano (Art. 577 E.T.)',
                          quantity: 1,
                          unit_price: sanctionResult.finalPayable490,
                          subtotal: sanctionResult.finalPayable490,
                        },
                      ],
                      subtotal: sanctionResult.afterArt640,
                      grand_total: sanctionResult.finalPayable490,
                      notes: sanctionResult.normativeBasis,
                    }}
                  />
                </div>
              </div>
              <div className="pk-card-body">
                <PkKpiRow
                  items={[
                    {
                      label: 'Sanción Base Preliminar',
                      value: formatCop(sanctionResult.baseCalculated),
                      color: '#0f172a',
                    },
                    {
                      label: `Tras Gradualidad Art. 640 (${sanctionResult.art640FactorApplied * 100}%)`,
                      value: formatCop(sanctionResult.afterArt640),
                      color: 'var(--pk-primary)',
                    },
                    {
                      label: 'Piso Sanción Mínima (10 UVT)',
                      value: `${formatCop(sanctionResult.minimumSanction10Uvt)} ${
                        sanctionResult.minimumFloorApplied ? '(Aplicado)' : ''
                      }`,
                      color: sanctionResult.minimumFloorApplied
                        ? 'var(--pk-amber)'
                        : 'var(--pk-muted)',
                    },
                    {
                      label: 'Total a Pagar Formulario 490',
                      value: formatCop(sanctionResult.finalPayable490),
                      color: 'var(--pk-rose)',
                    },
                  ]}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === 'papeles' && (
        <div className="pk-card">
          <div className="pk-datatable-toolbar">
            <input
              className="pk-input pk-datatable-search"
              placeholder="🔎 Buscar en papeles de trabajo por código PPT, tipo, periodo o dictamen..."
              value={paperSearch}
              onChange={(e) => setPaperSearch(e.target.value)}
            />
          </div>
          <div className="pk-card-body">
            {filteredPapers.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 36, color: 'var(--pk-muted)' }}>
                Aún no hay papeles de trabajo archivados. Guarda dictámenes desde Exógena, UGPP, RST o Sanciones para conservar trazabilidad forense.
              </div>
            ) : (
              <div className="pk-table-wrap">
                <table className="pk-table">
                  <thead>
                    <tr>
                      <th>Código</th>
                      <th>Fecha</th>
                      <th>Tipo</th>
                      <th>Título del Papel de Trabajo</th>
                      <th>Periodo</th>
                      <th className="pk-num">Valor Referencia</th>
                      <th>Dictamen</th>
                      <th>Detalle</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPapers.map((wp) => (
                      <tr key={wp.id}>
                        <td>
                          <span className="pk-badge pk-badge-blue">{wp.code}</span>
                        </td>
                        <td>{wp.createdAt}</td>
                        <td>
                          <span className="pk-badge pk-badge-slate">{wp.paperType}</span>
                        </td>
                        <td style={{ fontWeight: 700 }}>{wp.title}</td>
                        <td>{wp.periodYm}</td>
                        <td className="pk-num" style={{ fontWeight: 800 }}>
                          {formatCop(wp.summaryValue)}
                        </td>
                        <td style={{ fontSize: 12 }}>{wp.verdict}</td>
                        <td>
                          <button
                            type="button"
                            className="pk-btn pk-btn-outline pk-btn-sm"
                            onClick={() => setSelectedPaper(wp)}
                          >
                            Ver Expediente
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      <PkModal
        open={Boolean(selectedPaper)}
        title={selectedPaper ? `Expediente ${selectedPaper.code} — ${selectedPaper.title}` : ''}
        onClose={() => setSelectedPaper(null)}
        maxWidth={680}
      >
        {selectedPaper && (
          <div className="pk-stack">
            <div
              style={{
                padding: 12,
                borderRadius: 10,
                background: 'var(--pk-surface-alt, #f8fafc)',
                border: '1px solid var(--pk-border)',
                fontSize: 13,
              }}
            >
              <div>
                <strong>Tipo:</strong> {selectedPaper.paperType} · <strong>Periodo:</strong>{' '}
                {selectedPaper.periodYm} · <strong>Responsable:</strong> {selectedPaper.createdBy}
              </div>
              <div style={{ marginTop: 6 }}>
                <strong>Dictamen:</strong> {selectedPaper.verdict}
              </div>
            </div>

            <div className="pk-table-wrap">
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Variable Auditada</th>
                    <th>Valor Registrado</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(selectedPaper.payload || {}).map(([k, v]) => (
                    <tr key={k}>
                      <td style={{ fontWeight: 700 }}>{k}</td>
                      <td>
                        {typeof v === 'number'
                          ? Number.isInteger(v) && v > 1000
                            ? formatCop(v)
                            : String(v)
                          : typeof v === 'boolean'
                          ? v
                            ? 'Sí'
                            : 'No'
                          : JSON.stringify(v)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <PkPrintButton
                label="🖨️ Imprimir Papel de Trabajo"
                variant="primary"
                hide80mm
                payload={{
                  document_type: `PAPEL DE TRABAJO CONTABLE (${selectedPaper.paperType})`,
                  layout_variant: 'carta_membrete',
                  document_number: selectedPaper.code,
                  issue_date: selectedPaper.createdAt,
                  customer_name: selectedPaper.title,
                  customer_nit: selectedPaper.thirdPartyNit || selectedPaper.periodYm,
                  payment_method: `Elaborado por: ${selectedPaper.createdBy}`,
                  items: Object.entries(selectedPaper.payload || {}).map(([k, v]) => ({
                    code: k.slice(0, 12).toUpperCase(),
                    description: `${k}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`,
                    quantity: 1,
                    unit_price: typeof v === 'number' ? v : 0,
                    subtotal: typeof v === 'number' ? v : 0,
                  })),
                  subtotal: selectedPaper.summaryValue,
                  grand_total: selectedPaper.summaryValue,
                  notes: selectedPaper.verdict,
                }}
              />
            </div>
          </div>
        )}
      </PkModal>
    </div>
  );
};
