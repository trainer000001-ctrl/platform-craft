import React from 'react';
import {
  ArrowLeft,
  BarChart3,
  Code,
  Columns3,
  FileText,
  List,
  Plus,
  Rows3,
  Search,
  Table2,
  X,
} from 'lucide-react';
import type { FieldMetadata, ModelMetadata, ViewMode } from '@craft/contract';
import {
  CustomFilterRule,
  MetadataFilterBar,
} from './MetadataFilterBar';

export interface MetadataToolbarProps {
  metadata: ModelMetadata;
  viewMode: ViewMode;
  onSwitchMode: (mode: ViewMode) => void;
  canCreate: boolean;
  onNewRecord: () => void;
  onBack: () => void;
  searchQuery: string;
  onSearchQueryChange: (val: string) => void;
  activeFilters: string[];
  onToggleFilter: (name: string) => void;
  customFilters: CustomFilterRule[];
  onAddCustomFilter: (rule: CustomFilterRule) => void;
  onRemoveCustomFilter: (id: string) => void;
  groupByChoices: FieldMetadata[];
  activeListGroupBy: string;
  onGroupByChange: (field: string) => void;
  includeArchived: boolean;
  onToggleArchived?: (include: boolean) => void;
  density: 'comfortable' | 'compact';
  onToggleDensity: () => void;
}

