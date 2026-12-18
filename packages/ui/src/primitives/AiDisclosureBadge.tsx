import React from 'react';
import { Bot } from 'lucide-react';

export interface AiDisclosureBadgeProps {
  label?: string;
  compact?: boolean;
  className?: string;
}

export const AiDisclosureBadge: React.FC<AiDisclosureBadgeProps> = ({
  label = 'AI Assisted',
  compact = false,
  className = '',
}) => (
  <span
    role="note"
    aria-label={`AI-generated output disclosure: ${label}, corpus-gated and requires human approval for mutations`}
    title="EU AI Act Art. 50 Disclosure: AI-assisted synthesis grounded in Divine Corpus gates; human confirmation required for writes."
    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-[color:var(--craft-accent-telemetry)]/40 bg-[var(--craft-surface-elevated)] font-mono text-[10px] font-semibold text-[var(--craft-accent-telemetry)] whitespace-nowrap ${className}`}
  >
    <Bot className="w-3 h-3 shrink-0" aria-hidden="true" />
    <span>{compact ? 'AI' : label}</span>
  </span>
);
