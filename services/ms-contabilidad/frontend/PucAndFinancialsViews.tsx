import React, { useMemo, useState } from 'react';
import {
  PkAutoCodeInput,
  PkDistributionStrip,
  PkFullscreenDialog,
  PkKpiRow,
  PkLiveHeader,
  PkModal,
  PkPrintButton,
  PkSelect,
  PkSimpleSelect,
  downloadCsvUtf8,
  formatCop,
} from '@platform/ui-sdk';
import {
  AccountBalance,
  AccountingVoucher,
  COST_CENTER_OPTIONS,
  ClosedPeriod,
  DraftVoucherLine,
  FinancialStatementsSummary,
  PUC_CATEGORY_OPTIONS,
  PucAccount,
  RemoteCustomer,
  VOUCHER_TYPE_OPTIONS,
  buildVoucherPrintPayload,
  computeClientNitDv,
  effectiveVoucherLines,
} from './contabilidadTypes';

interface PucSectionProps {
  nextVoucherCode: string;
  accounts: PucAccount[];
  vouchers: AccountingVoucher[];
  closedPeriods: ClosedPeriod[];
  customers: RemoteCustomer[];
  busy: boolean;
  onRefresh: () => void;
  onCreateAccount: (code: string, name: string, category: string) => Promise<void>;
  onCreateVoucher: (payload: Record<string, unknown>) => Promise<void>;
  onClosePeriod: (periodYm: string, notes: string) => Promise<void>;
  onReopenPeriod: (periodYm: string) => Promise<void>;
}

