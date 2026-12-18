import React, { useState } from 'react';
import { MoveRight, PanelRightOpen, Play } from 'lucide-react';
import { Button as AriaButton } from 'react-aria-components';
import type {
  ActionMetadata,
  FieldMetadata,
  ModelMetadata,
  RelationOptionDto,
} from '@craft/contract';
import { CraftMenu } from '../primitives/AccessibleOverlays';
import {
  formatFieldValue,
  resolveFieldOptionLabel,
} from './metadataHelpers';

export interface MetadataKanbanBoardProps {
  metadata: ModelMetadata;
  listFields: FieldMetadata[];
  rowActions: ActionMetadata[];
  kanbanStageField: string;
  onChangeGroupBy: (field: string) => void;
  kanbanGroups: Array<[string, Record<string, unknown>[]]>;
  relations: Record<string, RelationOptionDto[]>;
  relationLabelMap: Record<string, Record<string, string>>;
  canWrite: boolean;
  busyKey: string | null;
  onOpenRecord: (id: string) => void;
  onInspectRecord?: (id: string) => void;
  onMoveStage: (recordId: string, targetStage: string) => Promise<void>;
  onRunAction: (action: ActionMetadata, recordId: string) => void;
}

export const MetadataKanbanBoard: React.FC<MetadataKanbanBoardProps> = ({
  metadata,
  listFields,
  rowActions,
  kanbanStageField,
  onChangeGroupBy,
  kanbanGroups,
  relations,
  relationLabelMap,
  canWrite,
  busyKey,
  onOpenRecord,
  onInspectRecord,
  onMoveStage,
  onRunAction,
}) => {
  const [draggedRecordId, setDraggedRecordId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<string | null>(null);

  const stageNames = kanbanGroups.map(([g]) => g);

  const handleDrop = async (targetStage: string) => {
    setDragOverColumn(null);
    if (!draggedRecordId) return;
    const idToMove = draggedRecordId;
    setDraggedRecordId(null);
    await onMoveStage(idToMove, targetStage);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[var(--craft-text-muted)] px-1">
        <span>
          Drag cards or use Stage menu to persist stage updates via ORM web_save
        </span>
        <select
          aria-label="Kanban group by field"
          value={kanbanStageField}
          onChange={(e) => onChangeGroupBy(e.target.value)}
          className="px-2 py-1 rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-default)] text-[var(--craft-text-primary)]"
        >
          {metadata.fields
            .filter((f) => f.type === 'status' || f.type === 'select')
            .map((f) => (
              <option key={f.name} value={f.name}>
                Group by: {f.label}
              </option>
            ))}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        {kanbanGroups.map(([group, groupRecords]) => (
          <div
            key={group}
            data-testid={`kanban-col-${group}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverColumn(group);
            }}
            onDragLeave={() => setDragOverColumn(null)}
            onDrop={(e) => {
              e.preventDefault();
              void handleDrop(group);
            }}
            className={`rounded-lg border p-3 space-y-2.5 transition-colors ${
              dragOverColumn === group
                ? 'border-[color:var(--craft-accent-primary)] bg-[var(--craft-surface-interactive)]'
                : 'border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)]'
            }`}
          >
            <div className="flex items-center justify-between border-b border-[color:var(--craft-border-subtle)] pb-2">
              <span className="font-[var(--craft-font-display)] font-bold text-xs uppercase tracking-wider text-[var(--craft-text-primary)]">
                {group}
              </span>
              <span className="font-mono text-[11px] text-[var(--craft-text-muted)] tabular-nums">
                {groupRecords.length}
              </span>
            </div>

            <div className="space-y-2 min-h-[72px]">
              {groupRecords.map((rec) => {
                const recId = String(rec.id);
                const primaryField = listFields[0];
                const secondaryFields = listFields.slice(1, 4);
                const cardTitle = primaryField
                  ? formatFieldValue(primaryField, rec[primaryField.name])
                  : recId;
                const moveTargets = stageNames.filter((s) => s !== group);

                return (
                  <div
                    key={recId}
                    draggable={canWrite}
                    onDragStart={() => setDraggedRecordId(recId)}
                    onDragEnd={() => {
                      setDraggedRecordId(null);
                      setDragOverColumn(null);
                    }}
                    onClick={() => onOpenRecord(recId)}
                    className="rounded bg-[var(--craft-surface-elevated)] border border-[color:var(--craft-border-subtle)] hover:border-[color:var(--craft-accent-telemetry)]/70 p-3 space-y-2 cursor-pointer transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-xs font-semibold text-[var(--craft-text-primary)]">
                        {cardTitle}
                      </div>

                      <div
                        className="flex items-center gap-1 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {onInspectRecord && (
                          <button
                            type="button"
                            onClick={() => onInspectRecord(recId)}
                            aria-label={`Inspect ${cardTitle}`}
                            title="Open in Contextual Inspector"
                            className="p-1 rounded border border-[color:var(--craft-border-default)] hover:border-[color:var(--craft-accent-telemetry)] bg-[var(--craft-surface-base)] text-[var(--craft-text-secondary)] hover:text-[var(--craft-accent-telemetry)] cursor-pointer"
                          >
                            <PanelRightOpen className="w-2.5 h-2.5" />
                          </button>
                        )}
                        {canWrite && moveTargets.length > 0 && (
                          <CraftMenu
                            ariaLabel={`Stage actions for ${cardTitle}`}
                            trigger={
                              <AriaButton
                                aria-label={`Move stage for ${cardTitle}`}
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-[color:var(--craft-border-default)] hover:border-[color:var(--craft-accent-primary)] bg-[var(--craft-surface-base)] text-[10px] font-mono text-[var(--craft-text-secondary)] hover:text-[var(--craft-accent-primary)] cursor-pointer shrink-0"
                              >
                                <MoveRight className="w-2.5 h-2.5" />
                                <span>Stage</span>
                              </AriaButton>
                            }
                            items={moveTargets.map((stage) => ({
                              id: stage,
                              label: `Move to ${stage}`,
                            }))}
                            onAction={(targetStage) => {
                              void onMoveStage(recId, targetStage);
                            }}
                          />
                        )}
                      </div>
                    </div>

                    <div className="space-y-1 text-[11px] text-[var(--craft-text-secondary)]">
                      {secondaryFields.map((sf) => {
                        const rawVal = rec[sf.name];
                        const display =
                          sf.type === 'many2one'
                            ? resolveFieldOptionLabel(
                                metadata,
                                relations,
                                relationLabelMap,
                                sf.name,
                                rawVal,
                              )
                            : sf.type === 'many2many' && Array.isArray(rawVal)
                            ? rawVal
                                .map((v) =>
                                  resolveFieldOptionLabel(
                                    metadata,
                                    relations,
                                    relationLabelMap,
                                    sf.name,
                                    v,
                                  ),
                                )
                                .join(', ')
                            : formatFieldValue(sf, rawVal);
                        return (
                          <div
                            key={sf.name}
                            className="flex items-center justify-between gap-2"
                          >
                            <span>{sf.label}</span>
                            <span className="font-mono text-[var(--craft-text-primary)] tabular-nums truncate">
                              {display || '—'}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {rowActions.length > 0 && (
                      <div
                        className="flex flex-wrap gap-1.5 pt-2 border-t border-[color:var(--craft-border-subtle)]"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {rowActions.map((act) => (
                          <button
                            key={act.name}
                            type="button"
                            disabled={!canWrite || busyKey === `${act.name}-${recId}`}
                            onClick={() => onRunAction(act, recId)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[color:var(--craft-accent-primary)]/50 bg-[var(--craft-surface-base)] hover:bg-[var(--craft-surface-interactive)] disabled:opacity-40 text-[var(--craft-accent-primary)] text-[10.5px] font-semibold"
                          >
                            <Play className="w-2.5 h-2.5" />
                            <span>{act.label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
