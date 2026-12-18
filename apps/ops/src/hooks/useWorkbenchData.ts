import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AgentProposedActionDto,
  AuthSessionDto,
  BootstrapMetadataResponse,
  DashboardSnapshotResponse,
  DomainNode,
  GetViewsResponse,
  One2manyCommand,
  WorkspaceDto,
  WorkspaceScopeSpec,
} from '@craft/contract';
import { apiClient } from '../lib/apiClient';
import {
  buildWorkspaceDomainFilter,
  resolveWorkspaceScope,
} from '../lib/workspaceScope';

export interface UseWorkbenchDataOptions {
  session: AuthSessionDto | null;
  activeOrgId: string;
  activeWorkspaceId: string;
  activeModelKey: string | null;
  workspaceFilterEnabled: boolean;
  onWorkspaceCreated: (workspaceId: string) => void;
}

export function useWorkbenchData({
  session,
  activeOrgId,
  activeWorkspaceId,
  activeModelKey,
  workspaceFilterEnabled,
  onWorkspaceCreated,
}: UseWorkbenchDataOptions) {
  const [bootstrap, setBootstrap] = useState<BootstrapMetadataResponse | null>(
    null,
  );
  const [dashboard, setDashboard] = useState<DashboardSnapshotResponse | null>(
    null,
  );
  const [activeViews, setActiveViews] = useState<GetViewsResponse | null>(null);
  const [modelRecords, setModelRecords] = useState<Record<string, unknown>[]>(
    [],
  );
  const [relationLabelMap, setRelationLabelMap] = useState<
    Record<string, Record<string, string>>
  >({});

  const [includeArchived, setIncludeArchived] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSearchFilters, setActiveSearchFilters] = useState<string[]>([]);
  const [customDomain, setCustomDomain] = useState<DomainNode[]>([]);
  const [activeGroupBy, setActiveGroupBy] = useState('');
  const [activeSortCol, setActiveSortCol] = useState('');
  const [activeSortDir, setActiveSortDir] = useState<'asc' | 'desc'>('asc');
  const [recordsLoading, setRecordsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionAlert, setActionAlert] = useState<string | null>(null);

  const workspaceScope: WorkspaceScopeSpec = useMemo(
    () => resolveWorkspaceScope(activeWorkspaceId, dashboard?.workspaces ?? []),
    [activeWorkspaceId, dashboard?.workspaces],
  );

  const workspaceDomainFilter = useMemo(() => {
    if (!workspaceFilterEnabled || !activeModelKey) {
      return [];
    }
    return buildWorkspaceDomainFilter(workspaceScope, activeModelKey);
  }, [workspaceFilterEnabled, workspaceScope, activeModelKey]);

  const flushTenantContext = useCallback(() => {
    setActiveViews(null);
    setModelRecords([]);
    setRelationLabelMap({});
    setSearchQuery('');
    setActiveSearchFilters([]);
    setCustomDomain([]);
    setActiveGroupBy('');
    setActiveSortCol('');
    setActiveSortDir('asc');
  }, []);

  const clearAllSessionData = useCallback(() => {
    setBootstrap(null);
    setDashboard(null);
    flushTenantContext();
  }, [flushTenantContext]);

  const refreshDashboard = useCallback(async () => {
    const snap = await apiClient.getDashboard();
    setDashboard(snap);
  }, []);

  const refreshActiveModelRecords = useCallback(
    async (
      modelKey: string,
      opts?: {
        archived?: boolean;
        search?: string;
        filters?: string[];
        extraDomain?: DomainNode[];
        groupBy?: string;
        sortCol?: string;
        sortDir?: 'asc' | 'desc';
      },
    ) => {
      const archivedFlag = opts?.archived ?? includeArchived;
      const searchStr = opts?.search ?? searchQuery;
      const filterNames = opts?.filters ?? activeSearchFilters;
      const extraDom = opts?.extraDomain ?? customDomain;
      const groupByStr = opts?.groupBy ?? activeGroupBy;
      const sortColStr =
        opts?.sortCol !== undefined ? opts.sortCol : activeSortCol;
      const sortDirStr =
        opts?.sortDir !== undefined ? opts.sortDir : activeSortDir;
      const order = sortColStr ? `${sortColStr} ${sortDirStr}` : undefined;

      const presets = bootstrap?.models[modelKey]?.view.searchFilters ?? [];
      const domain: DomainNode[] = [];
      if (workspaceFilterEnabled) {
        domain.push(...buildWorkspaceDomainFilter(workspaceScope, modelKey));
      }
      for (const fname of filterNames) {
        const found = presets.find((p) => p.name === fname);
        if (found) domain.push(...found.domain);
      }
      if (extraDom.length > 0) {
        domain.push(...extraDom);
      }

      setRecordsLoading(true);
      try {
        const [viewsRes, searchRes] = await Promise.all([
          apiClient.getViews(modelKey),
          apiClient.webSearchRead(modelKey, {
            domain,
            search: searchStr,
            order,
            groupBy: groupByStr || undefined,
            includeArchived: archivedFlag,
            limit: 200,
          }),
        ]);
        setActiveViews(viewsRes);
        setModelRecords(searchRes.records);
        setRelationLabelMap(searchRes.relations ?? {});
      } finally {
        setRecordsLoading(false);
      }
    },
    [
      includeArchived,
      searchQuery,
      activeSearchFilters,
      customDomain,
      activeGroupBy,
      activeSortCol,
      activeSortDir,
      bootstrap,
      workspaceFilterEnabled,
      workspaceScope,
    ],
  );

  // Reset search facets when switching between models
  useEffect(() => {
    setSearchQuery('');
    setActiveSearchFilters([]);
    setCustomDomain([]);
    setActiveGroupBy('');
    setActiveSortCol('');
    setActiveSortDir('asc');
    setRelationLabelMap({});
  }, [activeModelKey]);

  // Boot bootstrap & dashboard once authenticated or org switches
  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    apiClient.setActiveCompanyId(activeOrgId);
    (async () => {
      try {
        const [meta, snap] = await Promise.all([
          apiClient.getBootstrap(),
          apiClient.getDashboard(),
        ]);
        if (cancelled) return;
        setBootstrap(meta);
        setDashboard(snap);
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error
              ? err.message
              : 'Failed to connect to CRAFT API kernel.',
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session, activeOrgId]);

  useEffect(() => {
    if (!session || !activeModelKey) {
      setActiveViews(null);
      return;
    }
    const timer = setTimeout(
      () => {
        refreshActiveModelRecords(activeModelKey, {
          archived: includeArchived,
          search: searchQuery,
          filters: activeSearchFilters,
          extraDomain: customDomain,
          groupBy: activeGroupBy,
          sortCol: activeSortCol,
          sortDir: activeSortDir,
        }).catch((err) => {
          setActionAlert(
            err instanceof Error ? err.message : 'Unable to load model records.',
          );
        });
      },
      searchQuery ? 160 : 0,
    );
    return () => clearTimeout(timer);
  }, [
    session,
    activeModelKey,
    includeArchived,
    searchQuery,
    activeSearchFilters,
    customDomain,
    activeGroupBy,
    activeSortCol,
    activeSortDir,
    activeOrgId,
    activeWorkspaceId,
    workspaceFilterEnabled,
    refreshActiveModelRecords,
  ]);

  // Live SSE Event Stream Subscription
  const sseRefreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!session) return;
    const unsubscribe = apiClient.subscribeEventStream((ev) => {
      if (ev.type === 'activity' && ev.activity) {
        const incoming = ev.activity;
        setDashboard((prev) => {
          if (!prev) return prev;
          if (prev.activities.some((a) => a.id === incoming.id)) return prev;
          return {
            ...prev,
            activities: [incoming, ...prev.activities].slice(0, 25),
          };
        });
      } else if (
        ev.type === 'record_mutated' ||
        ev.type === 'agent_executed'
      ) {
        if (sseRefreshTimer.current) clearTimeout(sseRefreshTimer.current);
        sseRefreshTimer.current = setTimeout(() => {
          void refreshDashboard().catch(() => {});
        }, 250);
      }
    });
    return () => {
      if (sseRefreshTimer.current) clearTimeout(sseRefreshTimer.current);
      unsubscribe();
    };
  }, [session?.token, activeOrgId, refreshDashboard]);

  const activeModelMeta =
    activeViews?.metadata ??
    (activeModelKey && bootstrap ? bootstrap.models[activeModelKey] ?? null : null);

  const allModels = useMemo(
    () => (bootstrap ? Object.values(bootstrap.models) : []),
    [bootstrap],
  );

  const runGuarded = useCallback(
    async (fn: () => Promise<void>) => {
      setActionAlert(null);
      try {
        await fn();
      } catch (err) {
        setActionAlert(
          err instanceof Error
            ? err.message
            : 'Action was rejected by CRAFT runtime gate.',
        );
        await refreshDashboard().catch(() => {});
      }
    },
    [refreshDashboard],
  );

  const handleAdvanceWorkflow = useCallback(
    (workflowId: string) =>
      runGuarded(async () => {
        await apiClient.executeAction(
          'workflow.pipeline',
          workflowId,
          'advance_step',
        );
        await refreshDashboard();
        if (activeModelKey === 'workflow.pipeline') {
          await refreshActiveModelRecords('workflow.pipeline');
        }
      }),
    [activeModelKey, refreshActiveModelRecords, refreshDashboard, runGuarded],
  );

  const handleResolveSubsystem = useCallback(
    (subsystemId: string) =>
      runGuarded(async () => {
        await apiClient.executeAction(
          'observability.health',
          subsystemId,
          'resolve_alert',
        );
        await refreshDashboard();
        if (activeModelKey === 'observability.health') {
          await refreshActiveModelRecords('observability.health');
        }
      }),
    [activeModelKey, refreshActiveModelRecords, refreshDashboard, runGuarded],
  );

  const handleCreateRecord = useCallback(
    async (modelKey: string, values: Record<string, unknown>) => {
      setActionAlert(null);
      await apiClient.webSave(modelKey, { id: null, values });
      await refreshDashboard();
      if (activeModelKey === modelKey) {
        await refreshActiveModelRecords(modelKey);
      }
    },
    [activeModelKey, refreshActiveModelRecords, refreshDashboard],
  );

  const handleSaveRecord = useCallback(
    async (
      modelKey: string,
      payload: {
        id: string | null;
        values: Record<string, unknown>;
        one2many: Record<string, One2manyCommand[]>;
      },
    ) => {
      setActionAlert(null);
      await apiClient.webSave(modelKey, payload);
      await refreshDashboard();
      if (activeModelKey === modelKey) {
        await refreshActiveModelRecords(modelKey);
      }
    },
    [activeModelKey, refreshActiveModelRecords, refreshDashboard],
  );

  const handleArchiveOrDelete = useCallback(
    async (modelKey: string, id: string, mode: 'archive' | 'unlink') => {
      await runGuarded(async () => {
        await apiClient.unlinkOrArchive(modelKey, [id], mode);
        await refreshDashboard();
        if (activeModelKey === modelKey) {
          await refreshActiveModelRecords(modelKey);
        }
      });
    },
    [activeModelKey, refreshActiveModelRecords, refreshDashboard, runGuarded],
  );

  const handleRunModelAction = useCallback(
    async (
      modelKey: string,
      actionName: string,
      recordId?: string,
      payload: Record<string, unknown> = {},
    ) => {
      if (!recordId) return;
      await runGuarded(async () => {
        await apiClient.executeAction(modelKey, recordId, actionName, payload);
        await refreshDashboard();
        if (activeModelKey === modelKey) {
          await refreshActiveModelRecords(modelKey);
        }
      });
    },
    [activeModelKey, refreshActiveModelRecords, refreshDashboard, runGuarded],
  );

  const handleExecuteLiveAgent = useCallback(
    async (agentId: string, objective: string) => {
      const result = await apiClient.executeLiveAgent(agentId, objective);
      await refreshDashboard();
      if (activeModelKey === 'intelligence.agent') {
        await refreshActiveModelRecords('intelligence.agent');
      }
      return result;
    },
    [activeModelKey, refreshActiveModelRecords, refreshDashboard],
  );

  const handleApplyAgentProposal = useCallback(
    async (agentId: string, proposal: AgentProposedActionDto) => {
      const res = await apiClient.applyAgentAction(agentId, {
        proposalId: proposal.id,
        title: proposal.title,
        operation: proposal.operation,
        model: proposal.model,
        recordId: proposal.recordId,
        actionName: proposal.actionName,
        values: proposal.values ?? {},
        chatterBody: proposal.chatterBody,
      });
      await refreshDashboard();
      if (
        activeModelKey &&
        (activeModelKey === res.model || activeModelKey === 'intelligence.agent')
      ) {
        await refreshActiveModelRecords(activeModelKey);
      }
      return { model: res.model, recordId: res.recordId };
    },
    [activeModelKey, refreshActiveModelRecords, refreshDashboard],
  );

  const handleCreateWorkspace = useCallback(
    async (name: string, icon: WorkspaceDto['icon']) => {
      const ws = await apiClient.createWorkspace(name, icon);
      onWorkspaceCreated(ws.id);
      await refreshDashboard();
    },
    [onWorkspaceCreated, refreshDashboard],
  );

  const handleResetDemoData = useCallback(async () => {
    const fresh = await apiClient.resetDemoData();
    setDashboard(fresh);
    if (activeModelKey) {
      await refreshActiveModelRecords(activeModelKey);
    }
  }, [activeModelKey, refreshActiveModelRecords]);

  const handleMarkAllNotificationsRead = useCallback(async () => {
    const updated = await apiClient.markAllNotificationsRead();
    setDashboard((prev) =>
      prev ? { ...prev, notifications: updated } : prev,
    );
  }, []);

  return {
    bootstrap,
    dashboard,
    workspaceScope,
    workspaceDomainFilter,
    activeViews,
    activeModelMeta,
    allModels,
    modelRecords,
    relationLabelMap,
    recordsLoading,
    loadError,
    setLoadError,
    actionAlert,
    setActionAlert,
    includeArchived,
    setIncludeArchived,
    searchQuery,
    setSearchQuery,
    activeSearchFilters,
    setActiveSearchFilters,
    customDomain,
    setCustomDomain,
    activeGroupBy,
    setActiveGroupBy,
    activeSortCol,
    setActiveSortCol,
    setSortDir: setActiveSortDir,
    activeSortDir,
    flushTenantContext,
    clearAllSessionData,
    refreshDashboard,
    refreshActiveModelRecords,
    handleAdvanceWorkflow,
    handleResolveSubsystem,
    handleCreateRecord,
    handleSaveRecord,
    handleArchiveOrDelete,
    handleRunModelAction,
    handleExecuteLiveAgent,
    handleApplyAgentProposal,
    handleCreateWorkspace,
    handleResetDemoData,
    handleMarkAllNotificationsRead,
  };
}
