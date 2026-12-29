import React from 'react';

export interface PkProcessStep {
  step: number | string;
  label: string;
  sublabel?: string;
  status: 'done' | 'active' | 'error' | 'pending';
  tooltip?: string;
  onClick?: () => void;
}

export const PkProcessNodes: React.FC<{
  steps: readonly PkProcessStep[];
  compact?: boolean;
}> = ({ steps, compact = false }) => {
  if (!steps.length) return null;
  return (
    <div className={`pk-pnodes${compact ? ' compact' : ''}`}>
      {steps.map((st, idx) => {
        const prev = idx > 0 ? steps[idx - 1] : null;
        const next = idx < steps.length - 1 ? steps[idx + 1] : null;

        let leftLineTone = '';
        if (prev) {
          if (st.status === 'done') leftLineTone = 'done';
          else if (st.status === 'active') leftLineTone = 'active';
          else if (st.status === 'error') leftLineTone = 'error';
        }

        let rightLineTone = '';
        if (next) {
          if (next.status === 'done') rightLineTone = 'done';
          else if (next.status === 'active') rightLineTone = 'active';
          else if (next.status === 'error') rightLineTone = 'error';
        }

        return (
          <div className={`pk-pnode-item ${st.status}`} key={`${st.step}-${idx}`} title={st.tooltip || st.label}>
            <div className="pk-pnode-track-row">
              <div className={`pk-pnode-line${idx === 0 ? ' hidden' : ''}${leftLineTone ? ` ${leftLineTone}` : ''}`} />
              <button
                type="button"
                disabled={!st.onClick}
                onClick={st.onClick}
                className={`pk-pnode-circle ${st.status}${st.onClick ? ' clickable' : ''}`}
              >
                {st.status === 'done' ? (
                  <svg width="11.5" height="11.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : st.status === 'error' ? (
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                ) : (
                  st.step
                )}
              </button>
              <div className={`pk-pnode-line${idx === steps.length - 1 ? ' hidden' : ''}${rightLineTone ? ` ${rightLineTone}` : ''}`} />
            </div>
            <div className="pk-pnode-caption">
              <div className="pk-pnode-label">{st.label}</div>
              {st.sublabel && <div className="pk-pnode-sub">{st.sublabel}</div>}
            </div>
          </div>
        );
      })}
    </div>
  );
};
