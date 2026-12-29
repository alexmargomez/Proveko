import React, { useMemo, useState } from 'react';
import {
  PkKpiRow,
  PkLiveHeader,
  PkPrintButton,
  downloadCsvUtf8,
  formatCop,
} from '@platform/ui-sdk';
import type {
  AccountBalance,
  AccountingVoucher,
  FinancialStatementsSummary,
} from '../../domain/models';
import { buildAuxiliaryLedgerRows } from '../../domain/rules';
import { AuxiliaryLedgerTab } from '../components/AuxiliaryLedgerTab';
import { BalanceSheetTab } from '../components/BalanceSheetTab';
import { IncomeStatementTab } from '../components/IncomeStatementTab';
import { TrialBalanceTab } from '../components/TrialBalanceTab';
import { buildFinancialStatementPrintPayload } from '../utils/printPayloads';

export interface FinancialStatementsPageProps {
  balances: AccountBalance[];
  vouchers: AccountingVoucher[];
  summary: FinancialStatementsSummary;
  onRefresh: () => void;
}

export const FinancialStatementsPage: React.FC<FinancialStatementsPageProps> = ({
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

  const auxiliaryRows = useMemo(() => buildAuxiliaryLedgerRows(vouchers, search), [vouchers, search]);

  const printPayload = useMemo(
    () => buildFinancialStatementPrintPayload(balances, subTab, summary),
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
          {
            label: 'Pasivos + Patrimonio (2+3)',
            value: formatCop(summary.totalLiabilities + summary.totalEquity),
            color: 'var(--pk-amber)',
          },
          { label: 'Ingresos Operacionales (4)', value: formatCop(summary.totalRevenue), color: 'var(--pk-emerald)' },
          {
            label: 'Utilidad / Resultado Neto',
            value: formatCop(summary.netIncome),
            color: summary.netIncome >= 0 ? 'var(--pk-emerald)' : 'var(--pk-rose)',
          },
        ]}
      />

      {subTab === 'prueba' && (
        <TrialBalanceTab
          balances={filteredBalances}
          summary={summary}
          search={search}
          onSearchChange={setSearch}
        />
      )}

      {subTab === 'pyg' && <IncomeStatementTab summary={summary} />}

      {subTab === 'balance_general' && <BalanceSheetTab balances={balances} summary={summary} />}

      {subTab === 'auxiliar' && (
        <AuxiliaryLedgerTab rows={auxiliaryRows} search={search} onSearchChange={setSearch} />
      )}
    </div>
  );
};
