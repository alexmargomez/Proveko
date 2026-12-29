import React from 'react';

export interface PkKanbanColumnSpec {
  key: string;
  title: string;
  dotColor: 'amber' | 'blue' | 'purple' | 'emerald' | 'rose' | 'slate';
  count: number;
  emptyText?: string;
  children?: React.ReactNode;
}

export const PkKanbanBoard: React.FC<{
  columns: readonly PkKanbanColumnSpec[];
}> = ({ columns }) => (
  <div
    className="pk-kanban-board"
    style={{ '--pk-kanban-cols': Math.max(1, Math.min(4, columns.length)) } as React.CSSProperties}
  >
    {columns.map((col) => (
      <div className="pk-kanban-col" key={col.key}>
        <div className="pk-kanban-col-head">
          <div className="pk-kanban-col-title">
            <span className={`pk-kanban-dot ${col.dotColor}`} />
            <span>{col.title}</span>
          </div>
          <span className="pk-kanban-count">{col.count}</span>
        </div>
        <div className="pk-kanban-cards">
          {col.count === 0 ? (
            <div className="pk-kanban-empty">{col.emptyText || 'Sin registros en esta etapa'}</div>
          ) : (
            col.children
          )}
        </div>
      </div>
    ))}
  </div>
);
