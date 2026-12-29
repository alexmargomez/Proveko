import React from 'react';

export interface ReportFilterToolbarProps {
  dateFrom?: string;
  dateTo?: string;
  onDateFrom?: (v: string) => void;
  onDateTo?: (v: string) => void;
  search: string;
  onSearch: (v: string) => void;
  placeholder: string;
  extraFilter?: React.ReactNode;
}

export const ReportFilterToolbar: React.FC<ReportFilterToolbarProps> = ({
  dateFrom,
  dateTo,
  onDateFrom,
  onDateTo,
  search,
  onSearch,
  placeholder,
  extraFilter,
}) => (
  <div className="pk-row-actions" style={{ flexWrap: 'wrap', gap: 8 }}>
    {onDateFrom && onDateTo && (
      <>
        <input
          type="date"
          className="pk-input"
          style={{ width: 145, minHeight: 36 }}
          aria-label="Desde fecha"
          title="Desde fecha"
          value={dateFrom || ''}
          onChange={(e) => onDateFrom(e.target.value)}
        />
        <input
          type="date"
          className="pk-input"
          style={{ width: 145, minHeight: 36 }}
          aria-label="Hasta fecha"
          title="Hasta fecha"
          value={dateTo || ''}
          onChange={(e) => onDateTo(e.target.value)}
        />
        {(dateFrom || dateTo) && (
          <button
            type="button"
            className="pk-btn pk-btn-ghost pk-btn-sm"
            onClick={() => {
              onDateFrom('');
              onDateTo('');
            }}
          >
            Limpiar fechas
          </button>
        )}
      </>
    )}
    {extraFilter}
    <input
      className="pk-input"
      style={{ minWidth: 'min(100%, 230px)', minHeight: 36 }}
      placeholder={placeholder}
      value={search}
      onChange={(e) => onSearch(e.target.value)}
    />
  </div>
);
