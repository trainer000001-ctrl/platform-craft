import React, { useMemo, useRef } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { ArrowUpRight, PanelRightOpen, Play } from 'lucide-react';
import type {
  ActionMetadata,
  FieldMetadata,
  ModelMetadata,
  RelationOptionDto,
} from '@craft/contract';
import {
  formatFieldValue,
  getStatusToneClass,
  isNumericFieldType,
  resolveFieldOptionLabel,
} from './metadataHelpers';

type VirtualListItem =
  | {
      kind: 'group';
      key: string;
      label: string;
      count: number;
      sum: number;
    }
  | {
      kind: 'row';
      key: string;
      record: Record<string, unknown>;
    };

export interface MetadataVirtualTableProps {
  metadata: ModelMetadata;
  listFields: FieldMetadata[];
  rowActions: ActionMetadata[];
  records: Record<string, unknown>[];
  groupedBuckets: Array<[
    string,
    { label: string; rows: Record<string, unknown>[]; sum: number },
  ]> | null;
  primaryMonetaryField: FieldMetadata | null;
  relations: Record<string, RelationOptionDto[]>;
  relationLabelMap: Record<string, Record<string, string>>;
  sortColumn: string;
  sortDirection: 'asc' | 'desc';
  onHeaderSort: (col: string) => void;
  onOpenRecord: (id: string) => void;
  onInspectRecord?: (id: string) => void;
  onOpenRelation?: (model: string, recordId: string) => void;
  canWrite: boolean;
  busyKey: string | null;
  onRunAction: (action: ActionMetadata, recordId: string) => void;
  density: 'comfortable' | 'compact';
}