function makeDraftLine(
  accountId = '',
  debit = '',
  credit = '',
  description = ''
): DraftVoucherLine {
  return {
    draftId: `ln-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    accountId,
    thirdPartyName: '',
    thirdPartyNit: '',
    costCenter: '',
    description,
    debit,
    credit,
  };
}

export const PucAndVouchersSection: React.FC<PucSectionProps> = ({
  nextVoucherCode,
  accounts,
  vouchers,
  closedPeriods,
  customers,
  busy,
  onRefresh,
  onCreateAccount,
  onCreateVoucher,
  onClosePeriod,
  onReopenPeriod,
}) => {
  const todayYM = new Date().toISOString().slice(0, 7);
  const [subTab, setSubTab] = useState<'comprobantes' | 'catalogo' | 'periodos'>('comprobantes');
  const [search, setSearch] = useState('');
  const [periodFilter, setPeriodFilter] = useState('');
  const [selectedVoucher, setSelectedVoucher] = useState<AccountingVoucher | null>(null);

  const [showPucModal, setShowPucModal] = useState(false);
  const [pucCode, setPucCode] = useState('');
  const [pucName, setPucName] = useState('');
  const [pucCategory, setPucCategory] = useState('Gasto');

  const [closePeriodYm, setClosePeriodYm] = useState(todayYM);
  const [closeNotes, setCloseNotes] = useState(
    'Cierre contable mensual conciliado y bloqueado para modificaciones'
  );

  const [studioOpen, setStudioOpen] = useState(false);
  const [voucherType, setVoucherType] = useState('CD');
  const [voucherPeriodYm, setVoucherPeriodYm] = useState(todayYM);
  const [costCenter, setCostCenter] = useState('General');
  const [thirdPartyId, setThirdPartyId] = useState('');
  const [thirdPartyName, setThirdPartyName] = useState('');
  const [thirdPartyNit, setThirdPartyNit] = useState('');
  const [concept, setConcept] = useState('');
  const [lines, setLines] = useState<DraftVoucherLine[]>(() => [
    makeDraftLine('', '', ''),
    makeDraftLine('', '', ''),
  ]);

  const findAccIdByCode = (code: string) =>
    accounts.find((a) => a.code === code)?.id || accounts[0]?.id || '';

  const openVoucherStudio = (template?: 'libre' | 'venta_iva' | 'honorarios' | 'compra_inv') => {
    setVoucherPeriodYm(todayYM);
    if (template === 'venta_iva') {
      setVoucherType('CI');
      setConcept('Factura de venta gravada con IVA 19% y anticipo Retefuente 2.5%');
      setLines([
        makeDraftLine(findAccIdByCode('111005'), '1165000', '', 'Recaudo neto en bancos'),
        makeDraftLine(findAccIdByCode('135515'), '25000', '', 'Anticipo Retefuente 2.5%'),
        makeDraftLine(findAccIdByCode('413505'), '', '1000000', 'Ingreso operacional'),
        makeDraftLine(findAccIdByCode('240805'), '', '190000', 'IVA generado 19%'),
      ]);
    } else if (template === 'honorarios') {
      setVoucherType('CC');
      setConcept('Causación honorarios profesionales con IVA 19%, Retefuente 11% y ReteICA');
      setLines([
        makeDraftLine(findAccIdByCode('511025'), '1000000', '', 'Honorarios profesionales'),
        makeDraftLine(findAccIdByCode('240810'), '190000', '', 'IVA descontable 19%'),
        makeDraftLine(findAccIdByCode('236515'), '', '110000', 'Retefuente honorarios 11%'),
        makeDraftLine(findAccIdByCode('236805'), '', '9660', 'ReteICA 9.66x1000'),
        makeDraftLine(findAccIdByCode('233525'), '', '1070340', 'Cuenta por pagar consultor'),
      ]);
    } else if (template === 'compra_inv') {
      setVoucherType('CC');
      setConcept('Compra de inventario con IVA descontable 19% y Retefuente 2.5%');
      setLines([
        makeDraftLine(findAccIdByCode('143505'), '2000000', '', 'Ingreso mercancías bodega'),
        makeDraftLine(findAccIdByCode('240810'), '380000', '', 'IVA descontable compras 19%'),
        makeDraftLine(findAccIdByCode('236540'), '', '50000', 'Retefuente compras 2.5%'),
        makeDraftLine(findAccIdByCode('220505'), '', '2330000', 'Proveedores nacionales'),
      ]);
    } else {
      setVoucherType('CD');
      setConcept('');
      setLines([
        makeDraftLine(accounts[0]?.id || '', '', ''),
        makeDraftLine(accounts[1]?.id || accounts[0]?.id || '', '', ''),
      ]);
    }
    setStudioOpen(true);
  };

  const sumDebits = useMemo(
    () =>
      lines.reduce((acc, l) => {
        const n = Number(l.debit || 0);
        return acc + (Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0);
      }, 0),
    [lines]
  );

  const sumCredits = useMemo(
    () =>
      lines.reduce((acc, l) => {
        const n = Number(l.credit || 0);
        return acc + (Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0);
      }, 0),
    [lines]
  );

  const diffBalance = Math.round((sumDebits - sumCredits) * 100) / 100;
  const isBalanced = sumDebits > 0 && Math.abs(diffBalance) < 0.01;
  const nitPreview = useMemo(() => computeClientNitDv(thirdPartyNit), [thirdPartyNit]);

  const filteredVouchers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vouchers.filter((v) => {
      const pYm = v.periodYm || (v.createdAt || '').slice(0, 7);
      if (periodFilter && pYm !== periodFilter) return false;
      if (!q) return true;
      const lineMatch = effectiveVoucherLines(v).some(
        (ln) =>
          ln.accountCode.toLowerCase().includes(q) ||
          ln.accountName.toLowerCase().includes(q)
      );
      return (
        v.code.toLowerCase().includes(q) ||
        v.concept.toLowerCase().includes(q) ||
        (v.thirdPartyName || '').toLowerCase().includes(q) ||
        (v.thirdPartyNit || '').toLowerCase().includes(q) ||
        lineMatch
      );
    });
  }, [vouchers, periodFilter, search]);

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return accounts;
    return accounts.filter(
      (a) =>
        a.code.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
    );
  }, [accounts, search]);

  const totalMoved = filteredVouchers.reduce((s, v) => s + Number(v.amount || 0), 0);

  const handleSelectCustomer = (custId: string) => {
    setThirdPartyId(custId);
    const found = customers.find((c) => c.id === custId);
    if (found) {
      setThirdPartyName(found.name);
      setThirdPartyNit(found.nit);
    }
  };

  const handleAutoBalanceDifference = () => {
    if (Math.abs(diffBalance) < 0.01) return;
    if (diffBalance > 0) {
      setLines((prev) => [
        ...prev,
        makeDraftLine(findAccIdByCode('111005'), '', String(diffBalance), 'Contrapartida de cuadre'),
      ]);
    } else {
      setLines((prev) => [
        ...prev,
        makeDraftLine(findAccIdByCode('513530'), String(Math.abs(diffBalance)), '', 'Contrapartida de cuadre'),
      ]);
    }
  };

  const handleSubmitVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isBalanced) return;
    await onCreateVoucher({
      voucherType,
      periodYm: voucherPeriodYm,
      costCenter,
      thirdPartyId,
      thirdPartyName: thirdPartyName.trim() || 'Tercero General',
      thirdPartyNit: thirdPartyNit.trim() || '222222222',
      concept: concept.trim(),
      lines: lines.map((l) => ({
        accountId: l.accountId,
        thirdPartyName: l.thirdPartyName.trim() || thirdPartyName.trim() || 'Tercero General',
        thirdPartyNit: l.thirdPartyNit.trim() || thirdPartyNit.trim() || '222222222',
        costCenter: l.costCenter || costCenter,
        description: l.description.trim() || concept.trim(),
        debit: Number(l.debit || 0),
        credit: Number(l.credit || 0),
      })),
    });
    setStudioOpen(false);
  };

  const handleSubmitPuc = async (e: React.FormEvent) => {
    e.preventDefault();
    await onCreateAccount(pucCode.trim(), pucName.trim(), pucCategory);
    setPucCode('');
    setPucName('');
    setShowPucModal(false);
  };

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Asientos Contables Compuestos y Plan PUC"
        subtitle="Partida doble multi-línea a 6 dígitos con impuestos/retenciones integradas, control por centro de costo y bloqueo de periodos cerrados."
        primaryActionLabel="+ Nuevo Asiento Contable"
        onPrimaryAction={() => openVoucherStudio('libre')}
        pills={[
          { key: 'comprobantes', label: 'Comprobantes Asentados', count: vouchers.length },
          { key: 'catalogo', label: 'Catálogo PUC (6 Dígitos)', count: accounts.length },
          { key: 'periodos', label: 'Cierre de Periodos', count: closedPeriods.length },
        ]}
        activePill={subTab}
        onPillChange={(k) => setSubTab(k as 'comprobantes' | 'catalogo' | 'periodos')}
        extraActions={
          <div className="pk-row-actions">
            <button
              type="button"
              className="pk-btn pk-btn-outline pk-btn-sm"
              onClick={() => setShowPucModal(true)}
            >
              + Subcuenta PUC
            </button>
            <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={onRefresh}>
              Actualizar
            </button>
          </div>
        }
      />

      <PkKpiRow
        items={[
          { label: 'Comprobantes en Filtro', value: String(filteredVouchers.length), color: 'var(--pk-primary)' },
          { label: 'Movimiento Débito = Crédito', value: formatCop(totalMoved), color: 'var(--pk-emerald)' },
          { label: 'Subcuentas PUC Activas', value: String(accounts.length), color: 'var(--pk-navy)' },
          {
            label: 'Periodos Bloqueados',
            value: String(closedPeriods.length),
            color: closedPeriods.length > 0 ? 'var(--pk-amber)' : 'var(--pk-muted)',
          },
        ]}
      />

      {subTab === 'comprobantes' && (
        <div className="pk-card">
          <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 12 }}>
            <div>
              <div className="pk-card-title">Libro de Comprobantes Contables ({filteredVouchers.length})</div>
              <div style={{ fontSize: 12, color: 'var(--pk-muted)', marginTop: 2 }}>
                Haz clic en cualquier comprobante para auditar todas sus líneas PUC e imprimirlo.
              </div>
            </div>
            <div className="pk-row-actions" style={{ flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                className="pk-btn pk-btn-ghost pk-btn-sm"
                onClick={() => openVoucherStudio('venta_iva')}
              >
                + Plantilla Venta IVA
              </button>
              <button
                type="button"
                className="pk-btn pk-btn-ghost pk-btn-sm"
                onClick={() => openVoucherStudio('honorarios')}
              >
                + Plantilla Honorarios
              </button>
              <input
                type="month"
                className="pk-input"
                style={{ width: 155, minHeight: 36 }}
                aria-label="Filtrar periodo"
                value={periodFilter}
                onChange={(e) => setPeriodFilter(e.target.value)}
              />
              {periodFilter && (
                <button
                  type="button"
                  className="pk-btn pk-btn-ghost pk-btn-sm"
                  onClick={() => setPeriodFilter('')}
                >
                  Todos
                </button>
              )}
              <input
                className="pk-input"
                style={{ minWidth: 'min(100%, 220px)', minHeight: 36 }}
                placeholder="Buscar CMP, cuenta PUC, NIT o concepto..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <button
                type="button"
                className="pk-btn pk-btn-outline pk-btn-sm"
                onClick={() =>
                  downloadCsvUtf8(
                    `comprobantes_puc_${todayYM}.csv`,
                    ['Comprobante', 'Tipo', 'Periodo', 'Fecha', 'Tercero', 'NIT', 'Centro Costo', 'Líneas', 'Concepto', 'Total Cuadrado'],
                    filteredVouchers.map((v) => [
                      v.code,
                      v.voucherType || 'CD',
                      v.periodYm || v.createdAt.slice(0, 7),
                      v.createdAt,
                      v.thirdPartyName,
                      v.thirdPartyNit,
                      v.costCenter || 'General',
                      effectiveVoucherLines(v).length,
                      v.concept,
                      v.amount,
                    ])
                  )
                }
              >
                CSV
              </button>
            </div>
          </div>

          <div className="pk-card-body">
            <div className="pk-table-wrap">
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Comprobante</th>
                    <th>Tipo / Periodo</th>
                    <th>Tercero / NIT</th>
                    <th>Concepto y Cuentas</th>
                    <th>Líneas</th>
                    <th>Débito = Crédito</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredVouchers.map((v) => {
                    const vLines = effectiveVoucherLines(v);
                    return (
                      <tr key={v.id}>
                        <td>
                          <strong>{v.code}</strong>
                          <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>{v.createdAt}</div>
                        </td>
                        <td>
                          <span className="pk-badge pk-badge-blue">{v.voucherType || 'CD'}</span>
                          <div style={{ fontSize: 11, color: 'var(--pk-muted)', marginTop: 2 }}>
                            {v.periodYm || v.createdAt.slice(0, 7)} · {v.costCenter || 'General'}
                          </div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 700 }}>{v.thirdPartyName}</div>
                          <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>NIT {v.thirdPartyNit}</div>
                        </td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{v.concept}</div>
                          <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>
                            {vLines.map((l) => l.accountCode).join(' · ')}
                          </div>
                        </td>
                        <td>
                          <span className="pk-badge pk-badge-emerald">{vLines.length} líneas</span>
                        </td>
                        <td style={{ fontWeight: 800 }}>{formatCop(v.amount)}</td>
                        <td>
                          <div className="pk-row-actions">
                            <button
                              type="button"
                              className="pk-btn pk-btn-outline pk-btn-sm"
                              onClick={() => setSelectedVoucher(v)}
                            >
                              Ver Asiento
                            </button>
                            <PkPrintButton label="Imprimir" payload={buildVoucherPrintPayload(v)} />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredVouchers.length === 0 && (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                        No hay comprobantes contables para los filtros seleccionados.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === 'catalogo' && (
        <div className="pk-card">
          <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 12 }}>
            <div className="pk-card-title">Plan Único de Cuentas — PUC Colombia ({filteredAccounts.length})</div>
            <div className="pk-row-actions">
              <input
                className="pk-input"
                style={{ minWidth: 'min(100%, 240px)', minHeight: 36 }}
                placeholder="Buscar código PUC o denominación..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <button
                type="button"
                className="pk-btn pk-btn-primary pk-btn-sm"
                onClick={() => setShowPucModal(true)}
              >
                + Nueva Subcuenta
              </button>
            </div>
          </div>
          <div className="pk-card-body">
            <div className="pk-table-wrap">
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Código PUC</th>
                    <th>Denominación Oficial</th>
                    <th>Clase Contable</th>
                    <th>Naturaleza</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAccounts.map((a) => {
                    const isCredit =
                      a.code.startsWith('2') || a.code.startsWith('3') || a.code.startsWith('4');
                    return (
                      <tr key={a.id}>
                        <td style={{ fontWeight: 900, fontFamily: 'monospace', fontSize: 13.5 }}>
                          {a.code}
                        </td>
                        <td style={{ fontWeight: 600 }}>{a.name}</td>
                        <td>
                          <span className="pk-badge pk-badge-blue">{a.category}</span>
                        </td>
                        <td>
                          <span
                            className={`pk-badge ${isCredit ? 'pk-badge-amber' : 'pk-badge-emerald'}`}
                          >
                            {isCredit ? 'Crédito' : 'Débito'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === 'periodos' && (
        <div className="pk-grid-2">
          <div className="pk-card">
            <div className="pk-card-head">
              <div className="pk-card-title">Bloquear / Cerrar Periodo Contable Mensual</div>
            </div>
            <div className="pk-card-body">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void onClosePeriod(closePeriodYm, closeNotes);
                }}
                className="pk-stack"
              >
                <div className="pk-field">
                  <label>Periodo Fiscal (AAAA-MM) *</label>
                  <input
                    type="month"
                    required
                    value={closePeriodYm}
                    onChange={(e) => setClosePeriodYm(e.target.value)}
                  />
                </div>
                <div className="pk-field">
                  <label>Acta / Observación de Cierre Contable *</label>
                  <input
                    required
                    value={closeNotes}
                    onChange={(e) => setCloseNotes(e.target.value)}
                  />
                </div>
                <div style={{ fontSize: 12, color: 'var(--pk-muted)' }}>
                  Al cerrar un periodo mensual, el motor contable impedirá registrar o alterar comprobantes en ese mes para proteger los estados financieros e impuestos presentados.
                </div>
                <div>
                  <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
                    Cerrar y Bloquear Periodo {closePeriodYm}
                  </button>
                </div>
              </form>
            </div>
          </div>

          <div className="pk-card">
            <div className="pk-card-head">
              <div className="pk-card-title">Periodos Cerrados ({closedPeriods.length})</div>
            </div>
            <div className="pk-card-body">
              {closedPeriods.length === 0 ? (
                <div style={{ color: 'var(--pk-muted)', fontSize: 13 }}>
                  Todos los periodos se encuentran abiertos actualmente.
                </div>
              ) : (
                <div className="pk-table-wrap">
                  <table className="pk-table">
                    <thead>
                      <tr>
                        <th>Periodo</th>
                        <th>Cerrado por</th>
                        <th>Observación</th>
                        <th>Acción</th>
                      </tr>
                    </thead>
                    <tbody>
                      {closedPeriods.map((cp) => (
                        <tr key={cp.periodYm}>
                          <td style={{ fontWeight: 800 }}>{cp.periodYm}</td>
                          <td>
                            <div>{cp.closedBy}</div>
                            <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>{cp.closedAt}</div>
                          </td>
                          <td style={{ fontSize: 12 }}>{cp.notes}</td>
                          <td>
                            <button
                              type="button"
                              className="pk-btn pk-btn-outline pk-btn-sm"
                              disabled={busy}
                              onClick={() => void onReopenPeriod(cp.periodYm)}
                            >
                              Reabrir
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
        </div>
      )}

      <PkFullscreenDialog
        open={studioOpen}
        title={`Estudio de Asiento Contable Multi-Línea (${nextVoucherCode})`}
        subtitle="Registra causaciones compuestas con múltiples cuentas PUC, IVA, Retefuente, ReteICA y verificación automática de partida doble."
        badge={{
          label: isBalanced ? 'CUADRADO EN PARTIDA DOBLE' : 'PENDIENTE DE CUADRE',
          tone: isBalanced ? 'emerald' : 'amber',
        }}
        onClose={() => setStudioOpen(false)}
        footerLeft={
          <div style={{ display: 'flex', gap: 20, alignItems: 'center', flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--pk-muted)' }}>SUMA DÉBITOS</div>
              <div style={{ fontSize: 16, fontWeight: 900, color: 'var(--pk-navy)' }}>
                {formatCop(sumDebits)}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--pk-muted)' }}>SUMA CRÉDITOS</div>
              <div style={{ fontSize: 16, fontWeight: 900, color: 'var(--pk-navy)' }}>
                {formatCop(sumCredits)}
              </div>
            </div>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--pk-muted)' }}>DIFERENCIA</div>
              <div
                style={{
                  fontSize: 16,
                  fontWeight: 900,
                  color: isBalanced ? 'var(--pk-emerald)' : 'var(--pk-rose)',
                }}
              >
                {formatCop(Math.abs(diffBalance))}
              </div>
            </div>
          </div>
        }
        footerActions={
          <>
            {Math.abs(diffBalance) >= 0.01 && (
              <button
                type="button"
                className="pk-btn pk-btn-amber"
                onClick={handleAutoBalanceDifference}
              >
                Autocuadrar Diferencia ({formatCop(Math.abs(diffBalance))})
              </button>
            )}
            <button
              type="button"
              className="pk-btn pk-btn-outline"
              onClick={() => setStudioOpen(false)}
            >
              Cancelar
            </button>
            <button
              type="submit"
              form="compound-voucher-studio-form"
              className="pk-btn pk-btn-primary"
              disabled={busy || !isBalanced}
            >
              {busy ? 'Asentando...' : `Asentar Comprobante ${nextVoucherCode}`}
            </button>
          </>
        }
      >
        <form id="compound-voucher-studio-form" onSubmit={handleSubmitVoucher} className="pk-stack">
          <div className="pk-card">
            <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 10 }}>
              <div className="pk-card-title">1. Encabezado del Comprobante y Plantillas Rápidas</div>
              <div className="pk-row-actions">
                <button
                  type="button"
                  className="pk-btn pk-btn-outline pk-btn-sm"
                  onClick={() => openVoucherStudio('venta_iva')}
                >
                  Plantilla Venta + IVA
                </button>
                <button
                  type="button"
                  className="pk-btn pk-btn-outline pk-btn-sm"
                  onClick={() => openVoucherStudio('honorarios')}
                >
                  Plantilla Honorarios + Retenciones
                </button>
                <button
                  type="button"
                  className="pk-btn pk-btn-outline pk-btn-sm"
                  onClick={() => openVoucherStudio('compra_inv')}
                >
                  Plantilla Compra Inventario
                </button>
              </div>
            </div>
            <div className="pk-card-body">
              <div className="pk-form-grid cols-2">
                <PkAutoCodeInput label="Consecutivo" value={nextVoucherCode} />
                <PkSimpleSelect
                  label="Tipo de Comprobante *"
                  value={voucherType}
                  onChange={setVoucherType}
                  options={VOUCHER_TYPE_OPTIONS}
                />
                <div className="pk-field">
                  <label>Periodo Contable (AAAA-MM) *</label>
                  <input
                    type="month"
                    required
                    value={voucherPeriodYm}
                    onChange={(e) => setVoucherPeriodYm(e.target.value)}
                  />
                </div>
                <PkSimpleSelect
                  label="Centro de Costo"
                  value={costCenter}
                  onChange={setCostCenter}
                  options={COST_CENTER_OPTIONS}
                />

                {customers.length > 0 && (
                  <PkSelect
                    label="Cargar Tercero del Directorio (Opcional)"
                    items={customers}
                    value={thirdPartyId}
                    onChange={handleSelectCustomer}
                    getValue={(c) => c.id}
                    getLabel={(c) => `${c.name} (${c.nit})`}
                    searchable
                  />
                )}

                <div className="pk-field">
                  <label>Razón Social / Nombre del Tercero *</label>
                  <input
                    required
                    value={thirdPartyName}
                    onChange={(e) => setThirdPartyName(e.target.value)}
                    placeholder="Ej: Consultores Tributarios S.A.S."
                  />
                </div>

                <div className="pk-field">
                  <label>
                    NIT / Documento Tercero{' '}
                    {nitPreview.dv && (
                      <span style={{ color: 'var(--pk-emerald)', fontWeight: 800 }}>
                        (Módulo 11: {nitPreview.formatted})
                      </span>
                    )}
                  </label>
                  <input
                    value={thirdPartyNit}
                    onChange={(e) => setThirdPartyNit(e.target.value)}
                    placeholder="Ej: 800197268"
                  />
                </div>

                <div className="pk-field pk-col-span-full">
                  <label>Concepto General del Comprobante *</label>
                  <input
                    required
                    value={concept}
                    onChange={(e) => setConcept(e.target.value)}
                    placeholder="Ej: Causación factura honorarios asesoría jurídica y contable mes actual"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="pk-card">
            <div className="pk-card-head">
              <div className="pk-card-title">2. Imputación Contable PUC ({lines.length} líneas)</div>
              <button
                type="button"
                className="pk-btn pk-btn-primary pk-btn-sm"
                onClick={() =>
                  setLines((prev) => [...prev, makeDraftLine(accounts[0]?.id || '', '', '')])
                }
              >
                + Agregar Línea PUC
              </button>
            </div>
            <div className="pk-card-body">
              <div className="pk-table-wrap">
                <table className="pk-table">
                  <thead>
                    <tr>
                      <th style={{ width: 42 }}>#</th>
                      <th style={{ minWidth: 270 }}>Subcuenta PUC (6 Dígitos)</th>
                      <th style={{ minWidth: 210 }}>Detalle / Glosa de Línea</th>
                      <th style={{ width: 155 }}>Débito (COP)</th>
                      <th style={{ width: 155 }}>Crédito (COP)</th>
                      <th style={{ width: 70 }}>Quitar</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lines.map((ln, idx) => (
                      <tr key={ln.draftId}>
                        <td style={{ fontWeight: 800 }}>{idx + 1}</td>
                        <td>
                          <PkSimpleSelect
                            ariaLabel={`Subcuenta PUC línea ${idx + 1}`}
                            compact
                            searchable
                            value={ln.accountId}
                            onChange={(accId) =>
                              setLines((prev) =>
                                prev.map((r) =>
                                  r.draftId === ln.draftId ? { ...r, accountId: accId } : r
                                )
                              )
                            }
                            options={accounts.map((a) => ({
                              value: a.id,
                              label: `${a.code} — ${a.name}`,
                              sublabel: a.category,
                            }))}
                            onCreateNew={() => setShowPucModal(true)}
                            createLabel="+ Nueva Subcuenta PUC"
                          />
                        </td>
                        <td>
                          <input
                            className="pk-input"
                            placeholder={concept || 'Detalle de la imputación...'}
                            value={ln.description}
                            onChange={(e) =>
                              setLines((prev) =>
                                prev.map((r) =>
                                  r.draftId === ln.draftId
                                    ? { ...r, description: e.target.value }
                                    : r
                                )
                              )
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            className="pk-input"
                            placeholder="0"
                            value={ln.debit}
                            onChange={(e) =>
                              setLines((prev) =>
                                prev.map((r) =>
                                  r.draftId === ln.draftId
                                    ? { ...r, debit: e.target.value, credit: e.target.value ? '' : r.credit }
                                    : r
                                )
                              )
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            className="pk-input"
                            placeholder="0"
                            value={ln.credit}
                            onChange={(e) =>
                              setLines((prev) =>
                                prev.map((r) =>
                                  r.draftId === ln.draftId
                                    ? { ...r, credit: e.target.value, debit: e.target.value ? '' : r.debit }
                                    : r
                                )
                              )
                            }
                          />
                        </td>
                        <td>
                          <button
                            type="button"
                            className="pk-btn pk-btn-danger pk-btn-sm"
                            disabled={lines.length <= 2}
                            onClick={() =>
                              setLines((prev) => prev.filter((r) => r.draftId !== ln.draftId))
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
            </div>
          </div>
        </form>
      </PkFullscreenDialog>

      <PkModal
        open={Boolean(selectedVoucher)}
        maxWidth={780}
        title={
          selectedVoucher
            ? `Comprobante Contable ${selectedVoucher.code} (${selectedVoucher.voucherType || 'CD'})`
            : 'Detalle de Asiento'
        }
        onClose={() => setSelectedVoucher(null)}
      >
        {selectedVoucher && (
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
                <div style={{ fontWeight: 700 }}>{selectedVoucher.createdAt}</div>
                <div style={{ color: 'var(--pk-muted)' }}>Periodo: {selectedVoucher.periodYm}</div>
              </div>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--pk-muted)' }}>TERCERO TITULAR</div>
                <div style={{ fontWeight: 700 }}>{selectedVoucher.thirdPartyName}</div>
                <div style={{ color: 'var(--pk-muted)' }}>NIT: {selectedVoucher.thirdPartyNit}</div>
              </div>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--pk-muted)' }}>CENTRO DE COSTO</div>
                <div style={{ fontWeight: 700 }}>{selectedVoucher.costCenter || 'General'}</div>
                <div style={{ color: 'var(--pk-muted)' }}>Por: {selectedVoucher.createdBy || 'contador'}</div>
              </div>
            </div>

            <div style={{ fontSize: 13 }}>
              <strong>Concepto:</strong> {selectedVoucher.concept}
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
                  {effectiveVoucherLines(selectedVoucher).map((ln) => (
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
                Partida Doble Cuadrada: Débitos {formatCop(selectedVoucher.amount)} = Créditos{' '}
                {formatCop(selectedVoucher.amount)}
              </strong>
              <PkPrintButton
                label="Imprimir Comprobante"
                variant="primary"
                payload={buildVoucherPrintPayload(selectedVoucher)}
              />
            </div>
          </div>
        )}
      </PkModal>

      <PkModal
        open={showPucModal}
        title="Registrar Subcuenta en Plan Único de Cuentas (PUC)"
        onClose={() => setShowPucModal(false)}
      >
        <form onSubmit={handleSubmitPuc} className="pk-form-grid cols-2">
          <div className="pk-field">
            <label>Código Numérico PUC (6 dígitos recomendado) *</label>
            <input
              required
              value={pucCode}
              onChange={(e) => setPucCode(e.target.value.replace(/\D/g, ''))}
              placeholder="Ej: 511505"
            />
          </div>
          <PkSimpleSelect
            label="Clase Contable *"
            value={pucCategory}
            onChange={setPucCategory}
            options={PUC_CATEGORY_OPTIONS}
          />
          <div className="pk-field pk-col-span-full">
            <label>Denominación Oficial de la Subcuenta *</label>
            <input
              required
              value={pucName}
              onChange={(e) => setPucName(e.target.value)}
              placeholder="Ej: Impuesto de Industria y Comercio"
            />
          </div>
          <div className="pk-form-actions">
            <button
              type="button"
              className="pk-btn pk-btn-outline"
              onClick={() => setShowPucModal(false)}
            >
              Cancelar
            </button>
            <button type="submit" className="pk-btn pk-btn-primary" disabled={busy}>
              Guardar Subcuenta
            </button>
          </div>
        </form>
      </PkModal>
    </div>
  );
};

interface FinancialStatementsProps {
  balances: AccountBalance[];
  vouchers: AccountingVoucher[];
  summary: FinancialStatementsSummary;
  onRefresh: () => void;
}

export const FinancialStatementsSection: React.FC<FinancialStatementsProps> = ({
  balances,
  vouchers,
  summary,
  onRefresh,
}) => {
  const [subTab, setSubTab] = useState<'prueba' | 'pyg' | 'balance_general' | 'auxiliar'>('prueba');
  const [search, setSearch] = useState('');

  const activeBalances = useMemo(
    () => balances.filter((b) => b.totalDebits > 0 || b.totalCredits > 0 || !search.trim()),
    [balances, search]
  );

  const filteredBalances = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return activeBalances;
    return balances.filter(
      (b) =>
        b.code.toLowerCase().includes(q) ||
        b.name.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q)
    );
  }, [activeBalances, balances, search]);

  const auxiliaryRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const out: Array<{
      key: string;
      voucherCode: string;
      date: string;
      accountCode: string;
      accountName: string;
      thirdParty: string;
      nit: string;
      description: string;
      debit: number;
      credit: number;
    }> = [];
    for (const v of vouchers) {
      for (const ln of effectiveVoucherLines(v)) {
        if (
          q &&
          !ln.accountCode.toLowerCase().includes(q) &&
          !ln.accountName.toLowerCase().includes(q) &&
          !(ln.thirdPartyName || '').toLowerCase().includes(q) &&
          !(ln.thirdPartyNit || '').toLowerCase().includes(q)
        ) {
          continue;
        }
        out.push({
          key: `${v.id}-${ln.lineNumber}`,
          voucherCode: v.code,
          date: v.createdAt,
          accountCode: ln.accountCode,
          accountName: ln.accountName,
          thirdParty: ln.thirdPartyName,
          nit: ln.thirdPartyNit,
          description: ln.description,
          debit: ln.debit,
          credit: ln.credit,
        });
      }
    }
    return out;
  }, [vouchers, search]);

  const printPayload = useMemo(
    () => ({
      document_type:
        subTab === 'pyg'
          ? 'ESTADO DE RESULTADOS INTEGRAL (PyG)'
          : subTab === 'balance_general'
          ? 'ESTADO DE SITUACIÓN FINANCIERA (BALANCE GENERAL)'
          : 'BALANCE DE PRUEBA CONTABLE PUC',
      layout_variant: 'carta_membrete',
      document_number: `EF-${new Date().toISOString().slice(0, 10)}`,
      issue_date: new Date().toISOString().slice(0, 16).replace('T', ' '),
      customer_name: 'Estados Financieros Oficiales Bajo NIIF / PUC Colombia',
      extra_fields: {
        'Total Activos (Clase 1)': formatCop(summary.totalAssets),
        'Total Pasivos (Clase 2)': formatCop(summary.totalLiabilities),
        'Total Patrimonio (Clase 3)': formatCop(summary.totalEquity),
        'Ingresos Operacionales (Clase 4)': formatCop(summary.totalRevenue),
        'Gastos y Costos (Clases 5 y 6)': formatCop(summary.totalExpenses + summary.totalCosts),
        'Resultado del Ejercicio': formatCop(summary.netIncome),
      },
      items: balances
        .filter((b) => b.totalDebits > 0 || b.totalCredits > 0)
        .map((b) => ({
          code: b.code,
          description: `${b.name} (${b.category})`,
          quantity: 1,
          unit_price: b.netBalance,
          subtotal: b.netBalance,
        })),
      subtotal: summary.totalDebits,
      grand_total: summary.netIncome,
      notes: summary.trialBalanceSquared
        ? `Sumas iguales verificadas: Débitos ${formatCop(summary.totalDebits)} = Créditos ${formatCop(
            summary.totalCredits
          )}.`
        : 'Revisar saldos iniciales.',
    }),
    [balances, subTab, summary]
  );

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Libros Oficiales y Estados Financieros"
        subtitle="Balance de Prueba en partida doble, Estado de Resultados (PyG), Estado de Situación Financiera y Libro Auxiliar por Tercero."
        pills={[
          { key: 'prueba', label: 'Balance de Prueba', count: balances.length },
          { key: 'pyg', label: 'Estado de Resultados (PyG)' },
          { key: 'balance_general', label: 'Balance General' },
          { key: 'auxiliar', label: 'Libro Auxiliar', count: auxiliaryRows.length },
        ]}
        activePill={subTab}
        onPillChange={(k) => setSubTab(k as 'prueba' | 'pyg' | 'balance_general' | 'auxiliar')}
        extraActions={
          <div className="pk-row-actions">
            <button type="button" className="pk-btn pk-btn-outline pk-btn-sm" onClick={onRefresh}>
              Actualizar
            </button>
            <button
              type="button"
              className="pk-btn pk-btn-outline pk-btn-sm"
              onClick={() =>
                downloadCsvUtf8(
                  `balance_prueba_puc_${new Date().toISOString().slice(0, 10)}.csv`,
                  ['Cuenta PUC', 'Denominación', 'Clase', 'Naturaleza', 'Débitos', 'Créditos', 'Saldo Neto'],
                  filteredBalances.map((b) => [
                    b.code,
                    b.name,
                    b.category,
                    b.nature || '',
                    b.totalDebits,
                    b.totalCredits,
                    b.netBalance,
                  ])
                )
              }
            >
              Exportar CSV
            </button>
            <PkPrintButton label="Imprimir Estado" variant="primary" payload={printPayload} />
          </div>
        }
      />

      <PkKpiRow
        items={[
          { label: 'Activos Totales (1)', value: formatCop(summary.totalAssets), color: 'var(--pk-primary)' },
          { label: 'Pasivos + Patrimonio (2+3)', value: formatCop(summary.totalLiabilities + summary.totalEquity), color: 'var(--pk-amber)' },
          { label: 'Ingresos Operacionales (4)', value: formatCop(summary.totalRevenue), color: 'var(--pk-emerald)' },
          {
            label: 'Utilidad / Resultado Neto',
            value: formatCop(summary.netIncome),
            color: summary.netIncome >= 0 ? 'var(--pk-emerald)' : 'var(--pk-rose)',
          },
        ]}
      />

      {subTab === 'prueba' && (
        <div className="pk-card">
          <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 12 }}>
            <div>
              <div className="pk-card-title">Balance de Prueba por Subcuenta PUC</div>
              <div style={{ fontSize: 12, color: 'var(--pk-muted)' }}>
                Sumas Débitos: <strong>{formatCop(summary.totalDebits)}</strong> · Sumas Créditos:{' '}
                <strong>{formatCop(summary.totalCredits)}</strong> ·{' '}
                <span style={{ color: 'var(--pk-emerald)', fontWeight: 700 }}>
                  {summary.trialBalanceSquared ? 'SUMAS IGUALES CUADRADAS' : 'DESCUADRE DETECTADO'}
                </span>
              </div>
            </div>
            <input
              className="pk-input"
              style={{ minWidth: 'min(100%, 230px)', minHeight: 36 }}
              placeholder="Filtrar cuenta PUC o clase..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="pk-card-body">
            <div className="pk-table-wrap">
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Código PUC</th>
                    <th>Subcuenta</th>
                    <th>Clase / Naturaleza</th>
                    <th>Movimiento Débito</th>
                    <th>Movimiento Crédito</th>
                    <th>Saldo Final</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBalances.map((b) => (
                    <tr key={b.accountId}>
                      <td style={{ fontWeight: 900, fontFamily: 'monospace' }}>{b.code}</td>
                      <td style={{ fontWeight: 600 }}>{b.name}</td>
                      <td>
                        <span className="pk-badge pk-badge-blue">
                          {b.category} ({b.nature || 'Contable'})
                        </span>
                      </td>
                      <td>{formatCop(b.totalDebits)}</td>
                      <td>{formatCop(b.totalCredits)}</td>
                      <td style={{ fontWeight: 800 }}>{formatCop(b.netBalance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === 'pyg' && (
        <div className="pk-card">
          <div className="pk-card-head">
            <div className="pk-card-title">Estado de Resultados Integral (Pérdidas y Ganancias — PyG)</div>
          </div>
          <div className="pk-card-body pk-stack">
            <PkDistributionStrip
              title="Estructura de Resultados: Ingresos vs Costos de Venta vs Gastos Operacionales"
              segments={[
                {
                  label: 'Ingresos (Clase 4)',
                  value: Math.max(0, summary.totalRevenue),
                  displayValue: formatCop(summary.totalRevenue),
                  color: '#10b981',
                },
                {
                  label: 'Costos Venta (Clase 6)',
                  value: Math.max(0, summary.totalCosts),
                  displayValue: formatCop(summary.totalCosts),
                  color: '#f59e0b',
                },
                {
                  label: 'Gastos Operacionales (Clase 5)',
                  value: Math.max(0, summary.totalExpenses),
                  displayValue: formatCop(summary.totalExpenses),
                  color: '#ef4444',
                },
              ]}
            />

            <div className="pk-table-wrap">
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Rubro Estado de Resultados</th>
                    <th>Clase PUC</th>
                    <th>Valor Acumulado COP</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style={{ fontWeight: 700 }}>(+) Ingresos Operacionales Brutos</td>
                    <td>Clase 4</td>
                    <td style={{ fontWeight: 800, color: 'var(--pk-emerald)' }}>
                      {formatCop(summary.totalRevenue)}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ fontWeight: 700 }}>(-) Costo de Ventas y Prestación de Servicios</td>
                    <td>Clase 6</td>
                    <td style={{ color: 'var(--pk-rose)' }}>{formatCop(summary.totalCosts)}</td>
                  </tr>
                  <tr style={{ background: '#f8fafc' }}>
                    <td style={{ fontWeight: 900 }}>(=) UTILIDAD BRUTA OPERACIONAL</td>
                    <td>4 − 6</td>
                    <td style={{ fontWeight: 900 }}>{formatCop(summary.grossProfit)}</td>
                  </tr>
                  <tr>
                    <td style={{ fontWeight: 700 }}>(-) Gastos de Administración y Ventas</td>
                    <td>Clase 5</td>
                    <td style={{ color: 'var(--pk-rose)' }}>{formatCop(summary.totalExpenses)}</td>
                  </tr>
                  <tr style={{ background: '#eff6ff' }}>
                    <td style={{ fontWeight: 900, color: 'var(--pk-navy)' }}>
                      (=) UTILIDAD / EXCEDENTE OPERACIONAL ANTES DE IMPUESTOS
                    </td>
                    <td>Resultado</td>
                    <td
                      style={{
                        fontWeight: 900,
                        fontSize: 15,
                        color: summary.netIncome >= 0 ? 'var(--pk-emerald)' : 'var(--pk-rose)',
                      }}
                    >
                      {formatCop(summary.netIncome)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {subTab === 'balance_general' && (
        <div className="pk-grid-2">
          <div className="pk-card">
            <div className="pk-card-head">
              <div className="pk-card-title">Activos (Clase 1)</div>
              <span className="pk-badge pk-badge-blue">{formatCop(summary.totalAssets)}</span>
            </div>
            <div className="pk-card-body">
              <div className="pk-table-wrap">
                <table className="pk-table">
                  <thead>
                    <tr>
                      <th>PUC</th>
                      <th>Cuenta de Activo</th>
                      <th>Saldo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {balances
                      .filter((b) => b.code.startsWith('1') && b.netBalance !== 0)
                      .map((b) => (
                        <tr key={b.accountId}>
                          <td style={{ fontWeight: 800 }}>{b.code}</td>
                          <td>{b.name}</td>
                          <td style={{ fontWeight: 700 }}>{formatCop(b.netBalance)}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="pk-card">
            <div className="pk-card-head">
              <div className="pk-card-title">Pasivo + Patrimonio + Resultado (2 + 3)</div>
              <span
                className={`pk-badge ${
                  summary.patrimonialEquationBalanced ? 'pk-badge-emerald' : 'pk-badge-amber'
                }`}
              >
                {formatCop(summary.equityPlusLiabilitiesAndNet)}
              </span>
            </div>
            <div className="pk-card-body">
              <div className="pk-table-wrap">
                <table className="pk-table">
                  <thead>
                    <tr>
                      <th>PUC</th>
                      <th>Cuenta Pasivo / Patrimonio</th>
                      <th>Saldo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {balances
                      .filter(
                        (b) =>
                          (b.code.startsWith('2') || b.code.startsWith('3')) && b.netBalance !== 0
                      )
                      .map((b) => (
                        <tr key={b.accountId}>
                          <td style={{ fontWeight: 800 }}>{b.code}</td>
                          <td>{b.name}</td>
                          <td style={{ fontWeight: 700 }}>{formatCop(b.netBalance)}</td>
                        </tr>
                      ))}
                    <tr style={{ background: '#eff6ff' }}>
                      <td style={{ fontWeight: 800 }}>3605</td>
                      <td style={{ fontWeight: 700 }}>Resultado del Ejercicio Actual</td>
                      <td style={{ fontWeight: 800 }}>{formatCop(summary.netIncome)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div style={{ marginTop: 12, fontSize: 12.5, fontWeight: 700 }}>
                Verificación Ecuación Patrimonial (Activo = Pasivo + Patrimonio + Resultado):{' '}
                <span
                  style={{
                    color: summary.patrimonialEquationBalanced
                      ? 'var(--pk-emerald)'
                      : 'var(--pk-rose)',
                  }}
                >
                  {summary.patrimonialEquationBalanced
                    ? 'CUADRADA AL CENTAVO ($0 diferencia)'
                    : `Diferencia: ${formatCop(summary.equationDifference)}`}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'auxiliar' && (
        <div className="pk-card">
          <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 12 }}>
            <div className="pk-card-title">Libro Auxiliar Detallado por Cuenta y Tercero ({auxiliaryRows.length})</div>
            <input
              className="pk-input"
              style={{ minWidth: 'min(100%, 260px)', minHeight: 36 }}
              placeholder="Filtrar por código PUC, tercero o NIT..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="pk-card-body">
            <div className="pk-table-wrap">
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Comprobante</th>
                    <th>Cuenta PUC</th>
                    <th>Tercero / NIT</th>
                    <th>Glosa</th>
                    <th>Débito</th>
                    <th>Crédito</th>
                  </tr>
                </thead>
                <tbody>
                  {auxiliaryRows.map((r) => (
                    <tr key={r.key}>
                      <td>{r.date}</td>
                      <td style={{ fontWeight: 800 }}>{r.voucherCode}</td>
                      <td>
                        <strong>{r.accountCode}</strong> · {r.accountName}
                      </td>
                      <td>
                        <div>{r.thirdParty}</div>
                        <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>NIT {r.nit}</div>
                      </td>
                      <td>{r.description}</td>
                      <td style={{ fontWeight: 700 }}>{r.debit > 0 ? formatCop(r.debit) : '—'}</td>
                      <td style={{ fontWeight: 700, color: 'var(--pk-emerald)' }}>
                        {r.credit > 0 ? formatCop(r.credit) : '—'}
                      </td>
                    </tr>
                  ))}
                  {auxiliaryRows.length === 0 && (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: 'var(--pk-muted)' }}>
                        Sin movimientos auxiliares para el criterio consultado.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
