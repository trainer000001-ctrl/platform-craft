import React from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  GitBranch,
  Layers,
  PanelRightOpen,
  Play,
  Plus,
  Sparkles,
} from 'lucide-react';
import type {
  ActivityCategory,
  ActivityEventDto,
  AiAgentDto,
  HealthSubsystemDto,
  LiveFinancialKpiDto,
  MetricsTimeframe,
  OrganizationDto,
  WorkflowDto,
  WorkspaceScopeSpec,
} from '@craft/contract';
import {
  AgentCompanionAvatar,
  type AgentPresenceMode,
  AiDisclosureBadge,
  EmptyState,
  PanelShell,
  RadialGauge,
} from '@craft/ui';
import {
  calculateCompanyHealth,
  filterActivities,
  formatLiveMetrics,
} from '../lib/dashboardLogic';
import {
  filterAgentsForScope,
  filterWorkflowsForScope,
} from '../lib/workspaceScope';

export interface CommandDeckSurfaceProps {
  organization: OrganizationDto;
  scope: WorkspaceScopeSpec;
  liveKpis: LiveFinancialKpiDto;
  workflows: WorkflowDto[];
  agents: AiAgentDto[];
  healthSubsystems: HealthSubsystemDto[];
  activities: ActivityEventDto[];
  activityFilter: 'all' | ActivityCategory;
  onChangeActivityFilter: (filter: 'all' | ActivityCategory) => void;
  timeframe: MetricsTimeframe;
  onChangeTimeframe: (tf: MetricsTimeframe) => void;
  onAdvanceWorkflow: (workflowId: string) => void;
  onInspectAgent: (agentId: string) => void;
  onInspectRecord?: (model: string, recordId: string) => void;
  onOpenDeployAgent: () => void;
  onInspectSubsystem: (sub: HealthSubsystemDto) => void;
  onNavigateWorkbench: (modelKey: string) => void;
  onNavigateObservatory: (section: 'health' | 'audit' | 'governance' | 'corpus') => void;
  onNavigateCanvas: () => void;
  presenceMode?: AgentPresenceMode;
}

