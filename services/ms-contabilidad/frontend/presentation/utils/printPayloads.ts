import { formatCop } from '@platform/ui-sdk';
import type {
  AccountBalance,
  AccountingVoucher,
  FinancialStatementsSummary,
  RstSimulationResult,
  SanctionCalcResult,
  TaxDraftSummary,
  ThirdPartyCertificate,
  WorkingPaper,
} from '../../domain/models';
import { effectiveVoucherLines } from '../../domain/rules';

export function buildVoucherPrintPayload(v: AccountingVoucher): Record<string, unknown> {
  const lines = effectiveVoucherLines(v);
  return {
    document_type: `COMPROBANTE CONTABLE (${v.voucherType || 'CD'})`,
    layout_variant: 'carta_membrete',
    document_number: v.code,
    issue_date: v.createdAt,
    customer_name: v.thirdPartyName || 'Tercero General',
    customer_nit: v.thirdPartyNit || '222222222',
    payment_method: `Partida Doble · ${lines.length} líneas PUC`,
    extra_fields: {
      'Tipo Comprobante': v.voucherType || 'CD',
      'Periodo Contable': v.periodYm || (v.createdAt || '').slice(0, 7),
      'Centro de Costo': v.costCenter || 'General',
      Concepto: v.concept,
      'Suma Débitos': formatCop(v.amount),
      'Suma Créditos': formatCop(v.amount),
    },
    items: lines.map((ln) => ({
      code: ln.accountCode,
      description: `${ln.accountName} — ${ln.description} [${ln.debit > 0 ? 'DÉBITO' : 'CRÉDITO'}]`,
      quantity: 1,
      unit_price: ln.debit > 0 ? ln.debit : ln.credit,
      subtotal: ln.debit > 0 ? ln.debit : ln.credit,
    })),
    subtotal: v.amount,
    grand_total: v.amount,
    notes: `Asiento contable cuadrado en partida doble (${formatCop(v.amount)} DB = ${formatCop(v.amount)} CR).`,
  };
}

export function buildFinancialStatementPrintPayload(
  balances: AccountBalance[],
  subTab: string,
  summary: FinancialStatementsSummary
): Record<string, unknown> {
  const nowIso = new Date().toISOString();
  return {
    document_type:
      subTab === 'pyg'
        ? 'ESTADO DE RESULTADOS INTEGRAL (PyG)'
        : subTab === 'balance_general'
        ? 'ESTADO DE SITUACIÓN FINANCIERA (BALANCE GENERAL)'
        : 'BALANCE DE PRUEBA CONTABLE PUC',
    layout_variant: 'carta_membrete',
    document_number: `EF-${nowIso.slice(0, 10)}`,
    issue_date: nowIso.slice(0, 16).replace('T', ' '),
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
      ? `Sumas iguales verificadas: Débitos ${formatCop(summary.totalDebits)} = Créditos ${formatCop(summary.totalCredits)}.`
      : 'Revisar saldos iniciales.',
  };
}

export function buildForm300PrintPayload(
  taxDraft: TaxDraftSummary,
  todayYM: string
): Record<string, unknown> {
  return {
    document_type: 'BORRADOR TRIBUTARIO FORMULARIO 300 (IVA)',
    layout_variant: 'carta_membrete',
    document_number: `F300-${todayYM}`,
    issue_date: todayYM,
    customer_name: 'Papel de Trabajo Impuesto sobre las Ventas (IVA)',
    customer_nit: 'PUC Clase 2408',
    payment_method: 'Liquidación desde Mayor PUC',
    items: [
      { code: '240805', description: 'IVA Generado en Ventas y Operaciones Gravadas', quantity: 1, unit_price: taxDraft.ivaGenerado, subtotal: taxDraft.ivaGenerado },
      { code: '240810', description: '(-) IVA Descontable por Compras y Servicios', quantity: 1, unit_price: taxDraft.ivaDescontable, subtotal: taxDraft.ivaDescontable },
    ],
    subtotal: taxDraft.ivaGenerado,
    grand_total: taxDraft.ivaSaldoPagar > 0 ? taxDraft.ivaSaldoPagar : taxDraft.ivaSaldoFavor,
    notes:
      taxDraft.ivaSaldoPagar > 0
        ? `Saldo neto estimado a pagar DIAN Formulario 300: ${formatCop(taxDraft.ivaSaldoPagar)}`
        : `Saldo neto estimado a favor en IVA: ${formatCop(taxDraft.ivaSaldoFavor)}`,
  };
}

