import React from 'react';
import { FeatureGate, formatCop } from '@platform/ui-sdk';
import { KITCHEN_NOTE_PRESETS, type MenuItem } from '../../domain/models';

interface OrderStudioMenuCatalogProps {
  menuCategories: string[];
  selectedCategory: string;
  onCategoryChange: (cat: string) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  quickNote: string;
  onQuickNoteChange: (note: string) => void;
  items: MenuItem[];
  onAddDish: (dish: MenuItem) => void;
  onCreateDish: () => void;
}

export const OrderStudioMenuCatalog: React.FC<OrderStudioMenuCatalogProps> = ({
  menuCategories,
  selectedCategory,
  onCategoryChange,
  searchQuery,
  onSearchChange,
  quickNote,
  onQuickNoteChange,
  items,
  onAddDish,
  onCreateDish,
}) => (
  <div className="pk-card">
    <div className="pk-card-head" style={{ flexWrap: 'wrap', gap: 10 }}>
      <div className="pk-card-title">Carta Interactiva de Platos y Servicios</div>
      <div className="pk-row-actions" style={{ flex: '1 1 auto', justifyContent: 'flex-end' }}>
        <input
          className="pk-input"
          style={{ flex: '1 1 180px', maxWidth: 260, minWidth: 0 }}
          placeholder="Buscar en la carta..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
        <button
          type="button"
          className="pk-btn pk-btn-outline pk-btn-sm"
          onClick={onCreateDish}
        >
          + Nuevo Servicio / Plato
        </button>
      </div>
    </div>

    <div className="pk-card-body">
      <div className="pk-pill-tabs" style={{ marginBottom: 14 }}>
        {menuCategories.map((cat) => (
          <button
            key={cat}
            type="button"
            className={`pk-pill-tab${selectedCategory === cat ? ' active' : ''}`}
            onClick={() => onCategoryChange(cat)}
          >
            {cat === 'TODAS' ? 'Toda la Carta' : cat}
          </button>
        ))}
      </div>

      <FeatureGate module="mapa_mesas" feature="notas_preparacion">
        <div
          style={{
            background: '#fffbeb',
            border: '1px solid #fde68a',
            borderRadius: 12,
            padding: '10px 12px',
            marginBottom: 16,
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 800, color: '#92400e', marginBottom: 6 }}>
            Nota rápida para el próximo plato a agregar (opcional)
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              className="pk-input"
              style={{ flex: '1 1 200px', minWidth: 0, background: '#ffffff' }}
              value={quickNote}
              onChange={(e) => onQuickNoteChange(e.target.value)}
              placeholder="Ej: Término 3/4, sin cebolla, salsa aparte..."
            />
            {KITCHEN_NOTE_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                className="pk-btn pk-btn-outline pk-btn-sm"
                onClick={() => onQuickNoteChange(preset)}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      </FeatureGate>

      {items.length === 0 ? (
        <div className="pk-kanban-empty">
          No hay ítems en esta categoría. Usa &quot;+ Nuevo Servicio / Plato&quot; para ampliar la carta.
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 200px), 1fr))',
            gap: 12,
          }}
        >
          {items.map((dish) => (
            <div
              key={dish.id}
              style={{
                border: '1px solid #dbe3ee',
                borderRadius: 14,
                padding: 14,
                background: '#ffffff',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                  <span className="pk-badge pk-badge-slate">{dish.code}</span>
                  <span style={{ fontSize: 11, color: 'var(--pk-muted)', fontWeight: 700 }}>
                    {dish.taxPct}% Imp.
                  </span>
                </div>
                <div style={{ fontWeight: 800, fontSize: 14, color: '#0f172a', marginTop: 8 }}>
                  {dish.name}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--pk-muted)', marginTop: 3 }}>
                  {dish.category}
                </div>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingTop: 8,
                  borderTop: '1px dashed #e2e8f0',
                }}
              >
                <strong style={{ fontSize: 15, color: 'var(--pk-navy)' }}>
                  {formatCop(dish.salePrice)}
                </strong>
                <button
                  type="button"
                  className="pk-btn pk-btn-primary pk-btn-sm"
                  onClick={() => onAddDish(dish)}
                >
                  + Agregar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  </div>
);
