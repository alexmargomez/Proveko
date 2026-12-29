import React from 'react';

export type PkCircleIconTone = 'neutral' | 'primary' | 'emerald' | 'amber' | 'rose' | 'navy';
export type PkCircleIconSize = 'sm' | 'md' | 'lg';

export interface PkCircleIconProps {
  readonly icon: React.ReactNode;
  readonly label: string;
  readonly tone?: PkCircleIconTone;
  readonly size?: PkCircleIconSize;
  readonly active?: boolean;
  readonly disabled?: boolean;
  readonly onClick?: (ev: React.MouseEvent<HTMLButtonElement>) => void;
}

export const PkCircleIcon: React.FC<PkCircleIconProps> = React.memo(
  ({ icon, label, tone = 'neutral', size = 'md', active = false, disabled = false, onClick }) => {
    const cls = `pk-circle-icon ${tone} ${size}${active ? ' active' : ''}`;
    if (!onClick) {
      return (
        <span className={cls} title={label} aria-label={label}>
          {icon}
        </span>
      );
    }
    return (
      <button
        type="button"
        className={`${cls} clickable`}
        title={label}
        aria-label={label}
        disabled={disabled}
        onClick={onClick}
      >
        {icon}
      </button>
    );
  }
);

PkCircleIcon.displayName = 'PkCircleIcon';
