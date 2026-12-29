import type {
  AccountBalance,
  BatchNitValidationRow,
  CreateVoucherInput,
  PucAccount,
  TaxDraftSummary,
  TaxRetention,
  ThirdPartyCertificate,
  UgppAuditResult,
  UgppEmployeeRowInput,
} from './models';

const DIAN_WEIGHTS = [3, 7, 13, 17, 19, 23, 29, 37, 41, 43, 47, 53, 59, 67, 71];

export function computeClientNitDv(raw: string): {
  digits: string;
  dv: string;
  formatted: string;
} {
  const cleanPart = (raw || '').split('-')[0].replace(/\D/g, '');
  if (cleanPart.length < 5 || cleanPart.length > 15) {
    return { digits: cleanPart, dv: '', formatted: cleanPart };
  }
  if (cleanPart.startsWith('222222222')) {
    return { digits: '222222222', dv: '', formatted: '222222222' };
  }
  let sum = 0;
  for (let i = 0; i < cleanPart.length; i++) {
    const d = Number(cleanPart[cleanPart.length - 1 - i]);
    sum += d * DIAN_WEIGHTS[i];
  }
  const rem = sum % 11;
  const dv = String(rem > 1 ? 11 - rem : rem);
  return { digits: cleanPart, dv, formatted: `${cleanPart}-${dv}` };
}

export function validateBatchNits(batchText: string): BatchNitValidationRow[] {
  return batchText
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
}

export function makeUgppRow(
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

export function computeLiveRetainedAmount(baseAmount: string, ratePct: string): number {
  const base = Number(baseAmount || 0);
  const rate = Number(ratePct || 0);
  if (!Number.isFinite(base) || !Number.isFinite(rate) || base <= 0 || rate <= 0) return 0;
  return Math.round(base * (rate / 100));
}

export function computeTaxDraftFromBalances(balances: AccountBalance[]): TaxDraftSummary {
  const sumByPrefix = (prefix: string) =>
    balances
      .filter((b) => b.code.startsWith(prefix))
      .reduce((acc, b) => acc + Math.max(0, Number(b.netBalance || 0)), 0);

  const ivaGenerado = sumByPrefix('240805');
  const ivaDescontable = balances
    .filter((b) => b.code.startsWith('240810'))
    .reduce((acc, b) => acc + Math.max(0, Number(b.totalDebits - b.totalCredits || 0)), 0);

  return {
    ivaGenerado,
    ivaDescontable,
    ivaSaldoPagar: Math.max(0, ivaGenerado - ivaDescontable),
    ivaSaldoFavor: Math.max(0, ivaDescontable - ivaGenerado),
    retefuenteHonorarios: sumByPrefix('236515'),
    retefuenteServicios: sumByPrefix('236525'),
    retefuenteArrendamientos: sumByPrefix('236530'),
    retefuenteCompras: sumByPrefix('236540'),
    retefuenteTotalPuc: sumByPrefix('2365'),
    reteicaPuc: sumByPrefix('2368'),
    anticipoRetefuenteFavor: sumByPrefix('135515'),
    rentaEstimadaPuc: sumByPrefix('2404'),
  };
}

export function groupCertificatesByThirdParty(retentions: TaxRetention[]): ThirdPartyCertificate[] {
  const map = new Map<string, ThirdPartyCertificate>();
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
}

export function buildSuggestedPayrollVoucherInput(
  result: UgppAuditResult,
  accounts: PucAccount[]
): CreateVoucherInput {
  const resolvedLines = result.suggestedVoucher.map((ln) => {
    const match = accounts.find((a) => a.id === ln.accountId || a.code === ln.accountId);
    return {
      accountId: match ? match.id : ln.accountId,
      thirdPartyName: 'Nómina General y PILA UGPP',
      thirdPartyNit: '222222222',
      costCenter: 'Administración',
      description: ln.description,
      debit: ln.debit,
      credit: ln.credit,
    };
  });
  return {
    voucherType: 'NOM',
    costCenter: 'Administración',
    periodYm: result.periodYm || new Date().toISOString().slice(0, 7),
    thirdPartyName: 'Nómina General y PILA UGPP',
    thirdPartyNit: '222222222',
    concept: `Causación nómina y seguridad social auditada UGPP (${result.employeesCount} colaboradores)`,
    lines: resolvedLines,
  };
}
