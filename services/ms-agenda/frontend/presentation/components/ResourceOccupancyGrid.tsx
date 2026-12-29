import React from 'react';
import { PkProgressBar } from '@platform/ui-sdk';
import { DAILY_SLOT_TARGET, type ResourceOccupancyItem } from '../../domain/models';

export interface ResourceOccupancyGridProps {
  readonly items: readonly ResourceOccupancyItem[];
  readonly resourceFilter: string;
  readonly onSelectResource: (resourceId: string) => void;
}

export const ResourceOccupancyGrid: React.FC<ResourceOccupancyGridProps> = ({
  items,
  resourceFilter,
  onSelectResource,
}) => {
  if (items.length === 0) {
    return null;
  }

  return (
    <div className="pk-card">
      <div className="pk-card-head">
        <div className="pk-card-title">🩺 Ocupación Diaria por Especialista y Consultorio</div>
        {resourceFilter && (
          <button
            type="button"
            className="pk-btn pk-btn-outline pk-btn-sm"
            onClick={() => onSelectResource('')}
          >
            Mostrar Todos
          </button>
        )}
      </div>
      <div className="pk-card-body">
        <div className="pk-grid-3">
          {items.map(({ resource: res, todayCount, totalCount, loadPct }) => {
            const isFiltered = resourceFilter === res.id;

            return (
              <div
                key={res.id}
                onClick={() => onSelectResource(isFiltered ? '' : res.id)}
                style={{
                  border: isFiltered ? '2px solid var(--pk-primary)' : '1px solid var(--pk-border)',
                  background: isFiltered ? '#f0f7ff' : '#ffffff',
                  borderRadius: 12,
                  padding: 14,
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <strong style={{ fontSize: 13.5, color: 'var(--pk-navy)' }}>{res.name}</strong>
                  <span className="pk-badge pk-badge-blue">{res.code}</span>
                </div>
                <div style={{ fontSize: 12, color: 'var(--pk-muted)' }}>
                  {res.specialty} {res.phone ? `· 📞 ${res.phone}` : ''}
                </div>
                <PkProgressBar
                  label={`Hoy: ${todayCount} · Total: ${totalCount}`}
                  valueLabel={`${Math.max(todayCount, totalCount)}/${DAILY_SLOT_TARGET} cupos`}
                  pct={loadPct}
                  tone={loadPct >= 85 ? 'amber' : 'emerald'}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
