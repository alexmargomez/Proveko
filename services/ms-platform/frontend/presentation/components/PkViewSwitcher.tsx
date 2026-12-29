import React from 'react';

export const PkViewSwitcher: React.FC<{
  title: string;
  subtitle?: string;
  mode: 'list' | 'create';
  onModeChange: (mode: 'list' | 'create') => void;
  listLabel?: string;
  createLabel?: string;
  count?: number;
  extraActions?: React.ReactNode;
}> = ({
  title,
  subtitle,
  mode,
  onModeChange,
  listLabel = 'Listado y Registros',
  createLabel = '+ Nuevo Registro',
  count,
  extraActions,
}) => (
  <div className="pk-view-switcher">
    <div className="pk-view-switcher-meta">
      <div className="pk-view-switcher-title">
        <span>{title}</span>
        {typeof count === 'number' && <span className="pk-badge pk-badge-blue">{count} registros</span>}
      </div>
      {subtitle && <div className="pk-view-switcher-sub">{subtitle}</div>}
    </div>
    <div className="pk-view-switcher-controls">
      {extraActions}
      <div className="pk-segmented" role="tablist" aria-label={title}>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'list'}
          className={`pk-segmented-btn${mode === 'list' ? ' active' : ''}`}
          onClick={() => onModeChange('list')}
        >
          <span>{listLabel}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'create'}
          className={`pk-segmented-btn${mode === 'create' ? ' active' : ''}`}
          onClick={() => onModeChange('create')}
        >
          <span>{createLabel}</span>
        </button>
      </div>
      {mode === 'list' ? (
        <button type="button" className="pk-btn pk-btn-primary" onClick={() => onModeChange('create')}>
          {createLabel}
        </button>
      ) : (
        <button type="button" className="pk-btn pk-btn-outline" onClick={() => onModeChange('list')}>
          ← Volver al Listado
        </button>
      )}
    </div>
  </div>
);
