import React, { useState } from 'react';
import { Check, Copy, Layers } from 'lucide-react';
import type { ModelMetadata } from '@craft/contract';

export const MetadataSchemaView: React.FC<{ metadata: ModelMetadata }> = ({
  metadata,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(metadata, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted test environments
    }
  };

  return (
    <div className="rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[color:var(--craft-border-subtle)] pb-2.5">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-[var(--craft-accent-telemetry)]" />
          <h2 className="font-[var(--craft-font-display)] font-bold text-sm text-[var(--craft-text-primary)]">
            Declarative UI Metadata Contract ({metadata.model})
          </h2>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-[11px] text-[var(--craft-text-muted)]">
            {metadata.fields.length} fields · {metadata.actions.length} actions ·
            inherit: [{(metadata.inherit ?? [metadata.model]).join(', ')}]
          </span>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[color:var(--craft-border-default)] hover:border-[color:var(--craft-accent-telemetry)] bg-[var(--craft-surface-elevated)] text-[11px] font-medium text-[var(--craft-text-primary)]"
          >
            {copied ? (
              <Check className="w-3 h-3 text-[var(--craft-accent-positive)]" />
            ) : (
              <Copy className="w-3 h-3 text-[var(--craft-accent-telemetry)]" />
            )}
            <span>{copied ? 'Copied' : 'Copy JSON'}</span>
          </button>
        </div>
      </div>

      <pre className="p-3 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-subtle)] font-mono text-[11px] text-[var(--craft-accent-telemetry)] overflow-x-auto max-h-[420px]">
        {JSON.stringify(metadata, null, 2)}
      </pre>
    </div>
  );
};