export const MetadataToolbar: React.FC<MetadataToolbarProps> = ({
  metadata,
  viewMode,
  onSwitchMode,
  canCreate,
  onNewRecord,
  onBack,
  searchQuery,
  onSearchQueryChange,
  activeFilters,
  onToggleFilter,
  customFilters,
  onAddCustomFilter,
  onRemoveCustomFilter,
  groupByChoices,
  activeListGroupBy,
  onGroupByChange,
  includeArchived,
  onToggleArchived,
  density,
  onToggleDensity,
}) => {
  const hasFacets =
    Boolean(searchQuery.trim()) ||
    activeFilters.length > 0 ||
    customFilters.length > 0 ||
    Boolean(activeListGroupBy);

  return (
    <div className="rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)] p-3.5 sm:p-4 space-y-3">
      {/* Title + Primary Create CTA */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs text-[var(--craft-accent-telemetry)] hover:text-[var(--craft-accent-primary)] font-medium transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Back to Command Deck</span>
          </button>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="font-[var(--craft-font-display)] font-bold text-xl sm:text-2xl text-[var(--craft-text-primary)] tracking-wide">
              {metadata.title}
            </h1>
            <span className="font-mono text-[11px] text-[var(--craft-accent-telemetry)]">
              {metadata.addonName} · {metadata.model}
            </span>
          </div>
          <p className="text-xs text-[var(--craft-text-secondary)]">
            {metadata.subtitle}
          </p>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={onNewRecord}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 chamfer-sm bg-[var(--craft-accent-primary)] hover:bg-[var(--craft-accent-primary-hover)] text-[var(--craft-text-inverse)] text-xs font-bold transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New {metadata.singularTitle}</span>
          </button>
        )}
      </div>

      {/* Facet Search, Filters, Density & View Mode Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2.5 border-t border-[color:var(--craft-border-subtle)]">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          <div className="relative min-w-0">
            <Search
              aria-hidden="true"
              className="w-3.5 h-3.5 text-[var(--craft-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder={`Search ${metadata.title}...`}
              aria-label={`Search ${metadata.title}`}
              className="pl-8 pr-3 py-1.5 w-44 sm:w-56 max-w-full rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)] placeholder:text-[var(--craft-text-muted)] focus:outline-none focus:border-[color:var(--craft-accent-telemetry)]"
            />
          </div>

          <MetadataFilterBar
            fields={metadata.fields}
            presets={metadata.view.searchFilters ?? []}
            activeFilters={activeFilters}
            onToggleFilter={onToggleFilter}
            customFilters={customFilters}
            onAddCustomFilter={onAddCustomFilter}
            onRemoveCustomFilter={onRemoveCustomFilter}
          />

          {groupByChoices.length > 0 && (
            <select
              aria-label="Group list by field"
              value={activeListGroupBy}
              onChange={(e) => onGroupByChange(e.target.value)}
              className="px-2.5 py-1.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] text-[11px] text-[var(--craft-text-primary)] focus:outline-none focus:border-[color:var(--craft-accent-telemetry)]"
            >
              <option value="">Group By: None</option>
              {groupByChoices.map((f) => (
                <option key={f.name} value={f.name}>
                  Group By: {f.label}
                </option>
              ))}
            </select>
          )}

          {onToggleArchived && metadata.supportsArchive && (
            <button
              type="button"
              onClick={() => onToggleArchived(!includeArchived)}
              aria-pressed={includeArchived}
              className={`px-2.5 py-1.5 rounded border text-[11px] font-semibold transition-colors ${
                includeArchived
                  ? 'border-[color:var(--craft-accent-warning)] bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-warning)]'
                  : 'border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)] text-[var(--craft-text-secondary)] hover:text-[var(--craft-text-primary)]'
              }`}
            >
              {includeArchived ? 'Including Archived' : 'Active Only'}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto min-w-0 max-w-full justify-between sm:justify-end">
          <button
            type="button"
            onClick={onToggleDensity}
            aria-label={`Table density: ${density}. Click to toggle`}
            title={`Density: ${density}`}
            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)] text-[11px] font-medium text-[var(--craft-text-secondary)] hover:text-[var(--craft-text-primary)] shrink-0"
          >
            <Rows3 className="w-3 h-3 text-[var(--craft-accent-telemetry)]" />
            <span className="capitalize">{density}</span>
          </button>

          <div
            role="tablist"
            aria-label="Metadata view mode"
            className="inline-flex flex-wrap items-center max-w-full overflow-x-auto p-0.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)]"
          >
            {metadata.view.supportedModes.map((mode) => {
              const active = viewMode === mode;
              const Icon =
                mode === 'list'
                  ? List
                  : mode === 'form'
                  ? FileText
                  : mode === 'kanban'
                  ? Columns3
                  : mode === 'pivot'
                  ? Table2
                  : mode === 'graph'
                  ? BarChart3
                  : Code;
              const label =
                mode === 'list'
                  ? 'List'
                  : mode === 'form'
                  ? 'Form'
                  : mode === 'kanban'
                  ? 'Kanban'
                  : mode === 'pivot'
                  ? 'Pivot'
                  : mode === 'graph'
                  ? 'Graph'
                  : 'Schema';
              return (
                <button
                  key={mode}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSwitchMode(mode)}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[var(--craft-accent-primary)] text-[var(--craft-text-inverse)]'
                      : 'text-[var(--craft-text-secondary)] hover:text-[var(--craft-text-primary)]'
                  }`}
                >
                  <Icon className="w-3 h-3" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Active Facet Chips */}
      {hasFacets && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
          <span className="font-mono text-[var(--craft-text-muted)]">
            Active Facets:
          </span>
          {searchQuery.trim() && (
            <button
              type="button"
              onClick={() => onSearchQueryChange('')}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--craft-surface-interactive)] border border-[color:var(--craft-accent-telemetry)]/50 text-[var(--craft-accent-telemetry)]"
            >
              <span>Search: &ldquo;{searchQuery.trim()}&rdquo;</span>
              <X className="w-3 h-3" />
            </button>
          )}
          {activeFilters.map((fname) => {
            const preset = (metadata.view.searchFilters ?? []).find(
              (p) => p.name === fname,
            );
            return (
              <button
                key={fname}
                type="button"
                onClick={() => onToggleFilter(fname)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--craft-surface-interactive)] border border-[color:var(--craft-accent-primary)]/50 text-[var(--craft-accent-primary)]"
              >
                <span>Filter: {preset?.label ?? fname}</span>
                <X className="w-3 h-3" />
              </button>
            );
          })}
          {customFilters.map((cf) => (
            <button
              key={cf.id}
              type="button"
              onClick={() => onRemoveCustomFilter(cf.id)}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--craft-surface-interactive)] border border-[color:var(--craft-accent-positive)]/50 text-[var(--craft-accent-positive)]"
            >
              <span>Filter: {cf.label}</span>
              <X className="w-3 h-3" />
            </button>
          ))}
          {activeListGroupBy && (
            <button
              type="button"
              onClick={() => onGroupByChange('')}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--craft-surface-interactive)] border border-[color:var(--craft-border-default)] text-[var(--craft-text-primary)]"
            >
              <span>
                Group:{' '}
                {metadata.fields.find((f) => f.name === activeListGroupBy)
                  ?.label ?? activeListGroupBy}
              </span>
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
