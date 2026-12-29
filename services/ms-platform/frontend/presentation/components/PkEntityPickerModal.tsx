import React, { useMemo, useState } from 'react';
import { normalizeSearchToken } from '../../domain/formatters';
import { PkModal } from './PkModal';

export interface PkEntityPickerItem {
  readonly id: string;
  readonly title: string;
  readonly subtitle?: string;
  readonly badge?: string;
  readonly meta?: string;
  readonly searchText?: string;
}

export interface PkEntityPickerModalProps {
  readonly open: boolean;
  readonly title: string;
  readonly searchPlaceholder?: string;
  readonly emptyLabel?: string;
  readonly items: readonly PkEntityPickerItem[];
  readonly selectedId?: string;
  readonly onSelect: (id: string) => void;
  readonly onClose: () => void;
  readonly maxWidth?: number;
}

export const PkEntityPickerModal: React.FC<PkEntityPickerModalProps> = ({
  open,
  title,
  searchPlaceholder = 'Buscar por nombre, código o referencia...',
  emptyLabel = 'No se encontraron elementos disponibles.',
  items,
  selectedId,
  onSelect,
  onClose,
  maxWidth = 760,
}) => {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = normalizeSearchToken(query);
    if (!q) return items;
    const words = q.split(/\s+/).filter(Boolean);
    return items.filter((item) => {
      const haystack = normalizeSearchToken(
        `${item.title} ${item.subtitle || ''} ${item.badge || ''} ${item.meta || ''} ${item.searchText || ''} ${item.id}`
      );
      return words.every((w) => haystack.includes(w));
    });
  }, [items, query]);

  return (
    <PkModal open={open} title={title} onClose={onClose} maxWidth={maxWidth}>
      <div className="pk-picker-shell">
        <div className="pk-field" style={{ marginBottom: 12 }}>
          <input
            type="text"
            value={query}
            placeholder={searchPlaceholder}
            onChange={(ev) => setQuery(ev.target.value)}
            autoFocus
          />
        </div>
        <div className="pk-picker-list">
          {filtered.length === 0 ? (
            <div className="pk-empty-state">{emptyLabel}</div>
          ) : (
            filtered.map((item) => {
              const isSelected = selectedId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`pk-picker-row${isSelected ? ' selected' : ''}`}
                  onClick={() => {
                    onSelect(item.id);
                    setQuery('');
                    onClose();
                  }}
                >
                  <div className="pk-picker-main">
                    <div className="pk-picker-title">{item.title}</div>
                    {item.subtitle && <div className="pk-picker-sub">{item.subtitle}</div>}
                  </div>
                  <div className="pk-picker-aside">
                    {item.badge && <span className="pk-badge pk-badge-blue">{item.badge}</span>}
                    {item.meta && <span className="pk-picker-meta pk-num">{item.meta}</span>}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </PkModal>
  );
};
