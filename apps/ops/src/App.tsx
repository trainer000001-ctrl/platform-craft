import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityCategory,
  InspectorTarget,
  MetricsTimeframe,
  SurfaceId,
} from '@craft/contract';
import {
  CommandPaletteEntry,
  MetadataFormModal,
  MotionProvider,
  WorkspaceShell,
} from '@craft/ui';
import { apiClient } from './lib/apiClient';
import {
  CanvasLens,
  mapLegacyNavToRoute,
  ObservatorySection,
  StudioSection,
} from './lib/workspaceRoute';
import { filterAgentsForScope } from './lib/workspaceScope';
import { CommandDeckSurface } from './surfaces/CommandDeckSurface';
import { WorkbenchSurface } from './surfaces/WorkbenchSurface';
import { CanvasSurface } from './surfaces/CanvasSurface';
import { ObservatorySurface } from './surfaces/ObservatorySurface';
import { StudioSurface } from './surfaces/StudioSurface';
import { InspectorContent } from './surfaces/InspectorContent';
import { AuthGateScreen } from './components/AuthGateScreen';
import {
  CreateWorkspaceModal,
  HealthInspectorModal,
  InfoModal,
} from './components/OpsModals';
import { useAuthSession } from './hooks/useAuthSession';
import { useWorkspaceNavigation } from './hooks/useWorkspaceNavigation';
import { useWorkbenchData } from './hooks/useWorkbenchData';