export const MetadataVirtualTable: React.FC<MetadataVirtualTableProps> = ({
  metadata,
  listFields,
  rowActions,
  records,
  groupedBuckets,
  primaryMonetaryField,
  relations,
  relationLabelMap,
  sortColumn,
  sortDirection,
  onHeaderSort,
  onOpenRecord,
  onInspectRecord,
  onOpenRelation,
  canWrite,
  busyKey,
  onRunAction,
  density,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  const flatItems: VirtualListItem[] = useMemo(() => {
    if (!groupedBuckets) {
      return records.map((rec) => ({
        kind: 'row',
        key: String(rec.id),
        record: rec,
      }));
    }
    const items: VirtualListItem[] = [];
    for (const [bucketKey, bucket] of groupedBuckets) {
      items.push({
        kind: 'group',
        key: `grp-${bucketKey}`,
        label: bucket.label,
        count: bucket.rows.length,
        sum: bucket.sum,
      });
      for (const rec of bucket.rows) {
        items.push({
          kind: 'row',
          key: String(rec.id),
          record: rec,
        });
      }
    }
    return items;
  }, [groupedBuckets, records]);

  const rowHeight = density === 'compact' ? 32 : 42;

  const virtualizer = useVirtualizer({
    count: flatItems.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: (index) => (flatItems[index]?.kind === 'group' ? 32 : rowHeight),
    overscan: 8,
    initialRect: { width: 1024, height: 520 },
    useFlushSync: false,
  });

  const virtualItems = virtualizer.getVirtualItems();
  const paddingTop = virtualItems.length > 0 ? virtualItems[0].start : 0;
  const paddingBottom =
    virtualItems.length > 0
      ? virtualizer.getTotalSize() - virtualItems[virtualItems.length - 1].end
      : 0;
  const hasActionsCol = rowActions.length > 0 || Boolean(onInspectRecord);
  const colSpan = listFields.length + (hasActionsCol ? 1 : 0);

  return (
    <div
      data-density={density}
      className="rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)] overflow-hidden"
    >
      <div
        ref={scrollRef}
        className="overflow-auto max-h-[560px]"
        aria-label={`${metadata.title} data table`}
      >
        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 z-10 bg-[var(--craft-surface-elevated)] border-b border-[color:var(--craft-border-subtle)]">
            <tr className="text-[10.5px] leading-tight font-mono text-[var(--craft-text-muted)]">
              {listFields.map((f, idx) => {
                const isSorted = sortColumn === f.name;
                const isNumeric = isNumericFieldType(f.type);
                return (
                  <th
                    key={f.name}
                    onClick={() => onHeaderSort(f.name)}
                    className={`py-2.5 font-semibold cursor-pointer select-none transition-colors hover:text-[var(--craft-text-primary)] ${
                      idx === 0 ? 'pl-3 pr-2' : 'px-2'
                    } ${isNumeric ? 'text-right' : ''} ${
                      isSorted ? 'text-[var(--craft-accent-primary)]' : ''
                    }`}
                  >
                    <div
                      className={`inline-flex items-center gap-1 ${
                        isNumeric ? 'justify-end' : ''
                      }`}
                    >
                      <span>{f.label}</span>
                      <span className="text-[10px]">
                        {isSorted ? (sortDirection === 'asc' ? '▲' : '▼') : '↕'}
                      </span>
                    </div>
                  </th>
                );
              })}
              {hasActionsCol && (
                <th className="pl-2 pr-3 py-2.5 font-semibold text-right whitespace-nowrap">
                  Actions
                </th>
              )}
            </tr>
          </thead>

          <tbody className="divide-y divide-[color:var(--craft-border-subtle)] text-[11.5px]">
            {paddingTop > 0 && (
              <tr aria-hidden="true">
                <td colSpan={colSpan} style={{ height: `${paddingTop}px`, padding: 0 }} />
              </tr>
            )}

            {virtualItems.map((vRow) => {
              const item = flatItems[vRow.index];
              if (!item) return null;

              if (item.kind === 'group') {
                return (
                  <tr
                    key={item.key}
                    className="bg-[var(--craft-surface-elevated)] border-y border-[color:var(--craft-border-default)]"
                  >
                    <td
                      colSpan={colSpan}
                      className="px-3 py-1.5 font-mono text-[11px] text-[var(--craft-accent-primary)] font-semibold"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span>
                          {item.label} ({item.count})
                        </span>
                        {primaryMonetaryField && (
                          <span className="text-[var(--craft-accent-telemetry)] tabular-nums whitespace-nowrap">
                            Total: ${item.sum.toLocaleString('en-US')}
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              }

              const rec = item.record;
              const recId = String(rec.id);

              return (
                <tr
                  key={item.key}
                  data-index={vRow.index}
                  onClick={() => onOpenRecord(recId)}
                  className="hover:bg-[var(--craft-surface-interactive)]/60 cursor-pointer transition-colors"
                  style={{ height: 'var(--craft-row-height, 40px)' }}
                >
                  {listFields.map((f, idx) => {
                    const raw = rec[f.name];
                    const formatted = formatFieldValue(f, raw);
                    const isNumeric = isNumericFieldType(f.type);
                    const cellPad = density === 'compact' ? 'py-1' : 'py-2';

                    return (
                      <td
                        key={f.name}
                        className={`${cellPad} align-middle ${
                          idx === 0 ? 'pl-3 pr-2' : 'px-2'
                        } ${
                          idx === 0
                            ? 'font-semibold text-[var(--craft-text-primary)] whitespace-nowrap'
                            : isNumeric
                            ? 'font-mono text-right text-[var(--craft-text-primary)] tabular-nums whitespace-nowrap'
                            : f.type === 'status'
                            ? `font-mono font-semibold whitespace-nowrap ${getStatusToneClass(formatted)}`
                            : 'text-[var(--craft-text-secondary)]'
                        }`}
                      >
                        {f.type === 'percentage' ? (
                          <div className="flex items-center justify-end gap-1.5 min-w-[92px]">
                            <div className="flex-1 h-1.5 rounded-full bg-[var(--craft-surface-elevated)] overflow-hidden">
                              <div
                                className="h-full bg-[var(--craft-accent-primary)]"
                                style={{
                                  width: `${Math.min(100, Math.max(4, Number(raw) || 0))}%`,
                                }}
                              />
                            </div>
                            <span className="w-8 text-right tabular-nums">
                              {formatted}
                            </span>
                          </div>
                        ) : f.type === 'many2one' ? (
                          raw ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (f.relation && onOpenRelation) {
                                  onOpenRelation(f.relation, String(raw));
                                } else {
                                  onOpenRecord(recId);
                                }
                              }}
                              className="inline-flex items-center gap-1 text-[var(--craft-accent-telemetry)] hover:text-[var(--craft-accent-primary)] font-medium underline underline-offset-2 text-left max-w-[140px]"
                              title={resolveFieldOptionLabel(
                                metadata,
                                relations,
                                relationLabelMap,
                                f.name,
                                raw,
                              )}
                            >
                              <span className="truncate">
                                {resolveFieldOptionLabel(
                                  metadata,
                                  relations,
                                  relationLabelMap,
                                  f.name,
                                  raw,
                                )}
                              </span>
                              <ArrowUpRight className="w-3 h-3 shrink-0" />
                            </button>
                          ) : (
                            <span className="text-[var(--craft-text-muted)]">
                              —
                            </span>
                          )
                        ) : f.type === 'many2many' ? (
                          Array.isArray(raw) && raw.length > 0 ? (
                            <div className="flex flex-wrap gap-1 max-w-[140px]">
                              {raw.slice(0, 2).map((tag) => (
                                <span
                                  key={String(tag)}
                                  className="px-1.5 py-0.5 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)] text-[10px] font-mono text-[var(--craft-text-secondary)] whitespace-nowrap"
                                >
                                  {resolveFieldOptionLabel(
                                    metadata,
                                    relations,
                                    relationLabelMap,
                                    f.name,
                                    tag,
                                  )}
                                </span>
                              ))}
                              {raw.length > 2 && (
                                <span className="px-1.5 py-0.5 rounded bg-[var(--craft-surface-elevated)] text-[10px] font-mono text-[var(--craft-text-muted)]">
                                  +{raw.length - 2}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-[var(--craft-text-muted)]">
                              —
                            </span>
                          )
                        ) : (
                          formatted
                        )}
                      </td>
                    );
                  })}
                  {hasActionsCol && (
                    <td
                      className="pl-2 pr-3 py-1.5 text-right whitespace-nowrap align-middle"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1">
                        {onInspectRecord && (
                          <button
                            type="button"
                            onClick={() => onInspectRecord(recId)}
                            aria-label={`Inspect ${
                              listFields[0]
                                ? formatFieldValue(listFields[0], rec[listFields[0].name])
                                : recId
                            }`}
                            title="Open in Contextual Inspector"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[color:var(--craft-border-default)] bg-[var(--craft-surface-elevated)] hover:border-[color:var(--craft-accent-telemetry)] text-[var(--craft-text-secondary)] hover:text-[var(--craft-accent-telemetry)] text-[10.5px] font-medium transition-colors whitespace-nowrap"
                          >
                            <PanelRightOpen className="w-2.5 h-2.5 shrink-0" />
                            <span>Inspect</span>
                          </button>
                        )}
                        {rowActions.map((act) => (
                          <button
                            key={act.name}
                            type="button"
                            disabled={
                              !canWrite || busyKey === `${act.name}-${recId}`
                            }
                            onClick={() => onRunAction(act, recId)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[color:var(--craft-accent-telemetry)]/50 bg-[var(--craft-surface-elevated)] hover:border-[color:var(--craft-accent-primary)] disabled:opacity-40 text-[var(--craft-accent-telemetry)] text-[10.5px] font-semibold transition-colors whitespace-nowrap"
                          >
                            <Play className="w-2.5 h-2.5 shrink-0" />
                            <span>{act.label}</span>
                          </button>
                        ))}
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}

            {paddingBottom > 0 && (
              <tr aria-hidden="true">
                <td colSpan={colSpan} style={{ height: `${paddingBottom}px`, padding: 0 }} />
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
