import React, { useMemo, useState } from 'react';
import {
  PkKpiRow,
  PkLiveHeader,
  PkSimpleSelect,
  downloadCsvUtf8,
  formatCop,
} from '@platform/ui-sdk';
import { buildSectionPrintPayload, getCustomerDebt } from '../../domain/rules';
import { ClientesReportTables } from '../components/ClientesReportTables';
import { ReportFilterToolbar } from '../components/ReportFilterToolbar';
import { ReportSectionActions } from '../components/ReportSectionActions';
import type { CommonSectionProps } from '../components/sectionProps';

export const ClientesReportSection: React.FC<CommonSectionProps> = ({
  data,
  canExportCsv,
  onRefresh,
  onOpenModule,
}) => {
  const [subTab, setSubTab] = useState<'clientes' | 'cxc' | 'convenios'>('clientes');
  const [debtFilter, setDebtFilter] = useState('ALL');
  const [search, setSearch] = useState('');

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.customers.filter((c) => {
      const debt = getCustomerDebt(c);
      if (debtFilter === 'DEBT' && debt <= 0) return false;
      if (debtFilter === 'CLEAN' && debt > 0) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.nit || '').toLowerCase().includes(q) ||
        (c.code || '').toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q)
      );
    });
  }, [data.customers, debtFilter, search]);

  const totalDebt = data.customers.reduce((s, c) => s + getCustomerDebt(c), 0);
  const totalCreditLimit = data.customers.reduce((s, c) => s + Number(c.creditLimit || 0), 0);
  const debtorsCount = data.customers.filter((c) => getCustomerDebt(c) > 0).length;

  const printPayload = buildSectionPrintPayload({
    reportTitle: 'Reporte de Clientes y Estado de Cartera CxC',
    docPrefix: 'RPT-CLI',
    extraFields: {
      'Clientes Registrados': String(data.customers.length),
      'Clientes con Saldo CxC': String(debtorsCount),
      'Cartera Total por Cobrar': formatCop(totalDebt),
      'Cupo Total Otorgado': formatCop(totalCreditLimit),
    },
    rows: filteredCustomers.map((c) => ({
      code: c.code || c.nit || c.id,
      description: `${c.name} (${c.nit})`,
      qty: 1,
      unitPrice: getCustomerDebt(c),
      subtotal: getCustomerDebt(c),
    })),
    grandTotal: totalDebt,
  });

  const exportCsv = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    if (subTab === 'cxc') {
      downloadCsvUtf8(
        `reporte_facturas_cxc_${stamp}.csv`,
        ['Factura', 'Fecha Emisión', 'Cliente', 'NIT', 'Total Factura', 'Saldo Pendiente COP'],
        data.pendingInvoices.map((r) => [
          r.invoiceNumber || r.invoiceId,
          r.issueDate,
          r.customerName,
          r.customerNit,
          r.invoiceTotal,
          r.pendingBalance,
        ])
      );
      return;
    }
    downloadCsvUtf8(
      `reporte_clientes_cartera_${stamp}.csv`,
      [
        'Código',
        'Cliente / Razón Social',
        'NIT / Documento',
        'Teléfono',
        'Correo',
        'Cupo Crédito',
        'Deuda Actual CxC',
      ],
      filteredCustomers.map((c) => [
        c.code || c.id,
        c.name,
        c.nit,
        c.phone || '',
        c.email || '',
        c.creditLimit || 0,
        getCustomerDebt(c),
      ])
    );
  };

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Reporte de Clientes y Cartera CxC"
        subtitle="Directorio comercial, exposición crediticia, cuentas por cobrar activas y ejecución de convenios corporativos."
        pills={[
          { key: 'clientes', label: 'Clientes y Cupos', count: data.customers.length },
          { key: 'cxc', label: 'Facturas por Cobrar', count: data.pendingInvoices.length },
          { key: 'convenios', label: 'Convenios y Contratos', count: data.contracts.length },
        ]}
        activePill={subTab}
        onPillChange={(k) => setSubTab(k as 'clientes' | 'cxc' | 'convenios')}
        extraActions={
          <ReportSectionActions
            canExportCsv={canExportCsv}
            onRefresh={onRefresh}
            onExportCsv={exportCsv}
            printPayload={printPayload}
            onOpenModule={onOpenModule}
            openModuleLabel="Ir a Clientes →"
          />
        }
      />

      <PkKpiRow
        items={[
          {
            label: 'Directorio Total',
            value: `${data.customers.length} clientes`,
            color: 'var(--pk-primary)',
          },
          { label: 'Cartera CxC Activa', value: formatCop(totalDebt), color: 'var(--pk-amber)' },
          { label: 'Cuentas con Saldo', value: String(debtorsCount), color: 'var(--pk-rose)' },
          {
            label: 'Convenios Vigentes',
            value: String(data.contracts.length),
            color: 'var(--pk-emerald)',
          },
        ]}
      />

      <div className="pk-card">
        <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div className="pk-card-title">
            {subTab === 'clientes'
              ? `Estado de Clientes (${filteredCustomers.length})`
              : subTab === 'cxc'
              ? `Facturas Pendientes de Recaudo (${data.pendingInvoices.length})`
              : `Convenios Corporativos (${data.contracts.length})`}
          </div>
          <ReportFilterToolbar
            search={search}
            onSearch={setSearch}
            placeholder="Buscar cliente, NIT o teléfono..."
            extraFilter={
              subTab === 'clientes' ? (
                <div style={{ minWidth: 185 }}>
                  <PkSimpleSelect
                    compact
                    ariaLabel="Filtro cartera"
                    value={debtFilter}
                    onChange={setDebtFilter}
                    options={[
                      { value: 'ALL', label: 'Todos los clientes' },
                      { value: 'DEBT', label: 'Con deuda CxC activa' },
                      { value: 'CLEAN', label: 'Al día ($0 saldo)' },
                    ]}
                  />
                </div>
              ) : undefined
            }
          />
        </div>
        <div className="pk-card-body">
          <div className="pk-table-wrap">
            <ClientesReportTables
              subTab={subTab}
              customers={filteredCustomers}
              pendingInvoices={data.pendingInvoices}
              contracts={data.contracts}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
