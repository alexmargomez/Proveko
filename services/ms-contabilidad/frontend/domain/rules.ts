import type {
  AccountingVoucher,
  AuxiliaryLedgerRow,
  DraftVoucherLine,
  PucAccount,
  VoucherLine,
} from './models';

export * from './taxRules';

export function effectiveVoucherLines(v: AccountingVoucher): VoucherLine[] {
  if (v.lines && v.lines.length >= 2) {
    return v.lines;
  }
  return [
    {
      lineNumber: 1,
      accountId: v.debitAccountId,
      accountCode: v.debitAccountCode,
      accountName: v.debitAccountName,
      thirdPartyName: v.thirdPartyName,
      thirdPartyNit: v.thirdPartyNit,
      costCenter: v.costCenter || 'General',
      description: v.concept,
      debit: v.amount,
      credit: 0,
    },
    {
      lineNumber: 2,
      accountId: v.creditAccountId,
      accountCode: v.creditAccountCode,
      accountName: v.creditAccountName,
      thirdPartyName: v.thirdPartyName,
      thirdPartyNit: v.thirdPartyNit,
      costCenter: v.costCenter || 'General',
      description: v.concept,
      debit: 0,
      credit: v.amount,
    },
  ];
}

export function makeDraftLine(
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

export type VoucherTemplateKind = 'libre' | 'venta_iva' | 'honorarios' | 'compra_inv';

export function buildVoucherTemplate(
  template: VoucherTemplateKind | undefined,
  accounts: PucAccount[]
): { voucherType: string; concept: string; lines: DraftVoucherLine[] } {
  const findAccIdByCode = (code: string) =>
    accounts.find((a) => a.code === code)?.id || accounts[0]?.id || '';

  if (template === 'venta_iva') {
    return {
      voucherType: 'CI',
      concept: 'Factura de venta gravada con IVA 19% y anticipo Retefuente 2.5%',
      lines: [
        makeDraftLine(findAccIdByCode('111005'), '1165000', '', 'Recaudo neto en bancos'),
        makeDraftLine(findAccIdByCode('135515'), '25000', '', 'Anticipo Retefuente 2.5%'),
        makeDraftLine(findAccIdByCode('413505'), '', '1000000', 'Ingreso operacional'),
        makeDraftLine(findAccIdByCode('240805'), '', '190000', 'IVA generado 19%'),
      ],
    };
  }
  if (template === 'honorarios') {
    return {
      voucherType: 'CC',
      concept: 'Causación honorarios profesionales con IVA 19%, Retefuente 11% y ReteICA',
      lines: [
        makeDraftLine(findAccIdByCode('511025'), '1000000', '', 'Honorarios profesionales'),
        makeDraftLine(findAccIdByCode('240810'), '190000', '', 'IVA descontable 19%'),
        makeDraftLine(findAccIdByCode('236515'), '', '110000', 'Retefuente honorarios 11%'),
        makeDraftLine(findAccIdByCode('236805'), '', '9660', 'ReteICA 9.66x1000'),
        makeDraftLine(findAccIdByCode('233525'), '', '1070340', 'Cuenta por pagar consultor'),
      ],
    };
  }
  if (template === 'compra_inv') {
    return {
      voucherType: 'CC',
      concept: 'Compra de inventario con IVA descontable 19% y Retefuente 2.5%',
      lines: [
        makeDraftLine(findAccIdByCode('143505'), '2000000', '', 'Ingreso mercancías bodega'),
        makeDraftLine(findAccIdByCode('240810'), '380000', '', 'IVA descontable compras 19%'),
        makeDraftLine(findAccIdByCode('236540'), '', '50000', 'Retefuente compras 2.5%'),
        makeDraftLine(findAccIdByCode('220505'), '', '2330000', 'Proveedores nacionales'),
      ],
    };
  }
  return {
    voucherType: 'CD',
    concept: '',
    lines: [
      makeDraftLine(accounts[0]?.id || '', '', ''),
      makeDraftLine(accounts[1]?.id || accounts[0]?.id || '', '', ''),
    ],
  };
}

export function computeDraftVoucherTotals(lines: DraftVoucherLine[]): {
  sumDebits: number;
  sumCredits: number;
  diffBalance: number;
  isBalanced: boolean;
} {
  const sumDebits = lines.reduce((acc, l) => {
    const n = Number(l.debit || 0);
    return acc + (Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0);
  }, 0);
  const sumCredits = lines.reduce((acc, l) => {
    const n = Number(l.credit || 0);
    return acc + (Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : 0);
  }, 0);
  const diffBalance = Math.round((sumDebits - sumCredits) * 100) / 100;
  return {
    sumDebits,
    sumCredits,
    diffBalance,
    isBalanced: sumDebits > 0 && Math.abs(diffBalance) < 0.01,
  };
}

export function buildAuxiliaryLedgerRows(
  vouchers: AccountingVoucher[],
  query: string
): AuxiliaryLedgerRow[] {
  const q = query.trim().toLowerCase();
  const out: AuxiliaryLedgerRow[] = [];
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
}
