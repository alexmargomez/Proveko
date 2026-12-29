import React from 'react';

export interface PkLivePillTab {
  key: string;
  label: string;
  count?: number;
}

export const PkLiveHeader: React.FC<{
  title: string;
  liveLabel?: string;
  subtitle?: string;
  pills?: readonly PkLivePillTab[];
  activePill?: string;
  onPillChange?: (key: string) => void;
  displayMode?: 'board' | 'table';
  onDisplayModeChange?: (mode: 'board' | 'table') => void;
  boardLabel?: string;
  tableLabel?: string;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  extraActions?: React.ReactNode;
}> = ({
  title,
  liveLabel = 'En vivo',
  subtitle,
  pills,
  activePill,
  onPillChange,
  displayMode,
  onDisplayModeChange,
  boardLabel = '🎛️ Tablero en Vivo',
  tableLabel = '📋 Vista Tabla',
  primaryActionLabel,
  onPrimaryAction,
  extraActions,
}) => (
  <div className="pk-live-header">
    <div className="pk-live-top">
      <div className="pk-live-title-group">
        <div className="pk-live-title-row">
          <h2 className="pk-live-title">{title}</h2>
          {liveLabel && (
            <span className="pk-live-badge">
              <span className="pk-live-dot" />
              {liveLabel}
            </span>
          )}
        </div>
        {subtitle && <div className="pk-live-sub">{subtitle}</div>}
      </div>

      <div className="pk-live-actions">
        {extraActions}
        {displayMode && onDisplayModeChange && (
          <div className="pk-segmented" role="tablist" aria-label="Modo de visualización">
            <button
              type="button"
              role="tab"
              aria-selected={displayMode === 'board'}
              className={`pk-segmented-btn${displayMode === 'board' ? ' active' : ''}`}
              onClick={() => onDisplayModeChange('board')}
            >
              {boardLabel}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={displayMode === 'table'}
              className={`pk-segmented-btn${displayMode === 'table' ? ' active' : ''}`}
              onClick={() => onDisplayModeChange('table')}
            >
              {tableLabel}
            </button>
          </div>
        )}
        {primaryActionLabel && onPrimaryAction && (
          <button type="button" className="pk-btn pk-btn-primary" onClick={onPrimaryAction}>
            {primaryActionLabel}
          </button>
        )}
      </div>
    </div>

    {pills && pills.length > 0 && onPillChange && (
      <div className="pk-pill-tabs" role="tablist">
        {pills.map((pill) => {
          const isActive = pill.key === activePill;
          return (
            <button
              key={pill.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={`pk-pill-tab${isActive ? ' active' : ''}`}
              onClick={() => onPillChange(pill.key)}
            >
              <span>{pill.label}</span>
              {typeof pill.count === 'number' && <span className="pk-pill-tab-count">{pill.count}</span>}
            </button>
          );
        })}
      </div>
    )}
  </div>
);
