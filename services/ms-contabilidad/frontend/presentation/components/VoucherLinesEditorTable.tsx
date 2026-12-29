import React, { useMemo } from 'react';
import { PkSimpleSelect } from '@platform/ui-sdk';
import type { DraftVoucherLine, PucAccount } from '../../domain/models';
import { makeDraftLine } from '../../domain/rules';

interface VoucherLinesEditorTableProps {
  accounts: PucAccount[];
  concept: string;
  lines: DraftVoucherLine[];
  onLinesChange: React.Dispatch<React.SetStateAction<DraftVoucherLine[]>>;
  onOpenNewPucAccount: () => void;
}

export const VoucherLinesEditorTable: React.FC<VoucherLinesEditorTableProps> = ({
  accounts,
  concept,
  lines,
  onLinesChange,
  onOpenNewPucAccount,
}) => {
  const accountOptions = useMemo(
    () =>
      accounts.map((a) => ({
        value: a.id,
        label: `${a.code} — ${a.name}`,
        sublabel: a.category,
      })),
    [accounts]
  );

  return (
    <div className="pk-card">
      <div className="pk-card-head">
        <div className="pk-card-title">2. Imputación Contable PUC ({lines.length} líneas)</div>
        <button
          type="button"
          className="pk-btn pk-btn-primary pk-btn-sm"
          onClick={() =>
            onLinesChange((prev) => [...prev, makeDraftLine(accounts[0]?.id || '', '', '')])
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
                        onLinesChange((prev) =>
                          prev.map((r) => (r.draftId === ln.draftId ? { ...r, accountId: accId } : r))
                        )
                      }
                      options={accountOptions}
                      onCreateNew={onOpenNewPucAccount}
                      createLabel="+ Nueva Subcuenta PUC"
                    />
                  </td>
                  <td>
                    <input
                      className="pk-input"
                      placeholder={concept || 'Detalle de la imputación...'}
                      value={ln.description}
                      onChange={(e) =>
                        onLinesChange((prev) =>
                          prev.map((r) =>
                            r.draftId === ln.draftId ? { ...r, description: e.target.value } : r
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
                        onLinesChange((prev) =>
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
                        onLinesChange((prev) =>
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
                        onLinesChange((prev) => prev.filter((r) => r.draftId !== ln.draftId))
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
  );
};
