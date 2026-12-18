import React, { useEffect, useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import type {
  ActionMetadata,
  DomainNode,
  FieldMetadata,
  IrAttachmentDto,
  ModelMetadata,
  ModelPermissionsDto,
  One2manyCommand,
  ReadGroupResponse,
  RecordChatterDto,
  RelationOptionDto,
  SmartButtonCountDto,
  ViewMode,
} from '@craft/contract';
import { ModalFrame } from '../primitives/Primitives';
import {
  buildDomainFromCustomFilters,
  CustomFilterRule,
} from './MetadataFilterBar';
import { MetadataFormModal } from './MetadataFormModal';
import { MetadataFormView } from './MetadataFormView';
import { MetadataKanbanBoard } from './MetadataKanbanBoard';
import { MetadataPivotGraphView } from './MetadataPivotGraphView';
import { MetadataSchemaView } from './MetadataSchemaView';
import { MetadataToolbar } from './MetadataToolbar';
import { MetadataVirtualTable } from './MetadataVirtualTable';
import { resolveFieldOptionLabel } from './metadataHelpers';

const EMPTY_CHILD_METADATA: Record<string, ModelMetadata> = {};
const EMPTY_RELATIONS: Record<string, RelationOptionDto[]> = {};
const EMPTY_RELATION_LABELS: Record<string, Record<string, string>> = {};
const DEFAULT_PERMISSIONS: ModelPermissionsDto = {
  read: true,
  write: true,
  create: true,
  unlink: true,
};

export interface MetadataModelViewProps {
  metadata: ModelMetadata;
  childMetadataMap?: Record<string, ModelMetadata>;
  records: Record<string, unknown>[];
  relations?: Record<string, RelationOptionDto[]>;
  permissions?: ModelPermissionsDto;
  loading?: boolean;
  includeArchived?: boolean;
  onToggleArchived?: (include: boolean) => void;
  onBack: () => void;
  onCreateRecord: (values: Record<string, unknown>) => Promise<void>;
  onSaveRecord?: (payload: {
    id: string | null;
    values: Record<string, unknown>;
    one2many: Record<string, One2manyCommand[]>;
  }) => Promise<void>;
  onLoadRecordDetail?: (id: string) => Promise<{
    record: Record<string, unknown>;
    one2many: Record<string, Record<string, unknown>[]>;
    relations: Record<string, RelationOptionDto[]>;
    permissions: ModelPermissionsDto;
    chatter: RecordChatterDto;
    smartButtons?: SmartButtonCountDto[];
    attachments?: IrAttachmentDto[];
  } | null>;
  onArchiveOrDelete?: (id: string, mode: 'archive' | 'unlink') => Promise<void>;
  onOnchange?: (payload: {
    id: string | null;
    values: Record<string, unknown>;
    one2many: Record<string, One2manyCommand[]>;
    changedField: string;
  }) => Promise<{
    values: Record<string, unknown>;
    one2many?: Record<string, Record<string, unknown>[]>;
    warnings?: string[];
  }>;
  onLoadReadGroup?: (req: {
    groupBy: string[];
    measures: string[];
  }) => Promise<ReadGroupResponse>;
  onPostChatterMessage?: (recordId: string, body: string) => Promise<void>;
  onScheduleActivity?: (
    recordId: string,
    input: {
      activityType: string;
      summary: string;
      dueDate: string;
      note?: string;
    },
  ) => Promise<void>;
  onRunAction: (
    actionName: string,
    recordId?: string,
    payload?: Record<string, unknown>,
  ) => Promise<void>;
  initialRecordId?: string | null;
  onConsumeInitialRecordId?: () => void;
  onInspectRecord?: (recordId: string) => void;
  onOpenRelation?: (targetModel: string, recordId: string) => void;
  onNavigateSmartButton?: (btn: SmartButtonCountDto) => void;
  onUploadAttachment?: (
    model: string,
    recordId: string,
    file: File,
  ) => Promise<void>;
  onDownloadAttachment?: (attachmentId: string, filename: string) => Promise<void>;
  onDeleteAttachment?: (attachmentId: string) => Promise<void>;
  sortColumn?: string;
  sortDirection?: 'asc' | 'desc';
  onSortChange?: (column: string, direction: 'asc' | 'desc') => void;
  searchQuery?: string;
  onSearchQueryChange?: (q: string) => void;
  activeFilters?: string[];
  onToggleFilter?: (filterName: string) => void;
  customDomain?: DomainNode[];
  onCustomDomainChange?: (domain: DomainNode[]) => void;
  groupByField?: string;
  onGroupByChange?: (field: string) => void;
  relationLabelMap?: Record<string, Record<string, string>>;
  density?: 'comfortable' | 'compact';
  onToggleDensity?: () => void;
}

export const MetadataModelView: React.FC<MetadataModelViewProps> = ({
  metadata,
  childMetadataMap = EMPTY_CHILD_METADATA,
  records,
  relations = EMPTY_RELATIONS,
  permissions = DEFAULT_PERMISSIONS,
  loading = false,
  includeArchived = false,
  onToggleArchived,
  onBack,
  onCreateRecord,
  onSaveRecord,
  onLoadRecordDetail,
  onArchiveOrDelete,
  onOnchange,
  onLoadReadGroup,
  onPostChatterMessage,
  onScheduleActivity,
  onRunAction,
  initialRecordId = null,
  onConsumeInitialRecordId,
  onInspectRecord,
  onOpenRelation,
  onNavigateSmartButton,
  onUploadAttachment,
  onDownloadAttachment,
  onDeleteAttachment,
  sortColumn: sortColumnProp,
  sortDirection: sortDirectionProp,
  onSortChange,
  searchQuery: searchQueryProp,
  onSearchQueryChange,
  activeFilters: activeFiltersProp,
  onToggleFilter,
  onCustomDomainChange,
  groupByField: groupByProp,
  onGroupByChange,
  relationLabelMap = EMPTY_RELATION_LABELS,
  density: densityProp,
  onToggleDensity: onToggleDensityProp,
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>(metadata.view.defaultMode);
  const [internalSearch, setInternalSearch] = useState('');
  const [internalFilters, setInternalFilters] = useState<string[]>([]);
  const [internalListGroupBy, setInternalListGroupBy] = useState('');
  const [kanbanGroupBy, setKanbanGroupBy] = useState(
    metadata.view.kanbanGroupBy ?? '',
  );
  const [createOpen, setCreateOpen] = useState(false);
  const [customFilters, setCustomFilters] = useState<CustomFilterRule[]>([]);
  const [internalDensity, setInternalDensity] = useState<
    'comfortable' | 'compact'
  >('comfortable');

  const density = densityProp ?? internalDensity;
  const handleToggleDensity = () => {
    if (onToggleDensityProp) {
      onToggleDensityProp();
    } else {
      setInternalDensity((d) =>
        d === 'compact' ? 'comfortable' : 'compact',
      );
    }
  };

  // Sorting state
  const [internalSortCol, setInternalSortCol] = useState('');
  const [internalSortDir, setInternalSortDir] = useState<'asc' | 'desc'>('asc');
  const effectiveSortCol =
    sortColumnProp !== undefined ? sortColumnProp : internalSortCol;
  const effectiveSortDir =
    sortDirectionProp !== undefined ? sortDirectionProp : internalSortDir;

  const handleHeaderSort = (columnName: string) => {
    const nextDir =
      effectiveSortCol === columnName && effectiveSortDir === 'asc'
        ? 'desc'
        : 'asc';
    if (onSortChange) {
      onSortChange(columnName, nextDir);
    } else {
      setInternalSortCol(columnName);
      setInternalSortDir(nextDir);
    }
  };

  const effectiveSearch =
    searchQueryProp !== undefined ? searchQueryProp : internalSearch;
  const effectiveFilters =
    activeFiltersProp !== undefined ? activeFiltersProp : internalFilters;
  const activeListGroupBy =
    groupByProp !== undefined ? groupByProp : internalListGroupBy;

  const setSearchText = (val: string) => {
    if (onSearchQueryChange) onSearchQueryChange(val);
    else setInternalSearch(val);
  };

  const toggleFilterPreset = (name: string) => {
    if (onToggleFilter) {
      onToggleFilter(name);
    } else {
      setInternalFilters((prev) =>
        prev.includes(name) ? prev.filter((f) => f !== name) : [...prev, name],
      );
    }
  };

  const handleAddCustomFilter = (rule: CustomFilterRule) => {
    const next = [...customFilters, rule];
    setCustomFilters(next);
    onCustomDomainChange?.(buildDomainFromCustomFilters(next));
  };

  const handleRemoveCustomFilter = (id: string) => {
    const next = customFilters.filter((r) => r.id !== id);
    setCustomFilters(next);
    onCustomDomainChange?.(buildDomainFromCustomFilters(next));
  };

  const setListGroupByValue = (field: string) => {
    if (onGroupByChange) onGroupByChange(field);
    else setInternalListGroupBy(field);
    if (field) setKanbanGroupBy(field);
  };

  // Form View State
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);
  const [detailData, setDetailData] = useState<{
    record: Record<string, unknown>;
    one2many: Record<string, Record<string, unknown>[]>;
    relations: Record<string, RelationOptionDto[]>;
    permissions: ModelPermissionsDto;
    chatter: RecordChatterDto;
    smartButtons?: SmartButtonCountDto[];
    attachments?: IrAttachmentDto[];
  } | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Pivot/Graph State
  const [pivotRow, setPivotRow] = useState(
    metadata.view.pivotRowBy ?? metadata.view.kanbanGroupBy ?? 'status',
  );
  const [pivotCol, setPivotCol] = useState(metadata.view.pivotColBy ?? 'status');
  const [pivotMeasure, setPivotMeasure] = useState(
    metadata.view.pivotMeasure ?? '__count',
  );
  const [readGroupData, setReadGroupData] = useState<ReadGroupResponse | null>(
    null,
  );
  const [readGroupLoading, setReadGroupLoading] = useState(false);
  const [stageError, setStageError] = useState<string | null>(null);

  const [promptAction, setPromptAction] = useState<{
    action: ActionMetadata;
    recordId: string;
  } | null>(null);
  const [promptValue, setPromptValue] = useState('');
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const listFields = useMemo(
    () =>
      metadata.fields.filter(
        (f) => f.showInList !== false && f.type !== 'one2many',
      ),
    [metadata.fields],
  );
  const rowActions = useMemo(
    () => metadata.actions.filter((a) => a.scope === 'row'),
    [metadata.actions],
  );

  const groupByChoices = useMemo(() => {
    const declared = metadata.view.groupByOptions;
    if (declared && declared.length > 0) {
      return declared
        .map((name) => metadata.fields.find((f) => f.name === name))
        .filter((f): f is FieldMetadata => Boolean(f));
    }
    return metadata.fields.filter(
      (f) => f.type === 'status' || f.type === 'select' || f.type === 'many2one',
    );
  }, [metadata.fields, metadata.view.groupByOptions]);

  const filteredRecords = useMemo(() => {
    let list = records;
    if (!onSearchQueryChange) {
      const q = effectiveSearch.trim().toLowerCase();
      if (q) {
        list = list.filter((rec) =>
          metadata.view.searchFields.some((fieldName) =>
            String(rec[fieldName] ?? '')
              .toLowerCase()
              .includes(q),
          ),
        );
      }
    }
    // Client fallback for custom filters only when backend domain sync is absent
    if (customFilters.length > 0 && !onCustomDomainChange) {
      list = list.filter((rec) =>
        customFilters.every((cf) => {
          const raw = rec[cf.field];
          if (raw === undefined || raw === null) return false;
          const str = String(raw).toLowerCase();
          const target = cf.val.toLowerCase();
          if (cf.op === '=') return str === target;
          if (cf.op === '!=') return str !== target;
          if (cf.op === 'contains') return str.includes(target);
          if (cf.op === '>') return Number(raw) > Number(cf.val);
          if (cf.op === '<') return Number(raw) < Number(cf.val);
          return true;
        }),
      );
    }
    // Client fallback sorting when no server sort handler is provided
    if (effectiveSortCol && !onSortChange) {
      list = [...list].sort((a, b) => {
        const valA = a[effectiveSortCol];
        const valB = b[effectiveSortCol];
        if (valA === valB) return 0;
        if (valA === undefined || valA === null) return 1;
        if (valB === undefined || valB === null) return -1;
        const cmp =
          typeof valA === 'number' && typeof valB === 'number'
            ? valA - valB
            : String(valA).localeCompare(String(valB));
        return effectiveSortDir === 'asc' ? cmp : -cmp;
      });
    }
    return list;
  }, [
    records,
    effectiveSearch,
    metadata.view.searchFields,
    onSearchQueryChange,
    customFilters,
    onCustomDomainChange,
    effectiveSortCol,
    effectiveSortDir,
    onSortChange,
  ]);

  const primaryMonetaryField = useMemo(
    () =>
      metadata.fields.find(
        (f) => f.type === 'monetary' || f.type === 'currency',
      ) ?? null,
    [metadata.fields],
  );

  const groupedListBuckets = useMemo(() => {
    if (!activeListGroupBy) return null;
    const map = new Map<
      string,
      { label: string; rows: Record<string, unknown>[]; sum: number }
    >();
    for (const rec of filteredRecords) {
      const rawKey = String(rec[activeListGroupBy] ?? '');
      const key = rawKey || '__none__';
      const label = rawKey
        ? resolveFieldOptionLabel(
            metadata,
            relations,
            relationLabelMap,
            activeListGroupBy,
            rawKey,
          )
        : 'Unassigned';
      const bucket = map.get(key) ?? { label, rows: [], sum: 0 };
      bucket.rows.push(rec);
      if (primaryMonetaryField) {
        bucket.sum += Number(rec[primaryMonetaryField.name] ?? 0) || 0;
      }
      map.set(key, bucket);
    }
    return Array.from(map.entries());
  }, [
    filteredRecords,
    activeListGroupBy,
    primaryMonetaryField,
    metadata,
    relations,
    relationLabelMap,
  ]);

  const kanbanStageField =
    kanbanGroupBy || metadata.view.kanbanGroupBy || 'status';

  const kanbanGroups = useMemo(() => {
    const stageMeta = metadata.fields.find((f) => f.name === kanbanStageField);
    const map = new Map<string, Record<string, unknown>[]>();
    for (const opt of stageMeta?.options ?? []) {
      map.set(opt.value, []);
    }
    for (const rec of filteredRecords) {
      const key = String(rec[kanbanStageField] ?? 'Other');
      const arr = map.get(key) ?? [];
      arr.push(rec);
      map.set(key, arr);
    }
    return Array.from(map.entries());
  }, [filteredRecords, kanbanStageField, metadata.fields]);

  const refreshPivotGraph = async (
    nextRow = pivotRow,
    nextCol = pivotCol,
    nextMeasure = pivotMeasure,
  ) => {
    if (!onLoadReadGroup) return;
    setReadGroupLoading(true);
    try {
      const res = await onLoadReadGroup({
        groupBy: nextRow === nextCol ? [nextRow] : [nextRow, nextCol],
        measures: [nextMeasure],
      });
      setReadGroupData(res);
    } finally {
      setReadGroupLoading(false);
    }
  };

  const openRecordForm = async (id: string | null) => {
    setSelectedRecordId(id);
    if (!id) {
      setDetailData({
        record: {},
        one2many: {},
        relations,
        permissions,
        chatter: { messages: [], activities: [], fieldAudits: [] },
      });
      setViewMode('form');
      return;
    }
    if (onLoadRecordDetail) {
      setDetailLoading(true);
      try {
        const res = await onLoadRecordDetail(id);
        if (res) {
          setDetailData(res);
          setViewMode('form');
        }
      } finally {
        setDetailLoading(false);
      }
    } else {
      const fallback = records.find((r) => String(r.id) === id) ?? {};
      setDetailData({
        record: fallback,
        one2many: {},
        relations,
        permissions,
        chatter: { messages: [], activities: [], fieldAudits: [] },
      });
      setViewMode('form');
    }
  };

  useEffect(() => {
    if (initialRecordId) {
      void openRecordForm(initialRecordId);
      onConsumeInitialRecordId?.();
    }
  }, [initialRecordId]);

  const handleSwitchMode = (mode: ViewMode) => {
    setViewMode(mode);
    if (mode === 'form' && !detailData) {
      const firstId = records[0] ? String(records[0].id) : null;
      void openRecordForm(firstId);
    }
    if (mode === 'pivot' || mode === 'graph') {
      void refreshPivotGraph(pivotRow, pivotCol, pivotMeasure);
    }
  };

  const handleMoveStage = async (recordId: string, targetStage: string) => {
    if (!onSaveRecord) return;
    const rec = records.find((r) => String(r.id) === recordId);
    if (!rec || String(rec[kanbanStageField]) === targetStage) return;
    setStageError(null);
    try {
      await onSaveRecord({
        id: recordId,
        values: { [kanbanStageField]: targetStage },
        one2many: {},
      });
    } catch (err) {
      setStageError(
        err instanceof Error ? err.message : 'Unable to move card to stage.',
      );
    }
  };

  const triggerRowAction = async (
    action: ActionMetadata,
    recordId: string,
  ) => {
    if (action.promptField) {
      setPromptValue('');
      setPromptAction({ action, recordId });
      return;
    }
    setBusyKey(`${action.name}-${recordId}`);
    try {
      await onRunAction(action.name, recordId);
    } finally {
      setBusyKey(null);
    }
  };

  const handlePromptSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const promptField = promptAction?.action.promptField;
    if (!promptAction || !promptField || !promptValue.trim()) return;
    const { action, recordId } = promptAction;
    setBusyKey(`${action.name}-${recordId}`);
    try {
      await onRunAction(action.name, recordId, {
        [promptField.name]: promptValue.trim(),
      });
      setPromptAction(null);
      setPromptValue('');
    } finally {
      setBusyKey(null);
    }
  };

  if (viewMode === 'form' && detailData && !detailLoading) {
    return (
      <MetadataFormView
        metadata={metadata}
        childMetadataMap={childMetadataMap}
        recordId={selectedRecordId}
        initialRecord={detailData.record}
        initialOne2many={detailData.one2many}
        relations={detailData.relations}
        permissions={detailData.permissions}
        chatter={detailData.chatter}
        smartButtons={detailData.smartButtons}
        attachments={detailData.attachments}
        onBackToList={() => setViewMode('list')}
        onNewRecord={() => void openRecordForm(null)}
        onNavigateSmartButton={onNavigateSmartButton}
        onUploadAttachment={
          onUploadAttachment && selectedRecordId
            ? async (file) => {
                await onUploadAttachment(
                  metadata.model,
                  selectedRecordId,
                  file,
                );
                const refreshed = await onLoadRecordDetail?.(selectedRecordId);
                if (refreshed) setDetailData(refreshed);
              }
            : undefined
        }
        onDownloadAttachment={onDownloadAttachment}
        onDeleteAttachment={
          onDeleteAttachment
            ? async (attId) => {
                await onDeleteAttachment(attId);
                if (selectedRecordId) {
                  const refreshed =
                    await onLoadRecordDetail?.(selectedRecordId);
                  if (refreshed) setDetailData(refreshed);
                }
              }
            : undefined
        }
        onSave={async (payload) => {
          if (onSaveRecord) {
            await onSaveRecord(payload);
            if (payload.id) {
              const refreshed = await onLoadRecordDetail?.(payload.id);
              if (refreshed) setDetailData(refreshed);
            } else {
              setViewMode('list');
            }
          }
        }}
        onArchiveOrDelete={
          onArchiveOrDelete
            ? async (id, mode) => {
                await onArchiveOrDelete(id, mode);
                setViewMode('list');
              }
            : undefined
        }
        onRunAction={async (actionName, recId, payload) => {
          await onRunAction(actionName, recId, payload);
          const refreshed = await onLoadRecordDetail?.(recId);
          if (refreshed) setDetailData(refreshed);
        }}
        onOnchange={onOnchange}
        onPostChatterMessage={async (body) => {
          if (selectedRecordId && onPostChatterMessage) {
            await onPostChatterMessage(selectedRecordId, body);
            const refreshed = await onLoadRecordDetail?.(selectedRecordId);
            if (refreshed) setDetailData(refreshed);
          }
        }}
        onScheduleActivity={async (input) => {
          if (selectedRecordId && onScheduleActivity) {
            await onScheduleActivity(selectedRecordId, input);
            const refreshed = await onLoadRecordDetail?.(selectedRecordId);
            if (refreshed) setDetailData(refreshed);
          }
        }}
        onOpenRelation={onOpenRelation}
      />
    );
  }

  return (
    <div
      className="space-y-3.5"
      data-testid={`metadata-model-${metadata.model}`}
    >
      <MetadataToolbar
        metadata={metadata}
        viewMode={viewMode}
        onSwitchMode={handleSwitchMode}
        canCreate={permissions.create}
        onNewRecord={() =>
          metadata.view.supportedModes.includes('form') && onSaveRecord
            ? void openRecordForm(null)
            : setCreateOpen(true)
        }
        onBack={onBack}
        searchQuery={effectiveSearch}
        onSearchQueryChange={setSearchText}
        activeFilters={effectiveFilters}
        onToggleFilter={toggleFilterPreset}
        customFilters={customFilters}
        onAddCustomFilter={handleAddCustomFilter}
        onRemoveCustomFilter={handleRemoveCustomFilter}
        groupByChoices={groupByChoices}
        activeListGroupBy={activeListGroupBy}
        onGroupByChange={setListGroupByValue}
        includeArchived={includeArchived}
        onToggleArchived={onToggleArchived}
        density={density}
        onToggleDensity={handleToggleDensity}
      />

      {stageError && (
        <div
          role="alert"
          className="p-2.5 rounded border border-[color:var(--craft-accent-critical)]/50 bg-[var(--craft-surface-elevated)] text-xs text-[var(--craft-accent-critical)]"
        >
          {stageError}
        </div>
      )}

      {/* Main Metadata View Surface */}
      {loading || detailLoading ? (
        <div className="rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)] p-6 space-y-2.5">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-11 rounded bg-[var(--craft-surface-elevated)] animate-pulse"
            />
          ))}
        </div>
      ) : viewMode === 'schema' ? (
        <MetadataSchemaView metadata={metadata} />
      ) : viewMode === 'pivot' || viewMode === 'graph' ? (
        <MetadataPivotGraphView
          mode={viewMode}
          metadata={metadata}
          data={readGroupData}
          loading={readGroupLoading}
          rowField={pivotRow}
          colField={pivotCol}
          measure={pivotMeasure}
          onChangeAxis={({ rowField: r, colField: c, measure: m }) => {
            setPivotRow(r);
            setPivotCol(c);
            setPivotMeasure(m);
            void refreshPivotGraph(r, c, m);
          }}
        />
      ) : filteredRecords.length === 0 ? (
        <div className="rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)] py-12 px-4 text-center space-y-2.5">
          <div className="font-[var(--craft-font-display)] font-bold text-base text-[var(--craft-text-primary)]">
            {metadata.view.emptyTitle}
          </div>
          <p className="text-xs text-[var(--craft-text-secondary)] max-w-md mx-auto">
            {metadata.view.emptyDescription}
          </p>
          {permissions.create && (
            <button
              type="button"
              onClick={() =>
                metadata.view.supportedModes.includes('form') && onSaveRecord
                  ? void openRecordForm(null)
                  : setCreateOpen(true)
              }
              className="mt-2 inline-flex items-center gap-1.5 px-4 py-1.5 chamfer-sm bg-[var(--craft-accent-primary)] hover:bg-[var(--craft-accent-primary-hover)] text-[var(--craft-text-inverse)] text-xs font-bold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New {metadata.singularTitle}</span>
            </button>
          )}
        </div>
      ) : viewMode === 'kanban' ? (
        <MetadataKanbanBoard
          metadata={metadata}
          listFields={listFields}
          rowActions={rowActions}
          kanbanStageField={kanbanStageField}
          onChangeGroupBy={setKanbanGroupBy}
          kanbanGroups={kanbanGroups}
          relations={relations}
          relationLabelMap={relationLabelMap}
          canWrite={permissions.write}
          busyKey={busyKey}
          onOpenRecord={(id) => void openRecordForm(id)}
          onInspectRecord={onInspectRecord}
          onMoveStage={handleMoveStage}
          onRunAction={(act, id) => void triggerRowAction(act, id)}
        />
      ) : (
        <MetadataVirtualTable
          metadata={metadata}
          listFields={listFields}
          rowActions={rowActions}
          records={filteredRecords}
          groupedBuckets={groupedListBuckets}
          primaryMonetaryField={primaryMonetaryField}
          relations={relations}
          relationLabelMap={relationLabelMap}
          sortColumn={effectiveSortCol}
          sortDirection={effectiveSortDir}
          onHeaderSort={handleHeaderSort}
          onOpenRecord={(id) => void openRecordForm(id)}
          onInspectRecord={onInspectRecord}
          onOpenRelation={onOpenRelation}
          canWrite={permissions.write}
          busyKey={busyKey}
          onRunAction={(act, id) => void triggerRowAction(act, id)}
          density={density}
        />
      )}

      {/* Quick Create Modal */}
      <MetadataFormModal
        open={createOpen}
        metadata={metadata}
        relations={relations}
        onClose={() => setCreateOpen(false)}
        onSubmit={onCreateRecord}
      />

      {/* Action Prompt Modal */}
      <ModalFrame
        open={promptAction !== null}
        title={promptAction?.action.label ?? 'Run Action'}
        onClose={() => setPromptAction(null)}
        maxWidthClass="max-w-md"
      >
        {promptAction?.action.promptField && (
          <form onSubmit={handlePromptSubmit} className="space-y-3">
            <div>
              <label
                htmlFor="action-prompt-input"
                className="block text-xs text-[var(--craft-text-secondary)] mb-1"
              >
                {promptAction.action.promptField.label}
              </label>
              <input
                id="action-prompt-input"
                type="text"
                value={promptValue}
                onChange={(e) => setPromptValue(e.target.value)}
                placeholder={promptAction.action.promptField.placeholder}
                className="w-full px-3 py-2 rounded bg-[var(--craft-surface-canvas)] border border-[color:var(--craft-border-default)] text-xs text-[var(--craft-text-primary)] focus:outline-none focus:border-[color:var(--craft-accent-telemetry)]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPromptAction(null)}
                className="px-3 py-1.5 rounded text-xs text-[var(--craft-text-secondary)] hover:bg-[var(--craft-surface-interactive)]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 chamfer-sm bg-[var(--craft-accent-primary)] text-[var(--craft-text-inverse)] text-xs font-bold"
              >
                Execute
              </button>
            </div>
          </form>
        )}
      </ModalFrame>
    </div>
  );
};