export const CommandDeckSurface: React.FC<CommandDeckSurfaceProps> = ({
  organization,
  scope,
  liveKpis,
  workflows,
  agents,
  healthSubsystems,
  activities,
  activityFilter,
  onChangeActivityFilter,
  timeframe,
  onChangeTimeframe,
  onAdvanceWorkflow,
  onInspectAgent,
  onInspectRecord,
  onOpenDeployAgent,
  onInspectSubsystem,
  onNavigateWorkbench,
  onNavigateObservatory,
  onNavigateCanvas,
  presenceMode,
}) => {
  const health = calculateCompanyHealth(healthSubsystems);
  const kpis = formatLiveMetrics(liveKpis, timeframe);
  const scopedWorkflows = filterWorkflowsForScope(workflows, scope);
  const scopedAgents = filterAgentsForScope(agents, scope);
  const visibleActivities = filterActivities(activities, activityFilter).slice(0, 8);
  const leadAgent =
    scopedAgents.find((a) => a.isLead) ?? scopedAgents[0] ?? agents[0] ?? null;

  return (
    <div className="space-y-4">
      {/* Zone 1: Context & Scope Bar + Primary Telemetry */}
      <PanelShell
        title={`${organization.name} · ${scope.label} Command Deck`}
        subtitle={
          scope.departmentFilter?.length
            ? `Scoped to ${scope.departmentFilter.join(' & ')} operations · ${organization.tagline}`
            : `Organization-wide operational horizon · ${organization.tagline}`
        }
        rightSlot={
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'this-month', label: 'Month' },
                { id: 'last-quarter', label: 'Quarter' },
                { id: 'ytd', label: 'YTD' },
              ] as const
            ).map((tf) => (
              <button
                key={tf.id}
                type="button"
                onClick={() => onChangeTimeframe(tf.id)}
                className={`px-2.5 py-1 rounded text-[11px] font-medium border transition-colors ${
                  timeframe === tf.id
                    ? 'border-[color:var(--craft-accent-primary)] bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-primary)]'
                    : 'border-[color:var(--craft-border-subtle)] text-[var(--craft-text-secondary)] hover:text-[var(--craft-text-primary)]'
                }`}
              >
                {tf.label}
              </button>
            ))}
            <button
              type="button"
              onClick={onNavigateCanvas}
              className="px-2.5 py-1 rounded border border-[color:var(--craft-border-default)] hover:border-[color:var(--craft-accent-telemetry)] text-[11px] font-semibold text-[var(--craft-accent-telemetry)] transition-colors"
            >
              Open Spatial Canvas
            </button>
          </div>
        }
      >
        {scope.icon !== 'company' && (
          <div className="mb-2.5 flex items-center justify-between gap-2 text-[10.5px] font-mono text-[var(--craft-text-muted)]">
            <span>
              Org-wide Financial &amp; Infrastructure Ledger ({organization.name})
            </span>
            <span className="text-[var(--craft-accent-telemetry)]">
              Missions &amp; Fleet scoped to {scope.label} ↓
            </span>
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => onNavigateWorkbench('finance.invoice')}
            className="text-left p-3 rounded-md border border-[color:var(--craft-border-subtle)] hover:border-[color:var(--craft-accent-primary)]/60 bg-[var(--craft-surface-elevated)] transition-colors"
          >
            <div className="text-[11px] text-[var(--craft-text-secondary)]">
              Recognized Revenue
            </div>
            <div className="font-[var(--craft-font-display)] font-bold text-xl text-[var(--craft-text-primary)] tabular-nums mt-0.5">
              {kpis.revenueFormatted}
            </div>
            <div className="text-[11px] font-mono text-[var(--craft-accent-positive)] mt-0.5">
              {scope.icon !== 'company'
                ? `Org Ledger · ${kpis.revenueSublabel}`
                : kpis.revenueSublabel}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateWorkbench('relationships.account')}
            className="text-left p-3 rounded-md border border-[color:var(--craft-border-subtle)] hover:border-[color:var(--craft-accent-telemetry)]/60 bg-[var(--craft-surface-elevated)] transition-colors"
          >
            <div className="text-[11px] text-[var(--craft-text-secondary)]">
              Active Accounts
            </div>
            <div className="font-[var(--craft-font-display)] font-bold text-xl text-[var(--craft-text-primary)] tabular-nums mt-0.5">
              {kpis.customersFormatted}
            </div>
            <div className="text-[11px] font-mono text-[var(--craft-accent-telemetry)] mt-0.5">
              {kpis.customersSublabel}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateWorkbench('resources.asset')}
            className="text-left p-3 rounded-md border border-[color:var(--craft-border-subtle)] hover:border-[color:var(--craft-accent-telemetry)]/60 bg-[var(--craft-surface-elevated)] transition-colors"
          >
            <div className="text-[11px] text-[var(--craft-text-secondary)]">
              Cluster Utilization
            </div>
            <div className="font-[var(--craft-font-display)] font-bold text-xl text-[var(--craft-text-primary)] tabular-nums mt-0.5">
              {kpis.utilizationFormatted}
            </div>
            <div className="text-[11px] font-mono text-[var(--craft-text-secondary)] mt-0.5">
              {kpis.utilizationSublabel}
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigateWorkbench('workflow.pipeline')}
            className="text-left p-3 rounded-md border border-[color:var(--craft-border-subtle)] hover:border-[color:var(--craft-accent-primary)]/60 bg-[var(--craft-surface-elevated)] transition-colors"
          >
            <div className="text-[11px] text-[var(--craft-text-secondary)]">
              Workflow Throughput
            </div>
            <div className="font-[var(--craft-font-display)] font-bold text-xl text-[var(--craft-text-primary)] tabular-nums mt-0.5">
              {kpis.throughputFormatted}
            </div>
            <div className="text-[11px] font-mono text-[var(--craft-accent-primary)] mt-0.5">
              {kpis.throughputSublabel}
            </div>
          </button>
        </div>

        {/* Workspace Quick-Pin Launchers */}
        <div className="flex flex-wrap items-center gap-2 pt-3 mt-3 border-t border-[color:var(--craft-border-subtle)]">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--craft-text-muted)] flex items-center gap-1">
            <Layers className="w-3 h-3 text-[var(--craft-accent-telemetry)]" />
            <span>Pinned Models ({scope.label}):</span>
          </span>
          {scope.pinnedModels.map((modelKey) => (
            <button
              key={modelKey}
              type="button"
              onClick={() => onNavigateWorkbench(modelKey)}
              className="px-2 py-1 rounded border border-[color:var(--craft-border-subtle)] hover:border-[color:var(--craft-accent-primary)]/60 bg-[var(--craft-surface-base)] font-mono text-[11px] text-[var(--craft-text-secondary)] hover:text-[var(--craft-accent-primary)] transition-colors"
            >
              {modelKey}
            </button>
          ))}
        </div>
      </PanelShell>

      {/* Zone 2 & Zone 3: Active Missions + Workspace Agent Fleet */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Zone 2: Active Missions */}
        <div className="xl:col-span-7">
          <PanelShell
            title={`Active Missions (${scopedWorkflows.length})`}
            subtitle={
              scope.departmentFilter?.length
                ? `Filtered for ${scope.label} (${scope.departmentFilter.join(', ')})`
                : 'Organization-wide live workflow pipelines'
            }
            accent="telemetry"
            rightSlot={
              <button
                type="button"
                onClick={() => onNavigateWorkbench('workflow.pipeline')}
                className="text-xs font-medium text-[var(--craft-accent-telemetry)] hover:underline inline-flex items-center gap-1"
              >
                <span>Open Workbench</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            }
          >
            {scopedWorkflows.length === 0 ? (
              <EmptyState
                title={`No missions assigned to ${scope.label}`}
                description="Switch to Company scope or open Workbench to create a workflow pipeline for this workspace."
                actionLabel="Open Workflow Workbench"
                onAction={() => onNavigateWorkbench('workflow.pipeline')}
                companionSlot={
                  <AgentCompanionAvatar
                    name="Mission Steward"
                    state="idle"
                    mode={presenceMode}
                    size="md"
                    accent="telemetry"
                    decorative
                  />
                }
              />
            ) : (
              <div className="space-y-2.5">
                {scopedWorkflows.map((wf) => (
                  <div
                    key={wf.id}
                    className="p-3 rounded-md border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-elevated)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <GitBranch
                          className="w-3.5 h-3.5 text-[var(--craft-accent-primary)] shrink-0"
                          aria-hidden="true"
                        />
                        <span className="text-xs font-semibold text-[var(--craft-text-primary)] truncate">
                          {wf.title}
                        </span>
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--craft-surface-base)] border border-[color:var(--craft-border-subtle)] text-[var(--craft-text-secondary)]">
                          {wf.department}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex-1 h-1.5 rounded-full bg-[var(--craft-surface-base)] overflow-hidden">
                          <div
                            className="h-full bg-[var(--craft-accent-primary)] transition-all duration-300"
                            style={{ width: `${Math.min(100, Math.max(0, wf.progress))}%` }}
                          />
                        </div>
                        <span className="font-mono text-[11px] text-[var(--craft-text-secondary)] tabular-nums shrink-0">
                          {wf.progress}% · {wf.status}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {onInspectRecord && (
                        <button
                          type="button"
                          onClick={() =>
                            onInspectRecord('workflow.pipeline', wf.id)
                          }
                          aria-label={`Inspect workflow ${wf.title}`}
                          className="px-2.5 py-1.5 rounded border border-[color:var(--craft-border-default)] hover:border-[color:var(--craft-accent-telemetry)] bg-[var(--craft-surface-base)] text-[var(--craft-text-secondary)] hover:text-[var(--craft-accent-telemetry)] text-xs font-medium inline-flex items-center gap-1 transition-colors"
                        >
                          <PanelRightOpen className="w-3 h-3" aria-hidden="true" />
                          <span>Inspect</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onAdvanceWorkflow(wf.id)}
                        className="px-3 py-1.5 chamfer-sm bg-[var(--craft-accent-primary)] hover:bg-[var(--craft-accent-primary-hover)] text-[var(--craft-text-inverse)] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Play className="w-3 h-3" aria-hidden="true" />
                        <span>Advance</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </PanelShell>
        </div>

        {/* Zone 3: Workspace-Scoped Agent Fleet Strip */}
        <div className="xl:col-span-5">
          <PanelShell
            title={`Agent Fleet (${scope.label})`}
            subtitle={
              leadAgent
                ? `Lead Brief: ${leadAgent.name}`
                : 'No agents matched to this scope'
            }
            rightSlot={
              <div className="flex items-center gap-2">
                <AiDisclosureBadge compact />
                <button
                  type="button"
                  onClick={onOpenDeployAgent}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[color:var(--craft-border-default)] hover:border-[color:var(--craft-accent-primary)] text-xs font-semibold text-[var(--craft-accent-primary)] transition-colors"
                >
                  <Plus className="w-3 h-3" />
                  <span>Deploy</span>
                </button>
              </div>
            }
          >
            {scopedAgents.length === 0 ? (
              <EmptyState
                title={`No agents scoped to ${scope.label}`}
                description="Deploy an autonomous agent or switch to Company scope to inspect the full fleet."
                actionLabel="Deploy Agent"
                onAction={onOpenDeployAgent}
                companionSlot={
                  <AgentCompanionAvatar
                    name="Fleet Steward"
                    state="idle"
                    mode={presenceMode}
                    size="md"
                    accent="primary"
                    decorative
                  />
                }
              />
            ) : (
              <div className="space-y-2.5">
                {leadAgent && (
                  <div className="p-2.5 rounded-md border border-[color:var(--craft-border-default)] bg-[var(--craft-surface-base)] flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AgentCompanionAvatar
                        name={leadAgent.name}
                        mode={presenceMode}
                        state={
                          leadAgent.status === 'Active'
                            ? 'working'
                            : leadAgent.status === 'Paused'
                              ? 'idle'
                              : 'thinking'
                        }
                        size="md"
                        accent="primary"
                      />
                      <div className="min-w-0">
                        <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--craft-accent-primary)]">
                          Lead Fleet Steward · {leadAgent.status}
                        </div>
                        <div className="text-xs font-semibold text-[var(--craft-text-primary)] truncate">
                          {leadAgent.name} — {leadAgent.department}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onInspectAgent(leadAgent.id)}
                      className="px-2.5 py-1 chamfer-sm bg-[var(--craft-accent-primary)] hover:bg-[var(--craft-accent-primary-hover)] text-[var(--craft-text-inverse)] text-[11px] font-bold shrink-0 transition-colors"
                    >
                      Brief Lead
                    </button>
                  </div>
                )}
                <div className="space-y-2">
                {scopedAgents.map((agent) => (
                  <button
                    key={agent.id}
                    type="button"
                    onClick={() => onInspectAgent(agent.id)}
                    className="w-full text-left p-2.5 rounded-md border border-[color:var(--craft-border-subtle)] hover:border-[color:var(--craft-accent-telemetry)]/70 bg-[var(--craft-surface-elevated)] flex items-center justify-between gap-3 transition-colors group"
                  >
                    <div className="min-w-0 flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)] flex items-center justify-center shrink-0">
                        <Bot className="w-4 h-4 text-[var(--craft-accent-telemetry)]" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-[var(--craft-text-primary)] group-hover:text-[var(--craft-accent-primary)] truncate">
                            {agent.name}
                          </span>
                          {agent.isLead && (
                            <span className="font-mono text-[9.5px] px-1 py-0.5 rounded bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-primary)]">
                              LEAD
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[var(--craft-text-secondary)] truncate">
                          {agent.department} · {agent.currentTask}
                        </div>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] px-2 py-0.5 rounded border border-[color:var(--craft-border-subtle)] bg-[var(--craft-surface-base)] text-[var(--craft-accent-telemetry)] shrink-0">
                      <Sparkles className="w-3 h-3" />
                      <span>Inspect</span>
                    </span>
                  </button>
                ))}
                </div>
              </div>
            )}
          </PanelShell>
        </div>
      </div>

      {/* Zone 4: System Health Summary + Live SSE Pulse Stream */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-5">
          <PanelShell
            title="System Health & Corpus Gate"
            subtitle={`${healthSubsystems.length} monitored subsystems`}
            rightSlot={
              <button
                type="button"
                onClick={() => onNavigateObservatory('health')}
                className="text-xs font-medium text-[var(--craft-accent-telemetry)] hover:underline"
              >
                Observatory →
              </button>
            }
          >
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <RadialGauge
                score={health.score}
                label={health.label}
                sublabel={
                  health.attentionCount > 0
                    ? `${health.attentionCount} attention`
                    : 'Nominal'
                }
              />
              <div className="flex-1 w-full space-y-1.5">
                {healthSubsystems.map((sub) => (
                  <div
                    key={sub.id}
                    className="w-full px-2.5 py-2 rounded border border-[color:var(--craft-border-subtle)] hover:border-[color:var(--craft-border-default)] bg-[var(--craft-surface-elevated)] flex items-center justify-between gap-2 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onInspectSubsystem(sub)}
                      className="flex items-center gap-2 min-w-0 flex-1 text-left"
                    >
                      {sub.status === 'attention' ? (
                        <AlertTriangle className="w-3.5 h-3.5 text-[var(--craft-accent-warning)] shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[var(--craft-accent-positive)] shrink-0" />
                      )}
                      <span className="text-xs font-medium text-[var(--craft-text-primary)] truncate">
                        {sub.name}
                      </span>
                    </button>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-[10px] text-[var(--craft-text-muted)] tabular-nums">
                        {sub.latencyMs}ms · {sub.uptime}
                      </span>
                      {onInspectRecord && (
                        <button
                          type="button"
                          onClick={() =>
                            onInspectRecord('observability.health', sub.id)
                          }
                          aria-label={`Inspect service ${sub.name}`}
                          title="Inspect service record"
                          className="p-1 rounded border border-[color:var(--craft-border-subtle)] hover:border-[color:var(--craft-accent-telemetry)] text-[var(--craft-text-muted)] hover:text-[var(--craft-accent-telemetry)] transition-colors"
                        >
                          <PanelRightOpen className="w-3 h-3" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </PanelShell>
        </div>

        <div className="xl:col-span-7">
          <PanelShell
            title="Live Operational Pulse Stream"
            subtitle="Real-time SSE kernel telemetry"
            accent="telemetry"
            rightSlot={
              <div className="flex items-center gap-1.5 flex-wrap">
                {(['all', 'business', 'agent', 'system'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => onChangeActivityFilter(cat)}
                    className={`px-2 py-0.5 rounded text-[11px] capitalize border transition-colors ${
                      activityFilter === cat
                        ? 'border-[color:var(--craft-accent-telemetry)] bg-[var(--craft-surface-interactive)] text-[var(--craft-accent-telemetry)]'
                        : 'border-[color:var(--craft-border-subtle)] text-[var(--craft-text-secondary)] hover:text-[var(--craft-text-primary)]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => onNavigateObservatory('audit')}
                  className="ml-1 text-xs font-medium text-[var(--craft-accent-telemetry)] hover:underline"
                >
                  Full Audit →
                </button>
              </div>
            }
          >
            {visibleActivities.length === 0 ? (
              <EmptyState
                title="No activity in this filter"
                description="Execute a workflow advance or live AI brief to emit kernel SSE events."
              />
            ) : (
              <div className="divide-y divide-[color:var(--craft-border-subtle)]">
                {visibleActivities.map((ev) => (
                  <div
                    key={ev.id}
                    className="py-2 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Activity
                        className="w-3.5 h-3.5 text-[var(--craft-accent-telemetry)] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[var(--craft-text-primary)] truncate">
                          {ev.title}
                        </div>
                        <div className="text-[11px] text-[var(--craft-text-secondary)] truncate">
                          {ev.detail}
                        </div>
                      </div>
                    </div>
                    <span className="font-mono text-[10px] text-[var(--craft-text-muted)] shrink-0">
                      {ev.timestamp}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </PanelShell>
        </div>
      </div>
    </div>
  );
};
