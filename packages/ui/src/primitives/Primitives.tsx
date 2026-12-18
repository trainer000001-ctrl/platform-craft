import React from 'react';
import { X } from 'lucide-react';
import { CraftModal } from './AccessibleOverlays';

export interface PanelShellProps {
  children: React.ReactNode;
  className?: string;
  ariaLabel?: string;
  title?: string;
  subtitle?: string;
  accent?: 'primary' | 'telemetry' | 'warning';
  rightSlot?: React.ReactNode;
}

export const PanelShell: React.FC<PanelShellProps> = ({
  children,
  className = '',
  ariaLabel,
  title,
  subtitle,
  accent,
  rightSlot,
}) => (
  <section
    aria-label={ariaLabel ?? title}
    className={`rounded-lg border ${
      accent === 'telemetry'
        ? 'border-[color:var(--craft-accent-telemetry)]/35'
        : accent === 'warning'
        ? 'border-[color:var(--craft-accent-warning)]/40'
        : 'border-[color:var(--craft-border-subtle)]'
    } bg-[var(--craft-surface-base)] p-3.5 shadow-lg ${className}`}
  >
    {(title || rightSlot) && (
      <div className="flex flex-wrap items-start justify-between gap-2 pb-3 mb-3 border-b border-[color:var(--craft-border-subtle)]">
        <div className="min-w-0">
          {title && (
            <h2 className="font-[var(--craft-font-display)] font-bold text-sm text-[var(--craft-text-primary)] truncate">
              {title}
            </h2>
          )}
          {subtitle && (
            <p className="text-[11px] text-[var(--craft-text-secondary)] truncate mt-0.5">
              {subtitle}
            </p>
          )}
        </div>
        {rightSlot && <div className="shrink-0">{rightSlot}</div>}
      </div>
    )}
    {children}
  </section>
);

export interface RadialGaugeProps {
  score: number;
  label: string;
  sublabel?: string;
  testId?: string;
}

export const RadialGauge: React.FC<RadialGaugeProps> = ({
  score,
  label,
  sublabel,
  testId,
}) => {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
      <svg
        className="w-28 h-28 -rotate-90"
        viewBox="0 0 108 108"
        aria-hidden="true"
      >
        <circle
          cx="54"
          cy="54"
          r={radius}
          fill="none"
          stroke="var(--craft-surface-interactive)"
          strokeWidth="9"
        />
        <circle
          cx="54"
          cy="54"
          r={radius}
          fill="none"
          stroke={
            score >= 85
              ? 'var(--craft-accent-primary)'
              : 'var(--craft-accent-warning)'
          }
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-all duration-500"
          style={{
            filter:
              score >= 85
                ? 'drop-shadow(0 0 8px var(--craft-glow-primary))'
                : 'drop-shadow(0 0 8px var(--craft-glow-warning))',
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span
          data-testid={testId}
          className="font-[var(--craft-font-display)] font-bold text-2xl leading-none text-[var(--craft-text-primary)] tabular-nums"
        >
          {score}%
        </span>
        <span className="text-[11px] text-[var(--craft-text-secondary)] mt-0.5">
          {label}
        </span>
        {sublabel && (
          <span className="text-[9.5px] font-mono text-[var(--craft-text-muted)]">
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
};

export interface ModalFrameProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export const ModalFrame: React.FC<ModalFrameProps> = ({
  open,
  title,
  subtitle,
  onClose,
  children,
  maxWidthClass = 'max-w-md',
}) => (
  <CraftModal
    open={open}
    onOpenChange={(isOpen) => {
      if (!isOpen) onClose();
    }}
    ariaLabel={title}
    maxWidthClass={maxWidthClass}
    className="p-5 space-y-4"
  >
    <div className="flex items-start justify-between gap-3 border-b border-[color:var(--craft-border-subtle)] pb-3">
      <div>
        <h2 className="font-[var(--craft-font-display)] font-bold text-base text-[var(--craft-text-primary)]">
          {title}
        </h2>
        {subtitle && (
          <p className="text-[11px] text-[var(--craft-text-secondary)] mt-0.5">
            {subtitle}
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label={`Close ${title}`}
        className="p-1 rounded text-[var(--craft-text-muted)] hover:text-[var(--craft-text-primary)] hover:bg-[var(--craft-surface-interactive)] transition-colors"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
    {children}
  </CraftModal>
);
