import React, { useMemo, useState } from 'react';
import { PkKpiRow, PkLiveHeader, formatCop } from '@platform/ui-sdk';
import type {
  AccountingVoucher,
  ClosedPeriod,
  CreateVoucherInput,
  DraftVoucherLine,
  PucAccount,
  RemoteCustomer,
} from '../../domain/models';
import {
  buildVoucherTemplate,
  computeDraftVoucherTotals,
  effectiveVoucherLines,
  makeDraftLine,
  type VoucherTemplateKind,
} from '../../domain/rules';
import { ClosedPeriodsTab } from '../components/ClosedPeriodsTab';
import { CreatePucAccountModal } from '../components/CreatePucAccountModal';
import { PucCatalogTab } from '../components/PucCatalogTab';
import { VoucherDetailModal } from '../components/VoucherDetailModal';
import { VoucherStudioDialog } from '../components/VoucherStudioDialog';
import { VouchersTableTab } from '../components/VouchersTableTab';

export interface PucAccountsPageProps {
  nextVoucherCode: string;
  accounts: PucAccount[];
  vouchers: AccountingVoucher[];
  closedPeriods: ClosedPeriod[];
  customers: RemoteCustomer[];
  busy: boolean;
  onRefresh: () => void;
  onCreateAccount: (code: string, name: string, category: string) => Promise<void>;
  onCreateVoucher: (payload: CreateVoucherInput) => Promise<void>;
  onClosePeriod: (periodYm: string, notes: string) => Promise<void>;
  onReopenPeriod: (periodYm: string) => Promise<void>;
}

export const PucAccountsPage: React.FC<PucAccountsPageProps> = ({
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

  const openVoucherStudio = (template?: VoucherTemplateKind) => {
    setVoucherPeriodYm(todayYM);
    const tpl = buildVoucherTemplate(template, accounts);
    setVoucherType(tpl.voucherType);
    setConcept(tpl.concept);
    setLines(tpl.lines);
    setStudioOpen(true);
  };

  const filteredVouchers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vouchers.filter((v) => {
      const pYm = v.periodYm || (v.createdAt || '').slice(0, 7);
      if (periodFilter && pYm !== periodFilter) return false;
      if (!q) return true;
      const lineMatch = effectiveVoucherLines(v).some(
        (ln) =>
          ln.accountCode.toLowerCase().includes(q) || ln.accountName.toLowerCase().includes(q)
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

  const handleSubmitVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!computeDraftVoucherTotals(lines).isBalanced) return;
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
        <VouchersTableTab
          todayYM={todayYM}
          vouchers={filteredVouchers}
          search={search}
          periodFilter={periodFilter}
          onSearchChange={setSearch}
          onPeriodFilterChange={setPeriodFilter}
          onOpenTemplate={openVoucherStudio}
          onSelectVoucher={setSelectedVoucher}
        />
      )}

      {subTab === 'catalogo' && (
        <PucCatalogTab
          accounts={filteredAccounts}
          search={search}
          onSearchChange={setSearch}
          onOpenNewAccount={() => setShowPucModal(true)}
        />
      )}

      {subTab === 'periodos' && (
        <ClosedPeriodsTab
          todayYM={todayYM}
          closedPeriods={closedPeriods}
          busy={busy}
          onClosePeriod={onClosePeriod}
          onReopenPeriod={onReopenPeriod}
        />
      )}

      <VoucherStudioDialog
        open={studioOpen}
        nextVoucherCode={nextVoucherCode}
        accounts={accounts}
        customers={customers}
        busy={busy}
        voucherType={voucherType}
        voucherPeriodYm={voucherPeriodYm}
        costCenter={costCenter}
        thirdPartyId={thirdPartyId}
        thirdPartyName={thirdPartyName}
        thirdPartyNit={thirdPartyNit}
        concept={concept}
        lines={lines}
        onClose={() => setStudioOpen(false)}
        onApplyTemplate={openVoucherStudio}
        onVoucherTypeChange={setVoucherType}
        onVoucherPeriodYmChange={setVoucherPeriodYm}
        onCostCenterChange={setCostCenter}
        onSelectCustomer={handleSelectCustomer}
        onThirdPartyNameChange={setThirdPartyName}
        onThirdPartyNitChange={setThirdPartyNit}
        onConceptChange={setConcept}
        onLinesChange={setLines}
        onOpenNewPucAccount={() => setShowPucModal(true)}
        onSubmit={handleSubmitVoucher}
      />

      <VoucherDetailModal voucher={selectedVoucher} onClose={() => setSelectedVoucher(null)} />

      <CreatePucAccountModal
        open={showPucModal}
        busy={busy}
        onClose={() => setShowPucModal(false)}
        onSubmit={onCreateAccount}
      />
    </div>
  );
};
