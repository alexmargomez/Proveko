import React, { useMemo, useState } from 'react';
import { PkKpiRow, PkLiveHeader, downloadCsvUtf8, formatCop } from '@platform/ui-sdk';
import { buildMenuServicesCsv } from '../../domain/documents';
import type { MenuItem } from '../../domain/models';

export interface MenuServicesProps {
  menuItems: MenuItem[];
  nextMenuCode: string;
  busy: boolean;
  onOpenNewItem: () => void;
  onEditItem: (item: MenuItem) => void;
  onDeleteItem: (item: MenuItem) => void;
}

export const MenuServicesSection: React.FC<MenuServicesProps> = ({
  menuItems,
  nextMenuCode,
  busy,
  onOpenNewItem,
  onEditItem,
  onDeleteItem,
}) => {
  const [catPill, setCatPill] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const m of menuItems) {
      if (m.category) set.add(m.category);
    }
    return Array.from(set);
  }, [menuItems]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menuItems.filter((m) => {
      if (catPill !== 'ALL' && m.category !== catPill) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.code.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q)
      );
    });
  }, [menuItems, catPill, search]);

  const localItemsCount = useMemo(
    () => menuItems.filter((m) => !m.fromInventory).length,
    [menuItems]
  );
  const avgPrice = useMemo(() => {
    if (menuItems.length === 0) return 0;
    return menuItems.reduce((acc, m) => acc + m.salePrice, 0) / menuItems.length;
  }, [menuItems]);

  const handleExport = () => {
    const csv = buildMenuServicesCsv(menuItems);
    downloadCsvUtf8(csv.filename, csv.headers, csv.rows);
  };

  return (
    <div className="pk-stack">
      <PkLiveHeader
        title="Carta y Servicios Gastronómicos"
        subtitle="Catálogo completo de platos, bebidas y servicios de atención con tarifas e impuestos para comandas y facturación."
        primaryActionLabel="+ Nuevo Servicio / Plato"
        onPrimaryAction={onOpenNewItem}
        pills={[
          { key: 'ALL', label: 'Toda la Carta', count: menuItems.length },
          ...categories.map((c) => ({
            key: c,
            label: c,
            count: menuItems.filter((m) => m.category === c).length,
          })),
        ]}
        activePill={catPill}
        onPillChange={setCatPill}
        extraActions={
          <div className="pk-row-actions">
            <input
              className="pk-input"
              style={{ minWidth: 'min(100%, 230px)', minHeight: 38 }}
              placeholder="Buscar código, plato o servicio..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button
              type="button"
              className="pk-btn pk-btn-outline pk-btn-sm"
              onClick={handleExport}
            >
              CSV
            </button>
          </div>
        }
      />

      <PkKpiRow
        items={[
          { label: 'Total en Carta', value: String(menuItems.length), color: 'var(--pk-navy)' },
          {
            label: 'Platos / Servicios Propios',
            value: String(localItemsCount),
            color: 'var(--pk-primary)',
          },
          {
            label: 'Categorías Activas',
            value: String(categories.length),
            color: 'var(--pk-emerald)',
          },
          { label: 'Precio Promedio', value: formatCop(avgPrice), color: 'var(--pk-amber)' },
        ]}
      />

      <div className="pk-card">
        <div className="pk-card-head">
          <div className="pk-card-title">Listado de Platos, Bebidas y Servicios ({filtered.length})</div>
          <span className="pk-badge pk-badge-slate">Próximo Código: {nextMenuCode}</span>
        </div>
        <div className="pk-card-body">
          <div className="pk-table-wrap">
            <table className="pk-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Plato, Bebida o Servicio</th>
                  <th>Categoría</th>
                  <th>Impuesto</th>
                  <th>Precio Unitario</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.code}</strong>
                    </td>
                    <td>
                      <strong>{item.name}</strong>
                      {item.fromInventory && (
                        <div style={{ fontSize: 11, color: 'var(--pk-muted)' }}>
                          Sincronizado desde Inventario
                        </div>
                      )}
                    </td>
                    <td>{item.category}</td>
                    <td>{item.taxPct}%</td>
                    <td>
                      <strong>{formatCop(item.salePrice)}</strong>
                    </td>
                    <td>
                      {item.fromInventory ? (
                        <span className="pk-badge pk-badge-slate">Inventario</span>
                      ) : (
                        <div className="pk-row-actions">
                          <button
                            type="button"
                            className="pk-btn pk-btn-outline pk-btn-sm"
                            disabled={busy}
                            onClick={() => onEditItem(item)}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            className="pk-btn pk-btn-danger pk-btn-sm"
                            disabled={busy}
                            onClick={() => onDeleteItem(item)}
                          >
                            Eliminar
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 28 }}>
                      No se encontraron platos ni servicios para los filtros actuales.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
