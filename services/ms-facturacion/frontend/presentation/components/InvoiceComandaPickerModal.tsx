import React, { useEffect, useMemo, useState } from 'react';
import { PkModal, PkSimpleSelect, formatCop } from '@platform/ui-sdk';
import type { ComandaOrderOption } from '../../domain/models';

export interface InvoiceComandaPickerModalProps {
  open: boolean;
  onClose: () => void;
  orders: ComandaOrderOption[];
  selectedTableId: string;
  onSelectOrder: (order: ComandaOrderOption) => void;
}

export const InvoiceComandaPickerModal: React.FC<InvoiceComandaPickerModalProps> = ({
  open,
  onClose,
  orders,
  selectedTableId,
  onSelectOrder,
}) => {
  const [search, setSearch] = useState('');
  const [channelFilter, setChannelFilter] = useState('ALL');

  useEffect(() => {
    if (open) {
      setSearch('');
      setChannelFilter('ALL');
    }
  }, [open]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((ord) => {
      const ch = (ord.channel || 'MESA').toUpperCase();
      if (channelFilter !== 'ALL' && ch !== channelFilter) return false;
      if (!q) return true;
      const dishesText = (ord.items || [])
        .map((it) => `${it.name} ${it.note || ''}`)
        .join(' ')
        .toLowerCase();
      return (
        (ord.orderCode || '').toLowerCase().includes(q) ||
        ord.name.toLowerCase().includes(q) ||
        (ord.customerName || '').toLowerCase().includes(q) ||
        (ord.waiter || '').toLowerCase().includes(q) ||
        (ord.zone || '').toLowerCase().includes(q) ||
        dishesText.includes(q)
      );
    });
  }, [orders, channelFilter, search]);

  return (
    <PkModal
      open={open}
      title="🍽️ Seleccionar Orden / Cuenta Activa de Comandas"
      onClose={onClose}
      maxWidth={900}
    >
      <div className="pk-stack">
        <div className="pk-form-grid cols-2">
          <div className="pk-field">
            <label>Buscar Orden, Mesa o Cliente</label>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="🔎 Buscar por #orden, mesa, cliente, mesero o plato..."
            />
          </div>
          <PkSimpleSelect
            label="Filtrar por Canal"
            value={channelFilter}
            onChange={setChannelFilter}
            searchable={false}
            options={[
              { value: 'ALL', label: `Todas las Órdenes (${orders.length})` },
              { value: 'MESA', label: '🪑 Servicio en Salón / Mesas' },
              { value: 'DOMICILIO', label: '🛵 Domicilios' },
              { value: 'PARA_LLEVAR', label: '🛍️ Para Llevar' },
            ]}
          />
        </div>

        <div
          className="pk-table-wrap"
          style={{
            maxHeight: 390,
            overflowY: 'auto',
            border: '1px solid var(--pk-border)',
            borderRadius: 12,
          }}
        >
          <table className="pk-table">
            <thead>
              <tr>
                <th>Orden</th>
                <th>Canal</th>
                <th>Mesa / Cliente</th>
                <th>Platos y Servicios</th>
                <th>Total</th>
                <th style={{ width: 140 }}>Acción</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((ord) => {
                const ch = (ord.channel || 'MESA').toUpperCase();
                const isCurrent = ord.id === selectedTableId;
                const chLabel =
                  ch === 'DOMICILIO'
                    ? '🛵 Domicilio'
                    : ch === 'PARA_LLEVAR'
                    ? '🛍️ Para llevar'
                    : '🪑 Salón';
                return (
                  <tr key={ord.id}>
                    <td>
                      <strong>{ord.orderCode || ord.id}</strong>
                    </td>
                    <td>
                      <span
                        className={`pk-badge ${
                          ch === 'DOMICILIO'
                            ? 'pk-badge-rose'
                            : ch === 'PARA_LLEVAR'
                            ? 'pk-badge-amber'
                            : 'pk-badge-blue'
                        }`}
                      >
                        {chLabel}
                      </span>
                    </td>
                    <td>
                      <strong>{ord.name}</strong>
                      <div style={{ fontSize: 11.5, color: 'var(--pk-muted)' }}>
                        {ord.customerName ? `${ord.customerName} • ` : ''}
                        {ord.zone}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: 12.5 }}>
                        {(ord.items || [])
                          .slice(0, 3)
                          .map((it) => `${it.qty}x ${it.name}`)
                          .join(', ')}
                        {(ord.items || []).length > 3 &&
                          ` (+${ord.items.length - 3} más)`}
                      </div>
                    </td>
                    <td>
                      <strong>{formatCop(ord.total)}</strong>
                    </td>
                    <td>
                      <button
                        type="button"
                        className={
                          isCurrent
                            ? 'pk-btn pk-btn-emerald pk-btn-sm'
                            : 'pk-btn pk-btn-primary pk-btn-sm'
                        }
                        onClick={() => onSelectOrder(ord)}
                      >
                        {isCurrent ? '✓ Recargar' : '✅ Seleccionar'}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredOrders.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    style={{
                      textAlign: 'center',
                      color: 'var(--pk-muted)',
                      padding: 28,
                    }}
                  >
                    No hay órdenes de comandas abiertas con consumos pendientes para este filtro.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="pk-form-actions" style={{ marginTop: 0 }}>
          <button type="button" className="pk-btn pk-btn-outline" onClick={onClose}>
            Cerrar
          </button>
        </div>
      </div>
    </PkModal>
  );
};
