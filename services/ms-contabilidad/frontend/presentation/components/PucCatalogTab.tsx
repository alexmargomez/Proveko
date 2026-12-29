import React from 'react';
import type { PucAccount } from '../../domain/models';

interface PucCatalogTabProps {
  accounts: PucAccount[];
  search: string;
  onSearchChange: (val: string) => void;
  onOpenNewAccount: () => void;
}

export const PucCatalogTab: React.FC<PucCatalogTabProps> = ({
  accounts,
  search,
  onSearchChange,
  onOpenNewAccount,
}) => (
  <div className="pk-card">
    <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 12 }}>
      <div className="pk-card-title">Plan Único de Cuentas — PUC Colombia ({accounts.length})</div>
      <div className="pk-row-actions">
        <input
          className="pk-input"
          style={{ minWidth: 'min(100%, 240px)', minHeight: 36 }}
          placeholder="Buscar código PUC o denominación..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        <button
          type="button"
          className="pk-btn pk-btn-primary pk-btn-sm"
          onClick={onOpenNewAccount}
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
            {accounts.map((a) => {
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
                    <span className={`pk-badge ${isCredit ? 'pk-badge-amber' : 'pk-badge-emerald'}`}>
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
);
