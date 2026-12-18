import React from 'react';
import { Inbox } from 'lucide-react';

export interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
  companionSlot?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  actionLabel,
  onAction,
  icon,
  companionSlot,
}) => (
  <div className="flex flex-col items-center justify-center text-center py-10 px-6 rounded-lg border border-dashed border-[color:var(--craft-border-default)] bg-[var(--craft-surface-base)] space-y-3">
    {companionSlot ? (
      <div>{companionSlot}</div>
    ) : (
      <div className="w-10 h-10 rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)] flex items-center justify-center text-[var(--craft-accent-telemetry)]">
        {icon ?? <Inbox className="w-5 h-5" aria-hidden="true" />}
      </div>
    )}
    <div className="space-y-1 max-w-md">
      <div className="font-[var(--craft-font-display)] font-bold text-sm text-[var(--craft-text-primary)]">
        {title}
      </div>
      <p className="text-xs text-[var(--craft-text-secondary)] leading-relaxed">
        {description}
      </p>
    </div>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="px-3.5 py-1.5 chamfer-sm bg-[var(--craft-accent-primary)] hover:bg-[var(--craft-accent-primary-hover)] text-[var(--craft-text-inverse)] text-xs font-bold transition-colors"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const SkeletonRows: React.FC<{ rows?: number }> = ({ rows = 5 }) => (
  <div
    aria-busy="true"
    aria-label="Loading workspace content"
    className="space-y-2 p-4 rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)]"
  >
    {Array.from({ length: rows }).map((_, idx) => (
      <div
        key={idx}
        className="h-9 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)] animate-pulse"
      />
    ))}
  </div>
);
