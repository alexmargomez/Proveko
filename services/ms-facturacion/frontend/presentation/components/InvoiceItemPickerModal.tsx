import React, { useEffect, useMemo, useState } from 'react';
import { PkModal, PkSimpleSelect, formatCop } from '@platform/ui-sdk';
import type { InvoiceItemRecord, ProductOption } from '../../domain/models';
import type { ItemDialogMode } from '../hooks/useInvoiceStudioState';
import { InvoiceCustomServiceForm } from './InvoiceCustomServiceForm';

export interface InvoiceItemPickerModalProps {
  open: boolean;
  mode: ItemDialogMode;
  onModeChange: (mode: ItemDialogMode) => void;
  onClose: () => void;
  hasInventario: boolean;
  products: ProductOption[];
  cart: InvoiceItemRecord[];
  rawSubtotal: number;
  onAddProduct: (product: ProductOption, qty?: number) => void;
  onAddService: (item: Omit<InvoiceItemRecord, 'workerId'>) => void;
}

export const InvoiceItemPickerModal: React.FC<InvoiceItemPickerModalProps> = ({
  open,
  mode,
  onModeChange,
  onClose,
  hasInventario,
  products,
  cart,
  rawSubtotal,
  onAddProduct,
  onAddService,
}) => {
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategory, setCatalogCategory] = useState('ALL');
  const [qtyDraftByProduct, setQtyDraftByProduct] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      setCatalogSearch('');
      setCatalogCategory('ALL');
    }
  }, [open]);

  const categoryOptions = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) {
      if (p.category && p.category.trim()) set.add(p.category.trim());
    }
    return [
      { value: 'ALL', label: 'Todas las categorías' },
      ...Array.from(set)
        .sort((a, b) => a.localeCompare(b, 'es'))
        .map((cat) => ({ value: cat, label: cat })),
    ];
  }, [products]);

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (catalogCategory !== 'ALL' && p.category !== catalogCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, catalogSearch, catalogCategory]);

  const cartQtyByProductId = useMemo(() => {
    const map: Record<string, number> = {};
    for (const it of cart) {
      if (it.productId) map[it.productId] = (map[it.productId] || 0) + it.quantity;
    }
    return map;
  }, [cart]);

  return (
    <PkModal
      open={open}
      title="📦 Seleccionar Producto del Catálogo o Servicio"
      onClose={onClose}
      maxWidth={920}
    >
      <div className="pk-stack">
        {hasInventario && (
          <div className="pk-segmented-2">
            <button
              type="button"
              className={mode === 'PRODUCTO' ? 'pk-btn pk-btn-primary' : 'pk-btn pk-btn-outline'}
              style={{ justifyContent: 'center' }}
              onClick={() => onModeChange('PRODUCTO')}
            >
              📦 Catálogo de Productos ({products.length})
            </button>
            <button
              type="button"
              className={mode === 'SERVICIO' ? 'pk-btn pk-btn-primary' : 'pk-btn pk-btn-outline'}
              style={{ justifyContent: 'center' }}
              onClick={() => onModeChange('SERVICIO')}
            >
              🛠️ Servicio o Concepto Personalizado
            </button>
          </div>
        )}

        {mode === 'PRODUCTO' && hasInventario ? (
          <div className="pk-stack">
            <div className="pk-form-grid cols-2">
              <div className="pk-field">
                <label>Buscar Producto</label>
                <input
                  autoFocus
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  placeholder="🔎 Buscar por nombre, código SKU o categoría..."
                />
              </div>
              <PkSimpleSelect
                label="Filtrar por Categoría"
                value={catalogCategory}
                onChange={setCatalogCategory}
                options={categoryOptions}
                searchable={categoryOptions.length > 6}
              />
            </div>

            <div
              className="pk-table-wrap"
              style={{ maxHeight: 380, overflowY: 'auto', border: '1px solid var(--pk-border)', borderRadius: 12 }}
            >
              <table className="pk-table">
                <thead>
                  <tr>
                    <th>SKU</th>
                    <th>Producto / Categoría</th>
                    <th>Stock</th>
                    <th>IVA</th>
                    <th>Precio Unitario</th>
                    <th style={{ width: 110 }}>Cant.</th>
                    <th style={{ width: 130 }}>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCatalog.map((p) => {
                    const draftQty = qtyDraftByProduct[p.id] ?? '1';
                    const inCartQty = cartQtyByProductId[p.id] || 0;
                    return (
                      <tr key={p.id}>
                        <td><span className="pk-badge pk-badge-slate">{p.code}</span></td>
                        <td>
                          <strong>{p.name}</strong>
                          <div style={{ fontSize: 11.5, color: 'var(--pk-muted)' }}>
                            {p.category}
                            {inCartQty > 0 && (
                              <span style={{ marginLeft: 8, color: 'var(--pk-emerald)', fontWeight: 800 }}>
                                • En factura: {inCartQty} und.
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          <span className={`pk-badge ${p.stock > p.minStock ? 'pk-badge-emerald' : 'pk-badge-amber'}`}>
                            {p.stock}
                          </span>
                        </td>
                        <td>{p.taxPct}%</td>
                        <td><strong>{formatCop(p.salePrice)}</strong></td>
                        <td>
                          <input
                            type="number"
                            min={1}
                            value={draftQty}
                            onChange={(e) =>
                              setQtyDraftByProduct((prev) => ({ ...prev, [p.id]: e.target.value }))
                            }
                            style={{ width: 76, padding: '6px 8px', borderRadius: 8, border: '1px solid var(--pk-border-strong)' }}
                          />
                        </td>
                        <td>
                          <button
                            type="button"
                            className="pk-btn pk-btn-primary pk-btn-sm"
                            onClick={() => {
                              onAddProduct(p, Number(draftQty || 1));
                              setQtyDraftByProduct((prev) => ({ ...prev, [p.id]: '1' }));
                            }}
                          >
                            + Agregar
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredCatalog.length === 0 && (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', color: 'var(--pk-muted)', padding: 28 }}>
                        No se encontraron productos para el filtro actual.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', paddingTop: 8, borderTop: '1px solid var(--pk-border)' }}>
              <div style={{ fontSize: 13, color: 'var(--pk-muted)' }}>
                Ítems en la factura: <strong>{cart.length}</strong> • Subtotal:{' '}
                <strong style={{ color: 'var(--pk-navy)' }}>{formatCop(rawSubtotal)}</strong>
              </div>
              <button type="button" className="pk-btn pk-btn-emerald" onClick={onClose}>
                ✅ Listo, volver a la factura
              </button>
            </div>
          </div>
        ) : (
          <InvoiceCustomServiceForm onClose={onClose} onAddService={onAddService} />
        )}
      </div>
    </PkModal>
  );
};
