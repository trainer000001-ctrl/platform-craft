import React, { useMemo, useRef, useState } from 'react';
import { Filter, Plus, X } from 'lucide-react';
import type { DomainLeaf, DomainOperator, FieldMetadata } from '@craft/contract';
import { CraftPopover } from '../primitives/AccessibleOverlays';

export interface CustomFilterRule {
  id: string;
  field: string;
  op: '=' | '!=' | 'contains' | '>' | '<';
  val: string;
  label: string;
}

export function buildDomainFromCustomFilters(
  rules: CustomFilterRule[],
): DomainLeaf[] {
  return rules.map((r) => {
    const ormOp: DomainOperator = r.op === 'contains' ? 'ilike' : r.op;
    const typedVal: unknown =
      r.op === '>' || r.op === '<' ? Number(r.val) : r.val;
    return [r.field, ormOp, typedVal];
  });
}

export interface MetadataFilterBarProps {
  fields: FieldMetadata[];
  presets: Array<{ name: string; label: string }>;
  activeFilters: string[];
  onToggleFilter: (name: string) => void;
  customFilters: CustomFilterRule[];
  onAddCustomFilter: (rule: CustomFilterRule) => void;
  onRemoveCustomFilter: (id: string) => void;
}

export const MetadataFilterBar: React.FC<MetadataFilterBarProps> = ({
  fields,
  presets,
  activeFilters,
  onToggleFilter,
  customFilters,
  onAddCustomFilter,
}) => {
  const filterableFields = useMemo(
    () => fields.filter((f) => f.type !== 'one2many' && f.type !== 'json'),
    [fields],
  );
  const [open, setOpen] = useState(false);
  const [customField, setCustomField] = useState(
    () => filterableFields[0]?.name ?? '',
  );
  const [customOp, setCustomOp] = useState<CustomFilterRule['op']>('=');
  const [customVal, setCustomVal] = useState('');
  const triggerRef = useRef<HTMLButtonElement>(null);

  const selectedFieldMeta = filterableFields.find(
    (f) => f.name === customField,
  );
  const hasOptionsDropdown = Boolean(
    selectedFieldMeta?.options?.length &&
      (customOp === '=' || customOp === '!='),
  );

  const handleApply = () => {
    const trimmed = customVal.trim();
    if (!customField || !trimmed) return;
    onAddCustomFilter({
      id: `${customField}-${Date.now()}`,
      field: customField,
      op: customOp,
      val: trimmed,
      label: `${selectedFieldMeta?.label ?? customField} ${customOp} "${trimmed}"`,
    });
    setCustomVal('');
    setOpen(false);
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {presets.length > 0 && (
        <div className="flex flex-wrap items-center gap-1">
          <span
            aria-hidden="true"
            className="inline-flex items-center text-[var(--craft-text-muted)] mr-0.5"
          >
            <Filter className="w-3 h-3" />
          </span>
          {presets.map((preset) => {
            const isActive = activeFilters.includes(preset.name);
            return (
              <button
                key={preset.name}
                type="button"
                aria-pressed={isActive}
                onClick={() => onToggleFilter(preset.name)}
                className={`px-2.5 py-1 rounded border text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  isActive
                    ? 'border-[color:var(--craft-accent-primary)] bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-primary)]'
                    : 'border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)] text-[var(--craft-text-secondary)] hover:border-[color:var(--craft-accent-telemetry)]/60 hover:text-[var(--craft-text-primary)]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      )}

      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-semibold transition-colors ${
          open || customFilters.length > 0
            ? 'border-[color:var(--craft-accent-telemetry)] bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-telemetry)]'
            : 'border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)] text-[var(--craft-text-secondary)] hover:text-[var(--craft-text-primary)]'
        }`}
      >
        <Plus className="w-3 h-3" aria-hidden="true" />
        <span>Custom Filter</span>
      </button>

      <CraftPopover
        open={open}
        onOpenChange={setOpen}
        triggerRef={triggerRef}
        ariaLabel="Add Custom Domain Filter"
        className="w-72 max-w-[92vw] p-3 space-y-2.5"
      >
        <div className="flex items-center justify-between border-b border-[color:var(--craft-border-subtle)] pb-1.5">
          <span className="text-[11px] font-mono font-bold text-[var(--craft-text-primary)]">
            Add Custom Filter
          </span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close custom filter builder"
            className="text-[var(--craft-text-muted)] hover:text-[var(--craft-text-primary)]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div>
          <label
            htmlFor="cf-field-select"
            className="text-[10px] font-mono text-[var(--craft-text-muted)] block mb-0.5"
          >
            Field
          </label>
          <select
            id="cf-field-select"
            value={customField}
            onChange={(e) => {
              setCustomField(e.target.value);
              setCustomVal('');
            }}
            className="w-full px-2 py-1.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)]"
          >
            {filterableFields.map((f) => (
              <option key={f.name} value={f.name}>
                {f.label} ({f.name})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label
              htmlFor="cf-op-select"
              className="text-[10px] font-mono text-[var(--craft-text-muted)] block mb-0.5"
            >
              Operator
            </label>
            <select
              id="cf-op-select"
              value={customOp}
              onChange={(e) => {
                setCustomOp(e.target.value as CustomFilterRule['op']);
              }}
              className="w-full px-2 py-1.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)]"
            >
              <option value="=">=</option>
              <option value="!=">!=</option>
              <option value="contains">contains</option>
              <option value=">">&gt;</option>
              <option value="<">&lt;</option>
            </select>
          </div>
          <div>
            <label
              htmlFor="cf-val-input"
              className="text-[10px] font-mono text-[var(--craft-text-muted)] block mb-0.5"
            >
              Value
            </label>
            {hasOptionsDropdown ? (
              <select
                id="cf-val-input"
                value={customVal}
                onChange={(e) => setCustomVal(e.target.value)}
                className="w-full px-2 py-1.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)]"
              >
                <option value="">-- Select --</option>
                {(selectedFieldMeta?.options ?? []).map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id="cf-val-input"
                type="text"
                value={customVal}
                placeholder="Value..."
                onChange={(e) => setCustomVal(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleApply();
                  }
                }}
                className="w-full px-2 py-1.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)]"
              />
            )}
          </div>
        </div>

        <div className="flex justify-end gap-1.5 pt-1">
          <button
            type="button"
            disabled={!customVal.trim()}
            onClick={handleApply}
            className="px-3 py-1 rounded bg-[var(--craft-accent-primary)] hover:bg-[var(--craft-accent-primary-hover)] disabled:opacity-45 text-[var(--craft-text-inverse)] text-[11px] font-bold"
          >
            Apply
          </button>
        </div>
      </CraftPopover>
    </div>
  );
};
