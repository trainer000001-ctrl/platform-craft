import React, { useMemo } from 'react';
import {
  Boxes,
  DollarSign,
  FolderKanban,
  Users,
  X,
} from 'lucide-react';
import type {
  AddonNavItem,
  DomainNode,
  ModelMetadata,
  One2manyCommand,
  ReadGroupRequest,
  ReadGroupResponse,
  RecordDetailResponse,
  RelationOptionDto,
  SmartButtonCountDto,
  WorkbenchDomainGroup,
  WorkspaceScopeSpec,
} from '@craft/contract';
import { EmptyState, MetadataModelView, UiDensity } from '@craft/ui';

const FALLBACK_DOMAIN_BY_NAV: Record<string, WorkbenchDomainGroup> = {
  organization: 'people-accounts',
  relationships: 'people-accounts',
  communication: 'people-accounts',
  finance: 'finance-assets',
  resources: 'finance-assets',
  integrations: 'finance-assets',
  workflow: 'delivery-automation',
  engineering: 'delivery-automation',
  intelligence: 'delivery-automation',
};

const DOMAIN_GROUPS: Array<{
  id: WorkbenchDomainGroup;
  label: string;
  Icon: React.FC<{ className?: string }>;
}> = [
  {
    id: 'people-accounts',
    label: 'People & Accounts',
    Icon: Users,
  },
  {
    id: 'finance-assets',
    label: 'Finance & Assets',
    Icon: DollarSign,
  },
  {
    id: 'delivery-automation',
    label: 'Delivery & Automation',
    Icon: Boxes,
  },
];

export interface WorkbenchSurfaceProps {
  models: ModelMetadata[];
  navigation?: AddonNavItem[];
  activeModelKey: string;
  onSelectModel: (modelKey: string) => void;
  scope: WorkspaceScopeSpec;
  scopeFilterActive: boolean;
  workspaceFilterEnabled: boolean;
  onToggleWorkspaceFilter: () => void;
  activeMeta: ModelMetadata | null;
  childMetadataMap: Record<string, ModelMetadata>;
  records: Record<string, unknown>[];
  relations?: Record<string, RelationOptionDto[]>;
  relationLabelMap?: Record<string, Record<string, string>>;
  permissions?: {
    read: boolean;
    write: boolean;
    create: boolean;
    unlink: boolean;
  };
  loading: boolean;
  includeArchived: boolean;
  onToggleArchived: (value: boolean) => void;
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  activeFilters: string[];
  onToggleFilter: (name: string) => void;
  customDomain?: DomainNode[];
  onCustomDomainChange?: (domain: DomainNode[]) => void;
  groupByField: string;
  onGroupByChange: (field: string) => void;
  density?: UiDensity;
  onToggleDensity?: () => void;
  initialRecordId: string | null;
  onConsumeInitialRecordId: () => void;
  onInspectRecord?: (recordId: string) => void;
  onOpenRelation: (model: string, recordId: string) => void;
  onBackToDeck: () => void;
  onCreateRecord: (values: Record<string, unknown>) => Promise<void>;
  onSaveRecord: (payload: {
    id: string | null;
    values: Record<string, unknown>;
    one2many: Record<string, One2manyCommand[]>;
  }) => Promise<void>;
  onLoadRecordDetail: (id: string) => Promise<RecordDetailResponse>;
  onArchiveOrDelete: (id: string, mode: 'archive' | 'unlink') => Promise<void>;
  onOnchange: (payload: {
    id?: string | null;
    values: Record<string, unknown>;
    one2many?: Record<string, One2manyCommand[]>;
    changedField?: string;
  }) => Promise<{ values: Record<string, unknown>; warnings?: string[] }>;
  onLoadReadGroup: (req: ReadGroupRequest) => Promise<ReadGroupResponse>;
  onPostChatterMessage: (recordId: string, body: string) => Promise<void>;
  onScheduleActivity: (
    recordId: string,
    input: {
      activityType: string;
      summary: string;
      dueDate: string;
      note?: string;
    },
  ) => Promise<void>;
  sortColumn: string;
  sortDirection: 'asc' | 'desc';
  onSortChange: (col: string, dir: 'asc' | 'desc') => void;
  onNavigateSmartButton: (btn: SmartButtonCountDto) => void;
  onUploadAttachment: (model: string, recordId: string, file: File) => Promise<void>;
  onDownloadAttachment: (attId: string, filename: string) => Promise<void>;
  onDeleteAttachment: (attId: string) => Promise<void>;
  onRunAction: (
    actionName: string,
    recordId?: string,
    payload?: Record<string, unknown>,
  ) => Promise<void>;
}

