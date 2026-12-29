import React from 'react';
import { PkProcessNodes, type PkProcessStep } from './PkProcessNodes';

export interface PkTicketLineItem {
  qty?: string | number;
  name: string;
  amount?: string;
}

export interface PkTicketCardProps {
  code: string;
  timeAgo?: string;
  channelBadge?: {
    label: string;
    tone?: 'coral' | 'blue' | 'purple' | 'emerald' | 'amber' | 'slate';
  };
  title: string;
  subtitle?: string;
  metaLine?: string;
  items?: readonly PkTicketLineItem[];
  highlightNote?: string;
  totalLabel?: string;
  totalValue?: string;
  paymentLabel?: string;
  statusPill?: {
    label: string;
    tone: 'amber' | 'blue' | 'purple' | 'emerald' | 'rose' | 'slate';
  };
  processNodes?: readonly PkProcessStep[];
  extraBody?: React.ReactNode;
  primaryAction?: {
    label: string;
    tone: 'coral' | 'blue' | 'purple' | 'emerald' | 'amber' | 'navy';
    onClick: () => void;
    disabled?: boolean;
  };
  secondaryActions?: React.ReactNode;
}

export const PkTicketCard: React.FC<PkTicketCardProps> = ({
  code,
  timeAgo,
  channelBadge,
  title,
  subtitle,
  metaLine,
  items,
  highlightNote,
  totalLabel = 'TOTAL',
  totalValue,
  paymentLabel,
  statusPill,
  processNodes,
  extraBody,
  primaryAction,
  secondaryActions,
}) => (
  <div className="pk-ticket-card">
    <div className="pk-ticket-top">
      <div>
        <div className="pk-ticket-code">{code}</div>
        {timeAgo && <div className="pk-ticket-time">{timeAgo}</div>}
      </div>
      {channelBadge && (
        <span className={`pk-ticket-channel ${channelBadge.tone || 'slate'}`}>
          {channelBadge.label}
        </span>
      )}
    </div>

    <div className="pk-ticket-subject">
      <div className="pk-ticket-title">{title}</div>
      {subtitle && <div className="pk-ticket-sub">{subtitle}</div>}
    </div>

    {metaLine && <div className="pk-ticket-meta">{metaLine}</div>}

    {items && items.length > 0 && (
      <div className="pk-ticket-items">
        {items.map((it, i) => (
          <div className="pk-ticket-item-row" key={`${it.name}-${i}`}>
            <span>
              {it.qty !== undefined && it.qty !== '' && (
                <span className="pk-ticket-item-qty">{it.qty}×</span>
              )}
              <span>{it.name}</span>
            </span>
            {it.amount && <span className="pk-ticket-item-amt">{it.amount}</span>}
          </div>
        ))}
      </div>
    )}

    {highlightNote && <div className="pk-ticket-note">“{highlightNote}”</div>}

    {extraBody}

    {totalValue && (
      <div className="pk-ticket-total-row">
        <span>{totalLabel}</span>
        <span>{totalValue}</span>
      </div>
    )}

    {paymentLabel && <div className="pk-ticket-pay">💳 {paymentLabel}</div>}

    {processNodes && processNodes.length > 0 && (
      <div style={{ paddingTop: 4 }}>
        <PkProcessNodes steps={processNodes} compact />
      </div>
    )}

    {statusPill && (
      <span className={`pk-ticket-status-pill ${statusPill.tone}`}>
        <span>•</span>
        <span>{statusPill.label}</span>
      </span>
    )}

    {primaryAction && (
      <button
        type="button"
        disabled={primaryAction.disabled}
        className={`pk-ticket-cta ${primaryAction.tone}`}
        onClick={primaryAction.onClick}
      >
        {primaryAction.label}
      </button>
    )}

    {secondaryActions && (
      <div className="pk-row-actions" style={{ justifyContent: 'space-between', paddingTop: 2 }}>
        {secondaryActions}
      </div>
    )}
  </div>
);
