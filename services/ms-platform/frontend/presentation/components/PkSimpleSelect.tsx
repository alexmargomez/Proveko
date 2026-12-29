import React, { useId, useMemo } from 'react';
import { normalizeSearchToken } from '../../domain/formatters';
import { InternalSelect2Control, type Select2Entry } from './Select2Core';

export interface PkSimpleOption {
  readonly value: string;
  readonly label: string;
  readonly sublabel?: string;
}

export interface PkSimpleSelectProps {
  readonly label?: string;
  readonly ariaLabel?: string;
  readonly options: readonly PkSimpleOption[];
  readonly value: string;
  readonly onChange: (newValue: string) => void;
  readonly placeholder?: string;
  readonly allowClear?: boolean;
  readonly searchable?: boolean;
  readonly disabled?: boolean;
  readonly compact?: boolean;
  readonly onCreateNew?: () => void;
  readonly createLabel?: string;
}

export const PkSimpleSelect: React.FC<PkSimpleSelectProps> = ({
  label,
  ariaLabel,
  options,
  value,
  onChange,
  placeholder = 'Seleccionar opción...',
  allowClear = false,
  searchable = true,
  disabled = false,
  compact = false,
  onCreateNew,
  createLabel = '+ Nuevo',
}) => {
  const selectId = useId();
  const entries = useMemo<Select2Entry[]>(
    () =>
      options.map((opt) => ({
        value: opt.value,
        label: opt.label,
        sublabel: opt.sublabel,
        searchText: normalizeSearchToken(`${opt.label} ${opt.sublabel || ''} ${opt.value}`),
      })),
    [options]
  );

  const control = (
    <InternalSelect2Control
      id={selectId}
      ariaLabel={label || ariaLabel || placeholder}
      entries={entries}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      allowClear={allowClear}
      searchable={searchable}
      disabled={disabled}
      compact={compact}
      onCreateNew={onCreateNew}
      createLabel={createLabel}
    />
  );

  if (!label) return control;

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
      {control}
    </div>
  );
};
