import React, { useId, useMemo } from 'react';
import { normalizeSearchToken } from '../../domain/formatters';
import { InternalSelect2Control, type Select2Entry } from './Select2Core';

export interface PkSelectProps<T> {
  readonly label: string;
  readonly items: readonly T[];
  readonly value: string;
  readonly onChange: (newValue: string) => void;
  readonly getValue: (item: T) => string;
  readonly getLabel: (item: T) => string;
  readonly onCreateNew?: () => void;
  readonly createLabel?: string;
  readonly searchable?: boolean;
  readonly emptyLabel?: string;
  readonly placeholder?: string;
  readonly disabled?: boolean;
}

export function PkSelect<T>({
  label,
  items,
  value,
  onChange,
  getValue,
  getLabel,
  onCreateNew,
  createLabel = '+ Nuevo',
  searchable = true,
  emptyLabel,
  placeholder,
  disabled = false,
}: PkSelectProps<T>): React.ReactElement {
  const selectId = useId();
  const entries = useMemo<Select2Entry[]>(() => {
    const list: Select2Entry[] = [];
    if (emptyLabel !== undefined) {
      list.push({
        value: '',
        label: emptyLabel,
        searchText: normalizeSearchToken(emptyLabel),
      });
    }
    for (const item of items) {
      const v = getValue(item);
      const lbl = getLabel(item);
      list.push({
        value: v,
        label: lbl,
        searchText: normalizeSearchToken(`${lbl} ${v}`),
      });
    }
    return list;
  }, [items, emptyLabel, getValue, getLabel]);

  return (
    <div className="pk-field">
      <label htmlFor={selectId}>
        <span>{label}</span>
        {onCreateNew && (
          <button
            type="button"
            onClick={onCreateNew}
            style={{
              border: 'none',
              background: 'none',
              color: 'var(--pk-primary)',
              fontWeight: 800,
              fontSize: 11,
              cursor: 'pointer',
              padding: 0,
              textTransform: 'none',
            }}
          >
            {createLabel}
          </button>
        )}
      </label>
      <InternalSelect2Control
        id={selectId}
        ariaLabel={label}
        entries={entries}
        value={value}
        onChange={onChange}
        placeholder={placeholder || emptyLabel || 'Seleccionar opción...'}
        allowClear={emptyLabel !== undefined}
        searchable={searchable}
        disabled={disabled}
        onCreateNew={onCreateNew}
        createLabel={createLabel}
      />
    </div>
  );
}