export const WorkbenchSurface: React.FC<WorkbenchSurfaceProps> = ({
  models,
  navigation = [],
  activeModelKey,
  onSelectModel,
  scope,
  scopeFilterActive,
  workspaceFilterEnabled,
  onToggleWorkspaceFilter,
  activeMeta,
  childMetadataMap,
  records,
  relations,
  relationLabelMap,
  permissions,
  loading,
  includeArchived,
  onToggleArchived,
  searchQuery,
  onSearchQueryChange,
  activeFilters,
  onToggleFilter,
  customDomain,
  onCustomDomainChange,
  groupByField,
  onGroupByChange,
  density,
  onToggleDensity,
  initialRecordId,
  onConsumeInitialRecordId,
  onInspectRecord,
  onOpenRelation,
  onBackToDeck,
  onCreateRecord,
  onSaveRecord,
  onLoadRecordDetail,
  onArchiveOrDelete,
  onOnchange,
  onLoadReadGroup,
  onPostChatterMessage,
  onScheduleActivity,
  sortColumn,
  sortDirection,
  onSortChange,
  onNavigateSmartButton,
  onUploadAttachment,
  onDownloadAttachment,
  onDeleteAttachment,
  onRunAction,
}) => {
  const groupedModels = useMemo(() => {
    const navById = new Map<string, AddonNavItem>(
      navigation.map((item) => [item.id, item]),
    );
    const visibleModels = models.filter((m) => {
      if (m.archetype === 'abstract') return false;
      const navItem = navById.get(m.navId);
      if (navItem?.surfaceId) {
        return navItem.surfaceId === 'workbench';
      }
      return m.navId !== 'observability';
    });

    return DOMAIN_GROUPS.map((group) => ({
      ...group,
      items: visibleModels
        .filter((m) => {
          const navItem = navById.get(m.navId);
          const resolvedGroup =
            navItem?.domainGroup ??
            FALLBACK_DOMAIN_BY_NAV[m.navId] ??
            'delivery-automation';
          return resolvedGroup === group.id;
        })
        .sort((a, b) => {
          const orderA = navById.get(a.navId)?.order ?? 99;
          const orderB = navById.get(b.navId)?.order ?? 99;
          return orderA - orderB || a.title.localeCompare(b.title);
        }),
    }));
  }, [models, navigation]);

  return (
    <div className="space-y-3">
      {/* Three-Domain Navigation Strip + Active Workspace Filter Chip */}
      <div className="rounded-lg border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)] p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-[var(--craft-font-display)] font-bold text-sm text-[var(--craft-text-primary)]">
              02 — Workbench · Domain Models
            </h1>
            <p className="text-[11px] text-[var(--craft-text-secondary)]">
              Three domain groups powered by MikroORM AddonKernel metadata
            </p>
          </div>

          {scope.icon !== 'company' && (
            <button
              type="button"
              onClick={onToggleWorkspaceFilter}
              aria-pressed={workspaceFilterEnabled}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11px] font-medium transition-colors ${
                workspaceFilterEnabled && scopeFilterActive
                  ? 'border-[color:var(--craft-accent-telemetry)] bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-telemetry)]'
                  : 'border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)] text-[var(--craft-text-secondary)]'
              }`}
            >
              <FolderKanban className="w-3.5 h-3.5 shrink-0" />
              <span>
                {workspaceFilterEnabled && scopeFilterActive
                  ? `Workspace Scope: ${scope.label}`
                  : `Scope Paused (${scope.label})`}
              </span>
              {workspaceFilterEnabled && scopeFilterActive && (
                <X className="w-3 h-3 opacity-75" />
              )}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-2">
          {groupedModels.map((group) => {
            const Icon = group.Icon;
            return (
              <div
                key={group.id}
                className="rounded-md border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)] p-2 space-y-1.5"
              >
                <div className="flex items-center gap-1.5 px-1 text-[10px] font-mono uppercase tracking-wider text-[var(--craft-text-muted)]">
                  <Icon className="w-3 h-3 text-[var(--craft-accent-telemetry)]" />
                  <span>{group.label}</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {group.items.map((m) => {
                    const isActive = m.model === activeModelKey;
                    const isPinned = scope.pinnedModels.includes(m.model);
                    return (
                      <button
                        key={m.model}
                        type="button"
                        onClick={() => onSelectModel(m.model)}
                        className={`px-2 py-1 rounded text-xs font-medium border transition-colors ${
                          isActive
                            ? 'border-[color:var(--craft-accent-primary)] bg-[var(--craft-accent-primary)] text-[var(--craft-text-inverse)] font-bold'
                            : isPinned
                            ? 'border-[color:var(--craft-border-default)] bg-[var(--craft-surface-base)] text-[var(--craft-text-primary)] hover:border-[color:var(--craft-accent-telemetry)]'
                            : 'border-[color:var(--craft-border-subtle)] bg-transparent text-[var(--craft-text-secondary)] hover:text-[var(--craft-text-primary)] hover:bg-[var(--craft-surface-interactive)]'
                        }`}
                      >
                        {m.title}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Metadata-Driven Model Workspace */}
      {!activeMeta ? (
        <EmptyState
          title="Select a Domain Model"
          description="Choose any module from People & Accounts, Finance & Assets, or Delivery & Automation above."
          actionLabel="Return to Command Deck"
          onAction={onBackToDeck}
        />
      ) : (
        <MetadataModelView
          key={activeMeta.model}
          metadata={activeMeta}
          childMetadataMap={childMetadataMap}
          records={records}
          relations={relations}
          relationLabelMap={relationLabelMap}
          permissions={permissions}
          loading={loading}
          includeArchived={includeArchived}
          onToggleArchived={onToggleArchived}
          searchQuery={searchQuery}
          onSearchQueryChange={onSearchQueryChange}
          activeFilters={activeFilters}
          onToggleFilter={onToggleFilter}
          customDomain={customDomain}
          onCustomDomainChange={onCustomDomainChange}
          groupByField={groupByField}
          onGroupByChange={onGroupByChange}
          density={density}
          onToggleDensity={onToggleDensity}
          initialRecordId={initialRecordId}
          onConsumeInitialRecordId={onConsumeInitialRecordId}
          onInspectRecord={onInspectRecord}
          onOpenRelation={onOpenRelation}
          onBack={onBackToDeck}
          onCreateRecord={onCreateRecord}
          onSaveRecord={onSaveRecord}
          onLoadRecordDetail={onLoadRecordDetail}
          onArchiveOrDelete={onArchiveOrDelete}
          onOnchange={onOnchange}
          onLoadReadGroup={onLoadReadGroup}
          onPostChatterMessage={onPostChatterMessage}
          onScheduleActivity={onScheduleActivity}
          sortColumn={sortColumn}
          sortDirection={sortDirection}
          onSortChange={onSortChange}
          onNavigateSmartButton={(btn) => {
            onNavigateSmartButton(btn);
          }}
          onUploadAttachment={onUploadAttachment}
          onDownloadAttachment={onDownloadAttachment}
          onDeleteAttachment={onDeleteAttachment}
          onRunAction={onRunAction}
        />
      )}
    </div>
  );
};
