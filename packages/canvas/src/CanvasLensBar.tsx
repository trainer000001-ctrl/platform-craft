import React from 'react';
import { RefreshCw, Search, ZoomIn } from 'lucide-react';
import type { CanvasLensId, SemanticZoomTier } from './types';

export interface CanvasLensMeta {
  id: CanvasLensId;
  label: string;
  description: string;
}

export const CANVAS_LENSES: readonly CanvasLensMeta[] = [
  {
    id: 'workflow',
    label: 'Workflow DAG',
    description: 'Pipeline execution topology & One2many step sequences',
  },
  {
    id: 'agent',
    label: 'Agent Fleet Topology',
    description: 'Harness providers, AI agents, Corpus Gate & target ORM models',
  },
  {
    id: 'ontology',
    label: 'Divine Ontology Graph',
    description: '4 Scriptures (24 entries) -> 8 ONT nodes -> 8 Matrix domains',
  },
  {
    id: 'org',
    label: 'Org & Workspace Map',
    description: 'Parent unit reporting hierarchy & linked account clusters',
  },
];

export interface CanvasLensBarProps {
  lens: CanvasLensId;
  onChangeLens: (lens: CanvasLensId) => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  zoomTier: SemanticZoomTier;
  zoomValue: number;
  nodeCount: number;
  edgeCount: number;
  layoutPending?: boolean;
  onRelayout: () => void;
}

export const CanvasLensBar: React.FC<CanvasLensBarProps> = ({
  lens,
  onChangeLens,
  searchQuery,
  onSearchQueryChange,
  zoomTier,
  zoomValue,
  nodeCount,
  edgeCount,
  layoutPending = false,
  onRelayout,
}) => {
  const activeMeta = CANVAS_LENSES.find((item) => item.id === lens) ?? CANVAS_LENSES[0];

  return (
    <div className="rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)] p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div>
          <div className="font-[var(--craft-font-display)] font-bold text-sm text-[var(--craft-text-primary)]">
            03 — Canvas · {activeMeta.label}
          </div>
          <p className="text-[11px] text-[var(--craft-text-secondary)]">
            {activeMeta.description}
          </p>
        </div>

        <div role="tablist" aria-label="Canvas spatial lenses" className="flex flex-wrap gap-1">
          {CANVAS_LENSES.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={lens === item.id}
              onClick={() => onChangeLens(item.id)}
              className={`px-2.5 py-1.5 rounded text-xs font-medium border transition-colors ${
                lens === item.id
                  ? 'border-[color:var(--craft-accent-telemetry)] bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-telemetry)] font-semibold'
                  : 'border-[color:var(--craft-border-subtle)] text-[var(--craft-text-secondary)] hover:text-[var(--craft-text-primary)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[color:var(--craft-border-subtle)]">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search
            className="w-3.5 h-3.5 text-[var(--craft-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            placeholder="Filter or highlight graph nodes..."
            aria-label="Filter canvas nodes"
            className="w-full pl-8 pr-2.5 py-1 rounded border border-[color:var(--craft-border-default)] bg-[var(--craft-surface-elevated)] text-xs text-[var(--craft-text-primary)] placeholder:text-[var(--craft-text-muted)] focus:outline-none focus:border-[color:var(--craft-accent-telemetry)]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[var(--craft-text-secondary)]">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)]">
            <ZoomIn className="w-3 h-3 text-[var(--craft-accent-telemetry)]" aria-hidden="true" />
            <span>
              {Math.round(zoomValue * 100)}% ({zoomTier})
            </span>
          </span>
          <span className="px-2 py-0.5 rounded border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)] tabular-nums">
            {nodeCount} nodes · {edgeCount} edges
          </span>
          <button
            type="button"
            onClick={onRelayout}
            disabled={layoutPending}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[color:var(--craft-border-default)] hover:border-[color:var(--craft-accent-primary)] bg-[var(--craft-surface-elevated)] text-xs font-sans font-semibold text-[var(--craft-text-primary)] disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3 h-3 ${layoutPending ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Auto-Layout</span>
          </button>
        </div>
      </div>
    </div>
  );
};