export default function App() {
  const navToModelRef = useRef<Record<string, string> | undefined>(undefined);
  const nav = useWorkspaceNavigation(navToModelRef.current);

  const clearDataRef = useRef<() => void>(() => {});
  const auth = useAuthSession({
    onOrgResolved: nav.resolveOrgFromSession,
    onSessionCleared: useCallback(() => clearDataRef.current(), []),
  });

  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [deployAgentOpen, setDeployAgentOpen] = useState(false);
  const [createWorkspaceOpen, setCreateWorkspaceOpen] = useState(false);
  const [inspectorTarget, setInspectorTarget] =
    useState<InspectorTarget | null>(null);
  const [selectedSubsystemId, setSelectedSubsystemId] = useState<string | null>(
    null,
  );
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [metricsTimeframe, setMetricsTimeframe] =
    useState<MetricsTimeframe>('this-month');
  const [activityFilter, setActivityFilter] = useState<
    'all' | ActivityCategory
  >('all');

  const activeModelKey =
    nav.route.surface === 'workbench' ? nav.route.modelKey : null;

  const data = useWorkbenchData({
    session: auth.session,
    activeOrgId: nav.activeOrgId,
    activeWorkspaceId: nav.activeWorkspaceId,
    activeModelKey,
    workspaceFilterEnabled: nav.workspaceFilterEnabled,
    onWorkspaceCreated: useCallback(
      (wsId) => nav.updateRoute((prev) => ({ ...prev, workspaceId: wsId })),
      [nav.updateRoute],
    ),
  });

  navToModelRef.current = data.bootstrap?.navToModel;

  clearDataRef.current = () => {
    data.clearAllSessionData();
    setInspectorTarget(null);
    setSelectedSubsystemId(null);
    nav.updateRoute((prev) => ({ ...prev, surface: 'deck', recordId: null }));
  };

  const resolvedScope = data.workspaceScope;
  const resolvedDomainFilter = data.workspaceDomainFilter;

  useEffect(() => {
    nav.syncValidWorkspace(data.dashboard?.workspaces);
  }, [data.dashboard?.workspaces, nav.syncValidWorkspace]);

  const activeOrg = useMemo(
    () => nav.findActiveOrg(data.dashboard?.organizations),
    [nav.findActiveOrg, data.dashboard?.organizations],
  );

  const selectedSubsystem = useMemo(
    () =>
      data.dashboard?.healthSubsystems.find(
        (s) => s.id === selectedSubsystemId,
      ) ?? null,
    [data.dashboard, selectedSubsystemId],
  );

  const scopedAgents = useMemo(() => {
    const all = data.dashboard?.agents ?? [];
    const matched = filterAgentsForScope(all, resolvedScope);
    return matched.length > 0 ? matched : all;
  }, [data.dashboard?.agents, resolvedScope]);

  const handleOpenLinkedRecord = useCallback(
    (targetModel: string, recordId: string) => {
      nav.updateRoute((prev) => ({
        ...prev,
        surface: 'workbench',
        modelKey: targetModel,
        recordId: recordId || null,
      }));
    },
    [nav.updateRoute],
  );

  const handleInspectRecord = useCallback((model: string, recordId: string) => {
    setInspectorTarget({ kind: 'record', model, recordId });
  }, []);

  const handleLoadRecordDetailByModel = useCallback(
    (model: string, recordId: string) => apiClient.readRecord(model, recordId),
    [],
  );

  const handleRunRecordActionByModel = useCallback(
    async (model: string, actionName: string, recordId: string) => {
      await data.handleRunModelAction(model, actionName, recordId);
    },
    [data.handleRunModelAction],
  );

  const commandEntries: CommandPaletteEntry[] = useMemo(() => {
    if (!data.dashboard || !data.bootstrap) return [];
    const surfaces: CommandPaletteEntry[] = [
      {
        id: 'surf-deck',
        label: '01 — Command Deck',
        sublabel: 'Missions, agent fleet & live SSE pulse telemetry',
        kind: 'surface',
      },
      {
        id: 'surf-workbench',
        label: '02 — Workbench',
        sublabel: 'Metadata-driven lists, forms, kanban & schemas',
        kind: 'surface',
      },
      {
        id: 'surf-canvas',
        label: '03 — Canvas',
        sublabel: 'Interactive workflow, agent, ontology & org lenses',
        kind: 'surface',
      },
      {
        id: 'surf-observatory',
        label: '04 — Observatory',
        sublabel: 'Health subsystems, audit trail, governance & 4-Kitab corpus',
        kind: 'surface',
      },
      {
        id: 'surf-studio',
        label: '05 — Studio',
        sublabel: 'Addons registry, RBAC security, crons & presence',
        kind: 'surface',
      },
    ];
    const wsEntries: CommandPaletteEntry[] = data.dashboard.workspaces.map(
      (ws) => ({
        id: `ws-${ws.id}`,
        label: `Scope: ${ws.name} Workspace`,
        sublabel: `${ws.memberCount} members · ${ws.activeTasks} active missions`,
        kind: 'workspace',
      }),
    );
    const modelEntries: CommandPaletteEntry[] = data.allModels
      .filter((m) => m.archetype !== 'abstract')
      .map((m) => ({
        id: `mod-${m.model}`,
        label: m.title,
        sublabel: m.subtitle,
        kind: 'module',
        keywords: m.model,
      }));
    const agentEntries: CommandPaletteEntry[] = data.dashboard.agents.map(
      (ag) => ({
        id: `ag-${ag.id}`,
        label: `Co-Pilot: ${ag.name}`,
        sublabel: `${ag.department} · ${ag.status}`,
        kind: 'agent',
      }),
    );
    const actionEntries: CommandPaletteEntry[] = [
      {
        id: 'act-deploy-agent',
        label: 'Deploy AI Agent',
        sublabel: 'Create an autonomous agent in intelligence.agent',
        kind: 'action',
      },
      {
        id: 'act-addons',
        label: 'Inspect Addon Kernel Registry',
        sublabel: 'View topological MikroORM addon boot graph',
        kind: 'action',
      },
    ];
    return [
      ...surfaces,
      ...wsEntries,
      ...modelEntries,
      ...agentEntries,
      ...actionEntries,
    ];
  }, [data.dashboard, data.bootstrap, data.allModels]);

  const handleSelectCommandEntry = (entry: CommandPaletteEntry) => {
    if (entry.id.startsWith('surf-')) {
      const surf = entry.id.replace('surf-', '') as SurfaceId;
      nav.updateRoute((prev) => ({ ...prev, surface: surf, recordId: null }));
    } else if (entry.id.startsWith('ws-')) {
      nav.handleSelectWorkspace(entry.id.replace('ws-', ''));
    } else if (entry.id.startsWith('mod-')) {
      const modelKey = entry.id.replace('mod-', '');
      nav.updateRoute((prev) => ({
        ...prev,
        surface: 'workbench',
        modelKey,
        recordId: null,
      }));
    } else if (entry.id.startsWith('ag-')) {
      const agentId = entry.id.replace('ag-', '');
      setInspectorTarget({ kind: 'agent', agentId });
    } else if (entry.id === 'act-deploy-agent') {
      setDeployAgentOpen(true);
    } else if (entry.id === 'act-addons') {
      nav.updateRoute((prev) => ({
        ...prev,
        surface: 'studio',
        studioSection: 'addons',
      }));
    }
  };

  const combinedError = auth.authError ?? data.loadError;
  if (combinedError) {
    return (
      <div className="min-h-screen bg-[var(--craft-surface-canvas)] text-[var(--craft-text-primary)] flex items-center justify-center p-6">
        <div className="max-w-md rounded-lg border border-[color:var(--craft-accent-critical)]/50 bg-[var(--craft-surface-base)] p-6 space-y-3 text-center">
          <h1 className="font-[var(--craft-font-display)] font-bold text-lg">
            Unable to Connect to CRAFT API Kernel
          </h1>
          <p className="text-xs text-[var(--craft-text-secondary)]">
            {combinedError}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 chamfer-sm bg-[var(--craft-accent-primary)] text-[var(--craft-text-inverse)] text-xs font-bold"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  if (!auth.authStatus) {
    return (
      <div className="min-h-screen bg-[var(--craft-surface-canvas)] text-[var(--craft-text-primary)] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="font-[var(--craft-font-display)] font-bold text-lg tracking-[0.16em] text-[var(--craft-accent-primary)]">
            CRAFT COMPANY OS
          </div>
          <div className="font-mono text-xs text-[var(--craft-text-secondary)]">
            Verifying Kernel Session State...
          </div>
        </div>
      </div>
    );
  }

  if (!auth.session) {
    return (
      <AuthGateScreen
        status={auth.authStatus}
        onAuthenticated={auth.handleAuthenticated}
      />
    );
  }

  if (!data.bootstrap || !data.dashboard || !activeOrg) {
    return (
      <div className="min-h-screen bg-[var(--craft-surface-canvas)] text-[var(--craft-text-primary)] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="font-[var(--craft-font-display)] font-bold text-lg tracking-[0.16em] text-[var(--craft-accent-primary)]">
            CRAFT COMPANY OS
          </div>
          <div className="font-mono text-xs text-[var(--craft-text-secondary)]">
            Booting Addon Kernel &amp; Metadata UI...
          </div>
        </div>
      </div>
    );
  }

  const agentMetadata = data.bootstrap.models['intelligence.agent'];
  const allowedOrganizations = data.dashboard.organizations.filter((org) =>
    auth.session!.user.allowedCompanyIds.includes(org.id),
  );
  const visibleOrganizations =
    allowedOrganizations.length > 0
      ? allowedOrganizations
      : data.dashboard.organizations;

  const inspectorMeta = (() => {
    if (!inspectorTarget) {
      return { title: 'Inspector', subtitle: undefined };
    }
    if (inspectorTarget.kind === 'agent') {
      const ag =
        data.dashboard.agents.find((a) => a.id === inspectorTarget.agentId) ??
        scopedAgents[0] ??
        data.dashboard.agents[0];
      return {
        title: ag ? ag.name : 'AI Co-Pilot',
        subtitle: ag ? `${ag.department} · ${ag.role}` : undefined,
      };
    }
    if (inspectorTarget.kind === 'record') {
      const recMeta = data.bootstrap.models[inspectorTarget.model];
      return {
        title: recMeta?.singularTitle ?? inspectorTarget.model,
        subtitle: `${inspectorTarget.model} · ${inspectorTarget.recordId}`,
      };
    }
    return {
      title: `Node ${inspectorTarget.nodeId}`,
      subtitle: `${inspectorTarget.lens} lens`,
    };
  })();

  return (
    <MotionProvider>
      <WorkspaceShell
        version={data.bootstrap.version}
        activeSurface={nav.route.surface}
        onSelectSurface={(surface) =>
          nav.updateRoute((prev) => ({ ...prev, surface, recordId: null }))
        }
        organizations={visibleOrganizations}
        activeOrg={activeOrg}
        onSelectOrg={(orgId) =>
          nav.handleSelectOrg(orgId, () => {
            data.flushTenantContext();
            setInspectorTarget(null);
            setSelectedSubsystemId(null);
          })
        }
        workspaces={data.dashboard.workspaces}
        activeWorkspaceId={nav.activeWorkspaceId}
        onSelectWorkspace={nav.handleSelectWorkspace}
        onOpenCreateWorkspace={() => setCreateWorkspaceOpen(true)}
        notifications={data.dashboard.notifications}
        onMarkAllRead={data.handleMarkAllNotificationsRead}
        currentUser={auth.session.user}
        onLogout={() => void auth.handleLogout()}
        onResetDemoData={() => void data.handleResetDemoData()}
        commandEntries={commandEntries}
        onSelectCommand={handleSelectCommandEntry}
        commandPaletteOpen={commandPaletteOpen}
        onCommandPaletteOpenChange={setCommandPaletteOpen}
        inspectorTarget={inspectorTarget}
        inspectorTitle={inspectorMeta.title}
        inspectorSubtitle={inspectorMeta.subtitle}
        onCloseInspector={() => setInspectorTarget(null)}
        onToggleCoPilot={() => {
          if (inspectorTarget) {
            setInspectorTarget(null);
          } else {
            const preferred =
              scopedAgents.find((a) => a.isLead) ??
              scopedAgents[0] ??
              data.dashboard?.agents[0];
            if (preferred) {
              setInspectorTarget({
                kind: 'agent',
                agentId: preferred.id,
              });
            }
          }
        }}
        inspectorContent={
          <InspectorContent
            target={inspectorTarget}
            agents={data.dashboard.agents}
            models={data.bootstrap.models}
            activeWorkspaceLabel={
              resolvedScope.icon !== 'company' ? resolvedScope.label : undefined
            }
            onSelectAgent={(agentId) =>
              setInspectorTarget({ kind: 'agent', agentId })
            }
            onTogglePause={(agentId) =>
              void data.handleRunModelAction(
                'intelligence.agent',
                'toggle_pause',
                agentId,
              )
            }
            onDispatchTask={async (agentId, task) => {
              await data.handleRunModelAction(
                'intelligence.agent',
                'dispatch_task',
                agentId,
                { task },
              );
            }}
            onRunLiveAi={data.handleExecuteLiveAgent}
            onApplyProposal={data.handleApplyAgentProposal}
            onLoadRecordDetail={handleLoadRecordDetailByModel}
            onRunRecordAction={handleRunRecordActionByModel}
            onInspectRecord={handleInspectRecord}
            onOpenLinkedRecord={handleOpenLinkedRecord}
            onAdvanceWorkflow={data.handleAdvanceWorkflow}
            onOpenAudit={() =>
              nav.updateRoute((prev) => ({
                ...prev,
                surface: 'observatory',
                observatorySection: 'audit',
              }))
            }
            onClose={() => setInspectorTarget(null)}
            presenceMode={nav.presenceMode}
          />
        }
        density={nav.density}
        onToggleDensity={nav.handleToggleDensity}
        themeMode={nav.themeMode}
        onToggleThemeMode={nav.handleToggleThemeMode}
      >
        <div className="space-y-4">
          {data.actionAlert && (
            <div
              role="alert"
              className="p-3 rounded-lg border border-[color:var(--craft-accent-critical)]/50 bg-[var(--craft-surface-elevated)] flex items-center justify-between gap-3 text-xs text-[var(--craft-accent-critical)]"
            >
              <span>{data.actionAlert}</span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    data.setActionAlert(null);
                    nav.updateRoute((prev) => ({
                      ...prev,
                      surface: 'observatory',
                      observatorySection: 'audit',
                    }));
                  }}
                  className="underline font-semibold text-[var(--craft-accent-telemetry)]"
                >
                  Observatory Audit
                </button>
                <button
                  type="button"
                  onClick={() => data.setActionAlert(null)}
                  className="text-[var(--craft-text-secondary)] hover:text-[var(--craft-text-primary)]"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {nav.route.surface === 'deck' && (
            <CommandDeckSurface
              organization={activeOrg}
              scope={resolvedScope}
              liveKpis={data.dashboard.liveKpis}
              workflows={data.dashboard.workflows}
              agents={data.dashboard.agents}
              healthSubsystems={data.dashboard.healthSubsystems}
              activities={data.dashboard.activities}
              activityFilter={activityFilter}
              onChangeActivityFilter={setActivityFilter}
              timeframe={metricsTimeframe}
              onChangeTimeframe={setMetricsTimeframe}
              onAdvanceWorkflow={data.handleAdvanceWorkflow}
              onInspectAgent={(agentId) =>
                setInspectorTarget({ kind: 'agent', agentId })
              }
              onInspectRecord={handleInspectRecord}
              onOpenDeployAgent={() => setDeployAgentOpen(true)}
              onInspectSubsystem={(sub) => setSelectedSubsystemId(sub.id)}
              onNavigateWorkbench={(modelKey) =>
                nav.updateRoute((prev) => ({
                  ...prev,
                  surface: 'workbench',
                  modelKey,
                  recordId: null,
                }))
              }
              onNavigateObservatory={(section) =>
                nav.updateRoute((prev) => ({
                  ...prev,
                  surface: 'observatory',
                  observatorySection: section,
                }))
              }
              onNavigateCanvas={() =>
                nav.updateRoute((prev) => ({ ...prev, surface: 'canvas' }))
              }
              presenceMode={nav.presenceMode}
            />
          )}

          {nav.route.surface === 'workbench' && (
            <WorkbenchSurface
              models={data.allModels}
              navigation={data.bootstrap.navigation}
              activeModelKey={nav.route.modelKey}
              onSelectModel={(modelKey) =>
                nav.updateRoute((prev) => ({
                  ...prev,
                  surface: 'workbench',
                  modelKey,
                  recordId: null,
                }))
              }
              scope={resolvedScope}
              scopeFilterActive={resolvedDomainFilter.length > 0}
              workspaceFilterEnabled={nav.workspaceFilterEnabled}
              onToggleWorkspaceFilter={() =>
                nav.setWorkspaceFilterEnabled((prev) => !prev)
              }
              activeMeta={data.activeModelMeta}
              childMetadataMap={data.bootstrap.models}
              records={data.modelRecords}
              relations={data.activeViews?.relations}
              relationLabelMap={data.relationLabelMap}
              permissions={data.activeViews?.permissions}
              loading={data.recordsLoading}
              includeArchived={data.includeArchived}
              onToggleArchived={data.setIncludeArchived}
              searchQuery={data.searchQuery}
              onSearchQueryChange={data.setSearchQuery}
              activeFilters={data.activeSearchFilters}
              onToggleFilter={(fname) =>
                data.setActiveSearchFilters((prev) =>
                  prev.includes(fname)
                    ? prev.filter((x) => x !== fname)
                    : [...prev, fname],
                )
              }
              customDomain={data.customDomain}
              onCustomDomainChange={data.setCustomDomain}
              groupByField={data.activeGroupBy}
              onGroupByChange={data.setActiveGroupBy}
              density={nav.density}
              onToggleDensity={nav.handleToggleDensity}
              initialRecordId={nav.route.recordId}
              onConsumeInitialRecordId={() =>
                nav.updateRoute((prev) =>
                  prev.recordId ? { ...prev, recordId: null } : prev,
                )
              }
              onInspectRecord={(recordId) =>
                handleInspectRecord(
                  data.activeModelMeta?.model ?? nav.route.modelKey,
                  recordId,
                )
              }
              onOpenRelation={handleOpenLinkedRecord}
              onBackToDeck={() =>
                nav.updateRoute((prev) => ({
                  ...prev,
                  surface: 'deck',
                  recordId: null,
                }))
              }
              onCreateRecord={(values) =>
                data.handleCreateRecord(
                  data.activeModelMeta?.model ?? nav.route.modelKey,
                  values,
                )
              }
              onSaveRecord={(payload) =>
                data.handleSaveRecord(
                  data.activeModelMeta?.model ?? nav.route.modelKey,
                  payload,
                )
              }
              onLoadRecordDetail={(id) =>
                apiClient.readRecord(
                  data.activeModelMeta?.model ?? nav.route.modelKey,
                  id,
                )
              }
              onArchiveOrDelete={(id, mode) =>
                data.handleArchiveOrDelete(
                  data.activeModelMeta?.model ?? nav.route.modelKey,
                  id,
                  mode,
                )
              }
              onOnchange={(payload) =>
                apiClient.onchange(
                  data.activeModelMeta?.model ?? nav.route.modelKey,
                  payload,
                )
              }
              onLoadReadGroup={(req) =>
                apiClient.readGroup(
                  data.activeModelMeta?.model ?? nav.route.modelKey,
                  req,
                )
              }
              onPostChatterMessage={(recId, body) =>
                apiClient
                  .postChatterMessage(
                    data.activeModelMeta?.model ?? nav.route.modelKey,
                    recId,
                    body,
                  )
                  .then(() => {})
              }
              onScheduleActivity={(recId, input) =>
                apiClient
                  .scheduleActivity(
                    data.activeModelMeta?.model ?? nav.route.modelKey,
                    recId,
                    input,
                  )
                  .then(() => {})
              }
              sortColumn={data.activeSortCol}
              sortDirection={data.activeSortDir}
              onSortChange={(col, dir) => {
                data.setActiveSortCol(col);
                data.setSortDir(dir);
              }}
              onNavigateSmartButton={(btn) => {
                if (btn.targetModel) {
                  nav.updateRoute((prev) => ({
                    ...prev,
                    surface: 'workbench',
                    modelKey: btn.targetModel,
                    recordId: null,
                  }));
                } else if (
                  btn.targetNavId &&
                  data.bootstrap?.navToModel[btn.targetNavId]
                ) {
                  nav.updateRoute((prev) => ({
                    ...prev,
                    surface: 'workbench',
                    modelKey: data.bootstrap!.navToModel[btn.targetNavId!],
                    recordId: null,
                  }));
                }
              }}
              onUploadAttachment={async (model, recordId, file) => {
                const reader = new FileReader();
                const base64 = await new Promise<string>((resolve, reject) => {
                  reader.onload = () => {
                    const result = reader.result as string;
                    resolve(result.split(',')[1] ?? '');
                  };
                  reader.onerror = reject;
                  reader.readAsDataURL(file);
                });
                await apiClient.uploadAttachment(model, recordId, {
                  name: file.name,
                  mimetype: file.type || 'application/octet-stream',
                  contentBase64: base64,
                });
              }}
              onDownloadAttachment={(attId, filename) =>
                apiClient.downloadAttachment(attId, filename)
              }
              onDeleteAttachment={(attId) =>
                apiClient.deleteAttachment(attId).then(() => {})
              }
              onRunAction={(actionName, recordId, payload) =>
                data.handleRunModelAction(
                  data.activeModelMeta?.model ?? nav.route.modelKey,
                  actionName,
                  recordId,
                  payload,
                )
              }
            />
          )}

          {nav.route.surface === 'canvas' && (
            <CanvasSurface
              lens={nav.route.canvasLens}
              onChangeLens={(canvasLens: CanvasLens) =>
                nav.updateRoute((prev) => ({ ...prev, canvasLens }))
              }
              organization={activeOrg}
              workflows={data.dashboard.workflows}
              agents={data.dashboard.agents}
              engineeringProviders={data.dashboard.engineeringProviders}
              selectedNodeId={
                inspectorTarget?.kind === 'node' ? inspectorTarget.nodeId : null
              }
              onSelectNode={(node) =>
                setInspectorTarget({
                  kind: 'node',
                  lens: node.lens,
                  nodeId: node.nodeId,
                  payload: node as Record<string, unknown>,
                })
              }
            />
          )}

          {nav.route.surface === 'observatory' && (
            <ObservatorySurface
              organization={activeOrg}
              section={nav.route.observatorySection}
              onSelectSection={(observatorySection: ObservatorySection) =>
                nav.updateRoute((prev) => ({ ...prev, observatorySection }))
              }
              healthSubsystems={data.dashboard.healthSubsystems}
              onInspectSubsystem={(subId) => setSelectedSubsystemId(subId)}
              onResolveSubsystem={data.handleResolveSubsystem}
              onBackToDeck={() =>
                nav.updateRoute((prev) => ({ ...prev, surface: 'deck' }))
              }
              onRefreshDashboard={() => void data.refreshDashboard()}
              onOpenCanvasOntology={() =>
                nav.updateRoute((prev) => ({
                  ...prev,
                  surface: 'canvas',
                  canvasLens: 'ontology',
                }))
              }
            />
          )}

          {nav.route.surface === 'studio' && (
            <StudioSurface
              section={nav.route.studioSection}
              onSelectSection={(studioSection: StudioSection) =>
                nav.updateRoute((prev) => ({ ...prev, studioSection }))
              }
              kernelVersion={data.bootstrap.version}
              addons={data.bootstrap.addons}
              loadOrder={data.bootstrap.loadOrder}
              models={data.bootstrap.models}
              organizations={data.dashboard.organizations}
              workspaces={data.dashboard.workspaces}
              activeWorkspaceId={nav.activeWorkspaceId}
              onSelectWorkspace={nav.handleSelectWorkspace}
              onCreateWorkspace={() => setCreateWorkspaceOpen(true)}
              density={nav.density}
              onToggleDensity={nav.handleToggleDensity}
              themeMode={nav.themeMode}
              onToggleThemeMode={nav.handleToggleThemeMode}
              presenceMode={nav.presenceMode}
              onChangePresenceMode={nav.handleChangePresenceMode}
              onJumpToModel={(navId) => {
                nav.updateRoute((prev) =>
                  mapLegacyNavToRoute(navId, prev, data.bootstrap?.navToModel ?? {}),
                );
              }}
              onOpenHelpModal={() => setHelpModalOpen(true)}
              onBackToDeck={() =>
                nav.updateRoute((prev) => ({ ...prev, surface: 'deck' }))
              }
            />
          )}
        </div>
      </WorkspaceShell>

      {agentMetadata && (
        <MetadataFormModal
          open={deployAgentOpen}
          metadata={agentMetadata}
          onClose={() => setDeployAgentOpen(false)}
          onSubmit={(values) =>
            data.handleCreateRecord('intelligence.agent', values)
          }
        />
      )}

      <CreateWorkspaceModal
        open={createWorkspaceOpen}
        onClose={() => setCreateWorkspaceOpen(false)}
        onCreate={data.handleCreateWorkspace}
      />

      <HealthInspectorModal
        subsystem={selectedSubsystem}
        onClose={() => setSelectedSubsystemId(null)}
        onResolve={data.handleResolveSubsystem}
        onOpenObservability={() =>
          nav.updateRoute((prev) => ({
            ...prev,
            surface: 'observatory',
            observatorySection: 'health',
          }))
        }
      />

      <InfoModal
        open={helpModalOpen}
        version={data.bootstrap.version}
        onClose={() => setHelpModalOpen(false)}
        onOpenStudioAddons={() =>
          nav.updateRoute((prev) => ({
            ...prev,
            surface: 'studio',
            studioSection: 'addons',
          }))
        }
      />
    </MotionProvider>
  );
}