export function buildForm350PrintPayload(
  taxDraft: TaxDraftSummary,
  todayYM: string
): Record<string, unknown> {
  return {
    document_type: 'BORRADOR TRIBUTARIO FORMULARIO 350 (RETEFUENTE)',
    layout_variant: 'carta_membrete',
    document_number: `F350-${todayYM}`,
    issue_date: todayYM,
    customer_name: 'Papel de Trabajo Mensual Retenciones por Pagar',
    customer_nit: 'PUC 2365 / 2368',
    payment_method: 'Conciliación Mayor PUC vs Auxiliar',
    items: [
      { code: '236515', description: 'Retención por Honorarios y Comisiones', quantity: 1, unit_price: taxDraft.retefuenteHonorarios, subtotal: taxDraft.retefuenteHonorarios },
      { code: '236525', description: 'Retención por Servicios Generales', quantity: 1, unit_price: taxDraft.retefuenteServicios, subtotal: taxDraft.retefuenteServicios },
      { code: '236530', description: 'Retención por Arrendamientos', quantity: 1, unit_price: taxDraft.retefuenteArrendamientos, subtotal: taxDraft.retefuenteArrendamientos },
      { code: '236540', description: 'Retención por Compras', quantity: 1, unit_price: taxDraft.retefuenteCompras, subtotal: taxDraft.retefuenteCompras },
    ],
    subtotal: taxDraft.retefuenteTotalPuc,
    grand_total: taxDraft.retefuenteTotalPuc,
    notes: `ReteICA municipal pendiente (2368): ${formatCop(taxDraft.reteicaPuc)}. Anticipos Retefuente a favor (135515): ${formatCop(taxDraft.anticipoRetefuenteFavor)}.`,
  };
}

export function buildRetentionCertificatePrintPayload(
  cert: ThirdPartyCertificate,
  todayYM: string
): Record<string, unknown> {
  return {
    document_type: 'CERTIFICADO ANUAL DE RETENCIÓN EN LA FUENTE E ICA (ART. 381 E.T.)',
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
      description: `${it.periodYm} · ${it.conceptName} (Base ${formatCop(it.baseAmount)} · Tarifa ${it.ratePct}%)`,
      quantity: 1,
      unit_price: it.retainedAmount,
      subtotal: it.retainedAmount,
    })),
    subtotal: cert.totalRetained,
    grand_total: cert.totalRetained,
    notes: 'Certificado expedido conforme al Artículo 381 del Estatuto Tributario Nacional. No requiere firma autógrafa según Artículo 10 del Decreto 836 de 1991.',
  };
}

export function buildRstStudyPrintPayload(
  rstResult: RstSimulationResult,
  todayYM: string
): Record<string, unknown> {
  return {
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
        description: `Régimen Ordinario (Renta 35% ${formatCop(rstResult.ordinaryIncomeTax35)} + ICA ${formatCop(rstResult.ordinaryIcaTax)} · Tasa efectiva ${rstResult.ordinaryEffectivePct}%)`,
        quantity: 1,
        unit_price: rstResult.ordinaryTotalTax,
        subtotal: rstResult.ordinaryTotalTax,
      },
      {
        code: 'RST-2277',
        description: rstResult.eligibleForRst
          ? `Régimen Simple (${rstResult.rstAppliedRatePct}% bruto menos descuento pensión ${formatCop(rstResult.rstPensionDiscount)} · Tasa efectiva ${rstResult.rstEffectivePct}%)`
          : `No elegible en RST: ${rstResult.ineligibilityReason}`,
        quantity: 1,
        unit_price: rstResult.rstNetTax,
        subtotal: rstResult.rstNetTax,
      },
    ],
    subtotal: rstResult.ordinaryTotalTax,
    grand_total: rstResult.recommendedRegime.includes('SIMPLE') ? rstResult.rstNetTax : rstResult.ordinaryTotalTax,
    notes: rstResult.recommendationExplanation,
  };
}

export function buildSanctionPrintPayload(
  sanctionResult: SanctionCalcResult,
  todayYM: string
): Record<string, unknown> {
  return {
    document_type: 'PAPEL DE TRABAJO LIQUIDACIÓN DE SANCIÓN TRIBUTARIA',
    layout_variant: 'carta_membrete',
    document_number: `SANC-${todayYM}`,
    issue_date: todayYM,
    customer_name: sanctionResult.normativeBasis,
    customer_nit: `Sanción mínima 10 UVT: ${formatCop(sanctionResult.minimumSanction10Uvt)}`,
    payment_method: `Factor Art. 640 E.T.: ${sanctionResult.art640FactorApplied * 100}%`,
    items: [
      { code: 'BASE', description: 'Sanción base calculada antes de gradualidad', quantity: 1, unit_price: sanctionResult.baseCalculated, subtotal: sanctionResult.baseCalculated },
      { code: 'ART640', description: `Valor tras reducción Art. 640 E.T. (Factor ${sanctionResult.art640FactorApplied})`, quantity: 1, unit_price: sanctionResult.afterArt640, subtotal: sanctionResult.afterArt640 },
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
  };
}

export function buildWorkingPaperPrintPayload(wp: WorkingPaper): Record<string, unknown> {
  return {
    document_type: `PAPEL DE TRABAJO CONTABLE (${wp.paperType})`,
    layout_variant: 'carta_membrete',
    document_number: wp.code,
    issue_date: wp.createdAt,
    customer_name: wp.title,
    customer_nit: wp.thirdPartyNit || wp.periodYm,
    payment_method: `Elaborado por: ${wp.createdBy}`,
    items: Object.entries(wp.payload || {}).map(([k, v]) => ({
      code: k.slice(0, 12).toUpperCase(),
      description: `${k}: ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`,
      quantity: 1,
      unit_price: typeof v === 'number' ? v : 0,
      subtotal: typeof v === 'number' ? v : 0,
    })),
    subtotal: wp.summaryValue,
    grand_total: wp.summaryValue,
    notes: wp.verdict,
  };
}
